import React from "react";
import { AbsoluteFill, Audio, Easing, Img, OffthreadVideo, Sequence, interpolate, random, staticFile, useCurrentFrame, useVideoConfig, type CalculateMetadataFunction } from "remotion";
import type { Shot, StoryClipsProps } from "./schema";
import { Captions, ScreenText } from "./Captions";

export const calculateStoryClipsMetadata: CalculateMetadataFunction<StoryClipsProps> = ({ props }) => ({ durationInFrames: props.durationInFrames });

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Value of a keyed property at time t; monotone cubic, so the camera never stops between keys and never overshoots. */
const keyed = <K extends { t: number }>(keys: K[], t: number, get: (k: K) => number): number => {
  const n = keys.length;
  if (n === 1 || t <= keys[0].t) return get(keys[0]);
  if (t >= keys[n - 1].t) return get(keys[n - 1]);
  let i = 0;
  while (t > keys[i + 1].t) i++;
  const slope = (j: number) => (get(keys[j + 1]) - get(keys[j])) / (keys[j + 1].t - keys[j].t);
  const tangent = (j: number) => {
    if (j === 0 || j === n - 1) return 0;
    const a = slope(j - 1), b = slope(j);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const h = keys[i + 1].t - keys[i].t, u = (t - keys[i].t) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * get(keys[i]) + (u3 - 2 * u2 + u) * h * tangent(i) + (3 * u2 - 2 * u3) * get(keys[i + 1]) + (u3 - u2) * h * tangent(i + 1);
};

const wave = (t: number, seed: number) => Math.sin(t * 0.9 + seed) * 0.6 + Math.sin(t * 1.7 + seed * 2.3) * 0.4;
const flame = (frame: number) => 0.5 + 0.28 * Math.sin(frame * 0.55) * Math.sin(frame * 0.21 + 1) + 0.22 * (random(`f${Math.floor(frame / 2)}`) - 0.5);

const full: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" };

const ShotView: React.FC<{ shot: Shot; assetDir: string; index: number }> = ({ shot, assetDir, index }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = frame / fps;
  const file = (f: string) => staticFile(`${assetDir}/${f}`);
  const s = keyed(shot.cam, t, (k) => k.s) * 1.012;
  // breathing hand-held drift, small enough to stay inside the spare 1.2 %
  const x = clamp(keyed(shot.cam, t, (k) => k.x) + wave(t, index) * 0.0022, 0.5 / s, 1 - 0.5 / s);
  const y = clamp(keyed(shot.cam, t, (k) => k.y) + wave(t + 9, index) * 0.0018, 0.5 / s, 1 - 0.5 / s);
  const leadFrames = Math.round(shot.lead * fps);
  const clipIn = shot.lead > 0 ? interpolate(frame, [leadFrames, leadFrames + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  const L = shot.light;
  const li = L && { r: keyed(L, t, (k) => k.r), w: keyed(L, t, (k) => k.w ?? k.r), x: keyed(L, t, (k) => k.x), y: keyed(L, t, (k) => k.y), b: keyed(L, t, (k) => k.b) };
  const sink = shot.below ? interpolate(t, [shot.below.from, shot.below.to], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) }) : 0;
  const soil = 0.42; // thickness of the ground between the two pictures, in frame heights
  const picture = (
    <>
      {shot.still ? <Img src={file(shot.still)} style={full} /> : null}
      {shot.src ? (
        <Sequence from={leadFrames} layout="none">
          <OffthreadVideo src={file(shot.src)} muted style={{ ...full, opacity: clipIn }} />
        </Sequence>
      ) : null}
    </>
  );
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden", filter: [shot.filter === "none" ? "" : shot.filter, li && li.b !== 1 ? `brightness(${li.b})` : ""].join(" ").trim() || undefined }}>
      <div style={{ position: "absolute", width: W, height: H, transformOrigin: "0 0", transform: `translate(${W / 2 - x * W * s}px, ${H / 2 - y * H * s}px) scale(${s})` }}>
        {shot.below ? (
          <div style={{ position: "absolute", inset: 0, transform: `translateY(${-sink * (1 + soil) * 100}%)` }}>
            {picture}
            <div style={{ position: "absolute", left: 0, right: 0, top: "86%", height: `${(soil + 0.3) * 100}%`, zIndex: 2, background: "linear-gradient(transparent 0%, #17100a 22%, #0b0705 50%, #050505 78%, transparent 100%)" }} />
            <div style={{ position: "absolute", left: 0, width: "100%", height: "100%", top: `${(1 + soil) * 100}%` }}>
              <Img src={file(shot.below.still)} style={full} />
            </div>
          </div>
        ) : (
          picture
        )}
        {li ? <AbsoluteFill style={{ background: `radial-gradient(ellipse ${li.w * H}px ${li.r * H}px at ${li.x * 100}% ${li.y * 100}%, transparent 45%, #000 100%)` }} /> : null}
        {shot.flicker ? <AbsoluteFill style={{ mixBlendMode: "screen", opacity: shot.flicker.k * flame(frame) * (li ? clamp(li.b, 0, 1) : 1), background: `radial-gradient(circle at ${shot.flicker.x * 100}% ${shot.flicker.y * 100}%, rgba(255,140,50,.8) 0, rgba(255,100,30,.28) 14%, transparent 46%)` }} /> : null}
      </div>
      {shot.topShade ? <AbsoluteFill style={{ background: `linear-gradient(rgba(0,0,0,${shot.topShade}) 0%, rgba(0,0,0,${shot.topShade * 0.75}) 22%, transparent 48%)` }} /> : null}
    </AbsoluteFill>
  );
};

