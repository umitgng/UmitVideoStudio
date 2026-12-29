import React from "react";
import { Img } from "remotion";
import { COUNTER } from "./Hud";
import { FLY, NEAR, SPOUT, project, type Coin } from "./motion";
import type { Obstacle } from "./schema";
import { C, clamp01, smooth } from "./theme";

type Size = { width: number; height: number };
const at = (x: number, y: number): React.CSSProperties => ({ position: "absolute", left: x, top: y });
const FULL: React.CSSProperties = { width: "100%", display: "block" };

const Shadow: React.FC<{ x: number; y: number; w: number; opacity: number }> = ({ x, y, w, opacity }) => (
  <div
    style={{
      ...at(x, y), width: w, height: w * 0.2, opacity, transform: "translate(-50%, -55%)", borderRadius: "50%",
      background: "radial-gradient(ellipse at center, rgba(12,4,30,0.85) 0%, rgba(12,4,30,0.5) 45%, transparent 72%)",
    }}
  />
);

/** Comic spark: spikes shooting out of a point; u runs 0..1. */
const Spark: React.FC<{ x: number; y: number; u: number; size: number; colors?: string[]; spikes?: number }> = ({ x, y, u, size, colors = [C.yellow, C.white], spikes = 12 }) => {
  if (u < 0.05 || u > 1) return null; // the very first frame would be just a dot of outline
  const inner = size * smooth(u * 1.1) * 0.8, outer = size * (1 - (1 - u) ** 3);
  return (
    <svg width={size * 2} height={size * 2} viewBox={`${-size} ${-size} ${size * 2} ${size * 2}`} style={{ ...at(x, y), transform: "translate(-50%, -50%)", overflow: "visible" }}>
      {Array.from({ length: spikes }, (_, i) => {
        const a = (i / spikes) * Math.PI * 2, r = i % 2 ? 0.72 : 1, w = ((1 - u) * size * 1.1) / spikes;
        const p = (d: number, o: number) => `${Math.cos(a) * d * r - Math.sin(a) * o} ${Math.sin(a) * d * r + Math.cos(a) * o}`;
        const mid = (inner + outer) / 2;
        return (
          <path
            key={i} d={`M${p(inner, 0)} L${p(mid, w)} L${p(outer, 0)} L${p(mid, -w)} Z`}
            fill={colors[i % colors.length]} stroke={C.ink} strokeWidth={4 * (1 - u) + 1} strokeLinejoin="round"
          />
        );
      })}
    </svg>
  );
};

/** 0 at the horizon, 1 at the camera; null when the obstacle is not on screen. */
export const progressOf = (o: Obstacle, t: number) => {
  const p = (t - o.appear) / Math.max(0.1, o.pass - o.appear);
  if (p < 0) return null;
  if (o.kind === "block") return t < (o.strike ?? o.pass) + 1 ? p : null;
  if (o.kind === "star") return t < o.pass + 0.5 ? p : null;
  return p > 1.15 ? null : p;
};

type SpriteProps = { obstacle: Obstacle; src: string; t: number; beat: number } & Size;

/** A question block flies in, waits overhead, jumps when it is hit and leaves over the camera. */
const Block: React.FC<SpriteProps & { p: number }> = ({ obstacle: o, src, t, beat, width, height, p }) => {
  const q = project(p, 0, 0.36, width, height), k = q.scale / NEAR, u = t - (o.strike ?? o.pass);
  const bump = u > 0 ? 120 * Math.sin(Math.PI * Math.min(1, u / 0.35)) : 0, gone = smooth((u - 0.45) / 0.45);
  const squash = u > 0 ? Math.exp(-u * 8) * Math.cos(u * 30) * 0.25 : 0, swing = Math.sin(Math.PI * beat);
  return (
    <>
      <div
        style={{
          ...at(q.x, q.y + swing * 12 * k - bump - gone * 900), width: o.width * k, opacity: clamp01(p / 0.08),
          transform: `translate(-50%, -50%) rotate(${swing * 3}deg) scale(${1 + squash}, ${1 - squash})`,
        }}
      >
        <Img src={src} style={{ ...FULL, filter: u > 0 && u < 0.1 ? "brightness(1.7)" : undefined }} />
      </div>
      <Spark x={q.x} y={q.y + o.width * 0.35} u={u / 0.5} size={430} spikes={18} colors={[C.yellow, C.white, C.pink]} />
    </>
  );
};

/** The power star floats up the middle and bursts when it is caught. */
const Star: React.FC<SpriteProps & { p: number }> = ({ obstacle: o, src, t, beat, width, height, p }) => {
  const q = project(p, 0, 0.52, width, height), k = q.scale / NEAR, u = t - o.pass, swing = Math.sin(Math.PI * beat);
  const size = o.width * k * (1 + 0.06 * Math.abs(swing)) * (1 + Math.max(0, u) * 4);
  return (
    <>
      <div style={{ ...at(q.x, q.y + swing * 18 * k), width: size, opacity: clamp01(p / 0.08) * clamp01(1 - u / 0.18), transform: `translate(-50%, -50%) rotate(${swing * 9}deg)` }}>
        <Img src={src} style={FULL} />
      </div>
      <Spark x={q.x} y={q.y} u={u / 0.5} size={900} spikes={26} colors={[C.yellow, C.cyan, C.pink, C.acid]} />
    </>
  );
};

