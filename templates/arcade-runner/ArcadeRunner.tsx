import React from "react";
import { AbsoluteFill, Audio, CalculateMetadataFunction, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { getAudioDurationInSeconds, getVideoMetadata } from "@remotion/media-utils";
import { SeamlessClip, fileExists, isVideoFile } from "../../packages/core";
import { CoinCounter, MoveGuide, Plus, ProgressBar } from "./Hud";
import { cameraAt, coinPlan, runTime } from "./motion";
import { BANNER, LevelBanner, SpeedLines, TitleCard, Wipe, WinShow, Words } from "./Overlays";
import type { ArcadeRunnerProps } from "./schema";
import { CoinFlight, ObstacleSprite, RoadCoin, pickupOf, progressOf } from "./Sprites";
import { clamp01 } from "./theme";

const url = (p: ArcadeRunnerProps, file: string) => staticFile(`${p.assetDir}/images/${file}`);

/** First-person arcade run: levels, a coin counter, obstacles in perspective and a silhouette that shows every move. */
export const ArcadeRunner: React.FC<ArcadeRunnerProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const t = frame / fps, beat = ((t - props.beatOffset) * props.bpm) / 60;
  const { finale, levels, speedups } = props;
  const size = { width, height };
  const src = (f?: string) => (f && props.availableFiles.includes(f) ? url(props, f) : null);
  const secs = (f: string) => props.clipSeconds[f] ?? 4;

  const coins = React.useMemo(() => coinPlan(props), [props]);
  const coinSrc = src(props.coins.image);
  const cam = cameraAt(t, beat, props.actions, width, height);
  const level = levels[Math.max(0, levels.findLastIndex((l) => l.at <= t))];
  const bannerStart = (l: (typeof levels)[number]) => l.bannerAt ?? l.at;
  const banner = levels.find((l) => t >= bannerStart(l) && t < bannerStart(l) + BANNER);
  const turbo = Math.max(0, ...speedups.map((s) => clamp01((t - s.from) / 0.3) * clamp01((s.to - t) / 0.3)));

  // finale clip: once through the finish line, then a slow drift back and forth over its last part (no jump cut)
  const last = secs(finale.clip) - 0.1, fu = t - finale.at;
  const finaleTime = fu < last ? fu : last - ((last - finale.loopFrom) / 2) * (1 - Math.cos((fu - last) * 0.75));
  const inFinale = fu >= 0;
  const clip = inFinale ? src(finale.clip) : src(level.clip);

  // far to near, so nearer ones are drawn on top
  const obstacles = props.obstacles
    .filter((o) => src(o.image) && progressOf(o, t) !== null)
    .sort((a, b) => (progressOf(a, t) ?? 0) - (progressOf(b, t) ?? 0));
  const endFade = clamp01((frame - (durationInFrames - fps)) / (fps - 2));

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Audio src={staticFile(`${props.assetDir}/${props.audio}`)} />
      <AbsoluteFill style={{ transform: `translate(${cam.x}px, ${cam.y}px) rotate(${cam.rot}deg) scale(${cam.zoom})` }}>
        {clip && inFinale ? <SeamlessClip key={clip} src={clip} time={finaleTime} clipSeconds={secs(finale.clip)} crossfade={0} /> : null}
        {clip && !inFinale ? (
          <SeamlessClip
            key={clip} src={clip} time={runTime(t, speedups) - runTime(level.at, speedups)} clipSeconds={secs(level.clip)}
            start={level.start} end={level.end} crossfade={level.crossfade}
          />
        ) : null}
        {coinSrc ? [...coins].reverse().map((c, i) => <RoadCoin key={i} coin={c} src={coinSrc} t={t} {...size} />) : null}
        {obstacles.map((o) => <ObstacleSprite key={`${o.image}-${o.appear}`} obstacle={o} src={url(props, o.image)} t={t} beat={beat} {...size} />)}
      </AbsoluteFill>
      <SpeedLines t={t} beat={beat} amount={turbo} />
      {[...levels.slice(1).map((l) => l.at), finale.at].map((cut) => <Wipe key={cut} u={t - cut} />)}
      <TitleCard t={t} beat={beat} lines={props.title} until={props.titleUntil} />
      {!banner && t < finale.winAt ? <Words t={t} lyrics={props.lyrics} actions={props.actions} /> : null}
      <WinShow t={t} beat={beat} finale={finale} coin={coinSrc} dancers={finale.dancers.flatMap((d) => src(d) ?? [])} />
      <MoveGuide t={t} beat={beat} actions={props.actions} visible={clamp01((finale.at + 0.1 - t) / 0.25)} />
      <ProgressBar
        value={t / finale.winAt} marks={levels.slice(1).map((l) => l.at / finale.winAt)} beat={beat}
        star={src(props.obstacles.find((o) => o.kind === "star")?.image)} visible={clamp01((finale.winAt - t) / 0.3)}
      />
      <CoinCounter t={t} counted={coins.map((c) => c.counted)} src={coinSrc} />
      {coins.map((c, i) => {
        const road = c.kind === "road", pick = road ? pickupOf(c, size) : { x: 1604, y: 400 };
        return (
          <React.Fragment key={i}>
            {coinSrc ? <CoinFlight coin={c} src={coinSrc} t={t} {...size} /> : null}
            {/* a block pays out once, as one big number */}
            {road || c.index === 0 ? <Plus n={road ? 1 : props.coins.perBlock} u={t - (road ? c.at : c.counted)} x={pick.x} y={pick.y - 60} /> : null}
          </React.Fragment>
        );
      })}
      {banner ? <LevelBanner level={banner} u={t - bannerStart(banner)} /> : null}
      {endFade > 0 ? <AbsoluteFill style={{ background: "#000", opacity: endFade }} /> : null}
    </AbsoluteFill>
  );
};

export const calculateArcadeRunnerMetadata: CalculateMetadataFunction<ArcadeRunnerProps> = async ({ props }) => {
  const fps = 30;
  const audio = await getAudioDurationInSeconds(staticFile(`${props.assetDir}/${props.audio}`));
  const wanted = [
    ...new Set([props.coins.image, props.finale.clip, ...props.finale.dancers, ...props.levels.map((l) => l.clip), ...props.obstacles.map((o) => o.image)]),
  ];
  const found = await Promise.all(wanted.map((f) => fileExists(url(props, f))));
  const availableFiles = wanted.filter((_, i) => found[i]);
  const clipSeconds: Record<string, number> = {};
  await Promise.all(
    availableFiles.filter(isVideoFile).map(async (f) => {
      try {
        clipSeconds[f] = (await getVideoMetadata(url(props, f))).durationInSeconds;
      } catch {
        /* falls back to 4 s */
      }
    }),
  );
  return { fps, durationInFrames: Math.ceil(Math.min(audio, props.endAt ?? audio) * fps), props: { ...props, availableFiles, clipSeconds } };
};