/** Opacity, movement and blur of a shot while it enters (p) and while the next one enters (q). */
const transitionStyle = (enter: Shot["enter"], p: number, next: Shot["enter"] | null, q: number): { style: React.CSSProperties; blurY: number } => {
  let opacity = 1, scale = 1, ty = 0, blur = 0, blurY = 0;
  if (p < 1) {
    if (enter.kind === "dissolve") opacity = smooth(p);
    if (enter.kind === "dip") opacity = smooth(clamp(p * 2 - 1, 0, 1));
    if (enter.kind === "dive") { const e = 1 - (1 - clamp((p - 0.4) / 0.6, 0, 1)) ** 3; opacity = smooth(clamp((p - 0.4) / 0.18, 0, 1)); scale = 1.45 - 0.45 * e; blur = 14 * (1 - e); }
    if (enter.kind === "drop") { const e = Easing.inOut(Easing.cubic)(p); ty = (1 - e) * 100; blurY = 60 * Math.sin(Math.PI * p); }
  }
  if (next && q > 0) {
    if (next.kind === "dip") opacity *= 1 - smooth(clamp(q * 2, 0, 1));
    if (next.kind === "dive") { const u = clamp(q / 0.58, 0, 1); scale *= 1 + 0.9 * u ** 2; blur += 14 * u ** 2; }
    if (next.kind === "drop") { const e = Easing.inOut(Easing.cubic)(q); ty -= e * 100; blurY = 60 * Math.sin(Math.PI * q); }
  }
  return { style: { opacity, transform: `translateY(${ty}%) scale(${scale})`, filter: blur > 0.2 ? `blur(${blur}px)` : blurY > 0.5 ? "url(#whip)" : undefined }, blurY };
};

const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='480' height='480'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  1.6 0 0 0 -.45'/></filter><rect width='480' height='480' filter='url(#n)'/></svg>`;
  return <AbsoluteFill style={{ opacity: 0.1, mixBlendMode: "overlay", backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, backgroundPosition: `${Math.floor(random(`x${frame}`) * 480)}px ${Math.floor(random(`y${frame}`) * 480)}px` }} />;
};

export const StoryClips: React.FC<StoryClipsProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  let whip = 0;
  const layers = props.shots.map((shot, i) => {
    const next = props.shots[i + 1];
    const from = Math.round(shot.start * fps);
    const to = next ? Math.round((next.start + next.enter.d) * fps) : durationInFrames;
    if (frame < from || frame >= to) return null;
    const p = shot.enter.d ? clamp((t - shot.start) / shot.enter.d, 0, 1) : 1;
    const q = next && next.enter.d ? clamp((t - next.start) / next.enter.d, 0, 1) : 0;
    const { style, blurY } = transitionStyle(shot.enter, p, next?.enter ?? null, q);
    whip = Math.max(whip, blurY);
    return (
      <AbsoluteFill key={shot.id} style={style}>
        <Sequence from={from} layout="none"><ShotView shot={shot} assetDir={props.assetDir} index={i} /></Sequence>
      </AbsoluteFill>
    );
  });
  const fade = interpolate(frame, [durationInFrames - 22, durationInFrames - 3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <svg width="0" height="0" style={{ position: "absolute" }}><filter id="whip" x="0" y="-10%" width="100%" height="120%"><feGaussianBlur stdDeviation={`0 ${whip.toFixed(1)}`} /></filter></svg>
      <AbsoluteFill style={{ filter: "contrast(1.05) saturate(1.04)" }}>{layers}</AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 78% 72% at 50% 48%, transparent 55%, rgba(0,0,0,.5) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(transparent 58%, rgba(0,0,0,.42) 78%, rgba(0,0,0,.25) 100%)" }} />
      <Grain />
      <Captions words={props.words} />
      {props.texts.map((x) => <ScreenText key={x.text} {...x} />)}
      <AbsoluteFill style={{ backgroundColor: "#000", opacity: fade }} />
      <Audio src={staticFile(`${props.assetDir}/${props.audio}`)} />
    </AbsoluteFill>
  );
};