/** An obstacle in true perspective; ground ones stand on the road with a growing shadow, air ones come at head height. */
export const ObstacleSprite: React.FC<SpriteProps> = (props) => {
  const { obstacle: o, src, t, beat, width, height } = props;
  const p = progressOf(o, t);
  if (p === null) return null;
  if (o.kind === "block") return <Block {...props} p={p} />;
  if (o.kind === "star") return <Star {...props} p={p} />;

  const sway = o.sway ? Math.sin(Math.PI * beat) : 0, hop = o.sway ? Math.abs(Math.cos(Math.PI * beat)) : 0;
  // past the camera it whips out of the frame: under us, or over our head
  const past = Math.max(0, p - 1), exit = past * height * 4.5, opacity = clamp01(p / 0.08) * (1 - clamp01(past / 0.15));
  const ground = project(p, o.lane, 1.04, width, height), w = o.width * ground.scale * (1 + past * 1.5);
  if (o.kind === "ground")
    return (
      <>
        <Shadow x={ground.x} y={ground.y + exit} w={w * 1.15} opacity={opacity} />
        <div style={{ ...at(ground.x, ground.y + exit - hop * 26 * ground.scale), width: w, opacity, transform: `translate(-50%, -97%) rotate(${sway * 5}deg)` }}>
          <Img src={src} style={FULL} />
        </div>
      </>
    );
  const air = project(p, o.lane, 0.42, width, height);
  return (
    <>
      <Shadow x={ground.x} y={ground.y} w={w * 0.8} opacity={opacity * 0.4} />
      <div style={{ ...at(air.x, air.y - exit + sway * 16 * air.scale), width: w, opacity, transform: `translate(-50%, -50%) rotate(${sway * 4}deg)` }}>
        <Img src={src} style={FULL} />
      </div>
    </>
  );
};

const PICKUP_Y = 0.67; // above the subtitle
const COIN = 165; // px at scale 1

/** A coin over the road, spinning toward the camera (drawn inside the moving world). */
export const RoadCoin: React.FC<{ coin: Coin; src: string; t: number } & Size> = ({ coin, src, t, width, height }) => {
  const p = 1 - (coin.at - t) / coin.travel;
  if (coin.kind !== "road" || p < 0 || p >= 1) return null;
  const q = project(p, coin.lane, PICKUP_Y, width, height), ground = project(p, coin.lane, 0.95, width, height), w = COIN * q.scale;
  const turn = Math.cos(t * 5 + coin.index), opacity = clamp01(p / 0.1);
  return (
    <>
      <Shadow x={ground.x} y={ground.y} w={w * 0.9} opacity={0.6 * opacity} />
      <div style={{ ...at(q.x, q.y), width: w, opacity, transform: `translate(-50%, -50%) scaleX(${(turn < 0 ? -1 : 1) * Math.max(0.18, Math.abs(turn))})` }}>
        <Img src={src} style={FULL} />
      </div>
    </>
  );
};

/** Frame position where a road coin is picked up. */
export const pickupOf = (coin: Coin, { width, height }: Size) => project(1, coin.lane, PICKUP_Y, width, height);

/** After the pick-up: a flash, then the coin flies to the counter (drawn over the world, in HUD space). */
export const CoinFlight: React.FC<{ coin: Coin; src: string; t: number } & Size> = ({ coin, src, t, width, height }) => {
  if (t < coin.at || t > coin.counted + 0.1) return null;
  const since = t - coin.at, pickup = pickupOf(coin, { width, height });
  let x0 = pickup.x, y0 = pickup.y, size = COIN * NEAR, fly = since;
  if (coin.kind === "block") {
    // out of the block in an arc, then off to the counter
    const s = Math.min(1, since / SPOUT);
    x0 = width / 2 + coin.lane * 170 * s;
    y0 = height * 0.36 - 330 * Math.sin(Math.PI * 0.8 * s) + 120 * s;
    size = 130;
    fly = since - SPOUT;
  }
  const f = smooth(fly / FLY);
  const x = x0 + (COUNTER.x - x0) * f, y = y0 + (COUNTER.y - y0) * f - Math.sin(Math.PI * f) * 90;
  return (
    <>
      {f < 1 ? (
        <div style={{ ...at(x, y), width: size + (80 - size) * f, transform: `translate(-50%, -50%) rotate(${f * 360}deg)` }}><Img src={src} style={FULL} /></div>
      ) : null}
      {coin.kind === "road" ? <Spark x={x0} y={y0} u={since / 0.4} size={230} /> : null}
    </>
  );
};
