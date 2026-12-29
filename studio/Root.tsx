import React from "react";
import { Composition, Folder } from "remotion";
import type { LabDef, TemplateDef } from "../packages/core";

// Everything is discovered, nothing is listed by hand:
// - templates: every templates/<name>/index.ts exporting `template` (a video type) and/or `labs` (experiments)
// - videos: every channels/<channel>/<video>/video.json ("_" folders such as _models are skipped). The composition id is "<channel>-<video>", video.json picks its template by "template".
//   "assetDir" (the video's folder under channels/, where its song and images are) is set here from the folder,
//   never read from video.json, so a copied video.json can never point at another video's media.
type TemplateModule = { template?: TemplateDef<Record<string, unknown>>; labs?: LabDef[] };
type Video = { id: string; channel: string; template: TemplateDef<Record<string, unknown>>; raw: Record<string, unknown>; props: Record<string, unknown> };

const templateFiles = require.context("../templates", true, /^\.\/[^/]+\/index\.ts$/);
const modules = templateFiles.keys().map((key) => templateFiles<TemplateModule>(key));
const templates = new Map(modules.flatMap((m) => (m.template ? [[m.template.id, m.template] as const] : [])));
const labs = modules.flatMap((m) => m.labs ?? []);

const videoFiles = require.context("../channels", true, /^\.\/[^_./][^/]*\/[^_./][^/]*\/video\.json$/);
// A video with an unknown template or an invalid video.json is skipped with a warning, so one bad file never
// takes the whole studio down (npm run vs -- doctor also reports unknown templates; schema errors show in Studio's console).
const videos: Video[] = [...new Set(videoFiles.keys())]
  .flatMap((key): Video[] => {
    const [, channel, folder] = key.split("/");
    const id = `${channel}-${folder}`;
    const file = videoFiles<Record<string, unknown>>(key);
    const raw: Record<string, unknown> = { ...file, assetDir: `${channel}/${folder}` };
    const template = templates.get(String(raw.template ?? ""));
    if (!template) {
      console.warn(`${id}: video.json "template" is "${raw.template}", known: ${[...templates.keys()].join(", ")}`);
      return [];
    }
    const parsed = template.schema.safeParse(raw);
    if (!parsed.success) {
      console.warn(`${id}: video.json does not match the ${template.id} schema`, parsed.error);
      return [];
    }
    return [{ id, channel, template, raw, props: parsed.data }];
  })
  .sort((a, b) => a.id.localeCompare(b.id));

// Composition is generic over each template's own props; templates are found at runtime, so it is typed loosely here.
const AnyComposition = Composition as unknown as React.FC<Record<string, unknown>>;

const composition = (v: Video) => {
  const t = v.template;
  return (
    <AnyComposition
      key={v.id}
      id={v.id}
      component={t.component}
      schema={t.schema}
      defaultProps={v.props}
      calculateMetadata={t.calculateMetadata}
      fps={t.fps ?? 30}
      durationInFrames={30}
      // raw video.json too: a schema may drop keys such as "orientation"
      {...t.size({ ...v.raw, ...v.props })}
    />
  );
};

export const Root: React.FC = () => {
  const channels = [...new Set(videos.map((v) => v.channel))];
  return (
    <>
      {channels.map((channel) => (
        <Folder key={channel} name={channel}>
          {videos.filter((v) => v.channel === channel).map(composition)}
        </Folder>
      ))}
      <Folder name="lab">
        {labs.map((l) => (
          <Composition
            key={l.id}
            id={l.id}
            component={l.component}
            fps={l.fps ?? 30}
            durationInFrames={l.durationInFrames}
            width={l.width ?? 1920}
            height={l.height ?? 1080}
          />
        ))}
      </Folder>
    </>
  );
};
