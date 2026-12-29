import React from "react";
import {
  AbsoluteFill,
  Audio,
  CalculateMetadataFunction,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { getAudioDurationInSeconds, getVideoMetadata } from "@remotion/media-utils";
import { ActionMove, BeatBackground, BouncingMedia, PhotoBackdrop, PopWord, fileExists, isVideoFile, useAudioLevel } from "../../packages/core";
import type { SongWordsProps } from "./schema";

const asset = (p: SongWordsProps, file: string) => staticFile(`${p.assetDir}/${file}`);
const imagePath = (file: string) => `images/${file}`;

export const SongWords: React.FC<SongWordsProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames, width } = useVideoConfig();
  const landscape = props.orientation === "landscape";
  const audioSrc = asset(props, props.audio);
  const level = useAudioLevel(audioSrc);

  const starts = props.cues.map((c) => Math.round(c.at * fps));
  const current = Math.max(0, starts.findLastIndex((s) => s <= frame));

  const backdrop = props.background && props.availableImages.includes(props.background);
  const tint = props.palette[current % props.palette.length];
  // safe area: words never run closer than 96 px (landscape) / 72 px (portrait) to the frame edge
  const maxWidth = width - 2 * (landscape ? 96 : 72);

  return (
    <AbsoluteFill>
      {backdrop ? (
        <PhotoBackdrop src={asset(props, imagePath(props.background!))} level={level} tint={tint} />
      ) : (
        <BeatBackground colors={props.palette} index={current} level={level} />
      )}
      <Audio src={audioSrc} />
      {props.cues.map((cue, i) => {
        const from = starts[i];
        const to = i + 1 < starts.length ? starts[i + 1] : durationInFrames;
        if (to <= from) return null;
        const hasImage = !!cue.image && props.availableImages.includes(cue.image);
        // In landscape a clip (or an image marked fill) is a full scene: it fills the frame and the words sit at the bottom.
        const fullScene = landscape && hasImage && (isVideoFile(cue.image!) || cue.fill);
        // action calls ("JUMP!") are big and yellow; words over pictures always get a solid outline
        const action = !!cue.move;
        const media = hasImage ? (
          <BouncingMedia
            src={asset(props, imagePath(cue.image!))}
            level={level}
            muted={cue.muted}
            loop={cue.loop}
            speed={cue.speed}
            clipSeconds={props.clipSeconds[cue.image!]}
            size={landscape ? (action ? 500 : 640) : 720}
            boxWidth={landscape ? (action ? 860 : 1000) : undefined}
            fill={fullScene}
          />
        ) : null;
        const size = action ? (landscape ? 210 : 190) : landscape ? (hasImage ? 100 : 150) : hasImage ? 110 : 150;
        const word = (
          <PopWord
            text={cue.text}
            size={size}
            color={action ? "#ffd60a" : "#ffffff"}
            outline={fullScene || !!backdrop || action}
            maxWidth={maxWidth}
          />
        );
        return (
          <Sequence key={i} from={from} durationInFrames={to - from} name={cue.text}>
            {fullScene ? (
              <>
                {media}
                <AbsoluteFill style={{ background: "linear-gradient(transparent 55%, rgba(0,0,0,0.45))" }} />
                <ActionMove move={cue.move}>
                  <AbsoluteFill style={{ alignItems: "center", justifyContent: action ? "center" : "flex-end", paddingBottom: 60 }}>
                    {word}
                  </AbsoluteFill>
                </ActionMove>
              </>
            ) : (
              <ActionMove move={cue.move}>
                <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: landscape ? 20 : 40 }}>
                  {media}
                  {word}
                </AbsoluteFill>
              </ActionMove>
            )}
          </Sequence>
        );
      })}
      {props.timingIsDraft ? (
        <div style={{ position: "absolute", top: 40, left: 40, color: "#fff", fontSize: 32, opacity: 0.7 }}>
          TASLAK ZAMANLAMA
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const calculateSongWordsMetadata: CalculateMetadataFunction<SongWordsProps> = async ({ props }) => {
  const fps = 30;
  const seconds = await getAudioDurationInSeconds(asset(props, props.audio));
  const wanted = [...new Set([...(props.background ? [props.background] : []), ...props.cues.flatMap((c) => (c.image ? [c.image] : []))])];
  const found = await Promise.all(wanted.map((f) => fileExists(asset(props, imagePath(f)))));
  const availableImages = wanted.filter((_, i) => found[i]);
  // Clip lengths, so looping clips know when to restart. A clip whose length cannot be read still plays, just without looping.
  const clipSeconds: Record<string, number> = {};
  await Promise.all(
    availableImages.filter(isVideoFile).map(async (f) => {
      try {
        clipSeconds[f] = (await getVideoMetadata(asset(props, imagePath(f)))).durationInSeconds;
      } catch {
        /* leave out */
      }
    }),
  );
  return { fps, durationInFrames: Math.ceil(seconds * fps), props: { ...props, availableImages, clipSeconds } };
};
