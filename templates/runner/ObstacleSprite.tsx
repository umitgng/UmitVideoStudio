import React from "react";
import { Img } from "remotion";
import type { Obstacle } from "./schema";

/** Vanishing point of the path clip, as a share of the frame. */
export const HORIZON = { x: 0.48, y: 0.56 };
const FAR = 0.12; // scale at the horizon
const NEAR = 1.45; // scale when it reaches the camera

/** How far along an obstacle is: 0 at the horizon, 1 at the camera; null when it is not on screen. */
export const progressOf = (o: Obstacle, t: number) => {
  const p = (t - o.appear) / Math.max(0.1, o.pass - o.appear);
  return p < 0 || p > 1.15 ? null : p;
};

type Props = { obstacle: Obstacle; src: string; t: number; width: number; height: number };

/**
 * An obstacle in true perspective: its distance shrinks at a steady speed, so it grows slowly far away and
 * rushes in at the end, like something on the path ahead. Ground obstacles sit on the path with a contact
 * shadow; air obstacles come in at head height from their side.
 */
export const ObstacleSprite: React.FC<Props> = ({ obstacle: o, src, t, width, height }) => {
  const p = progressOf(o, t);
  if (p === null) return null;
  // after it reaches the camera it stops growing and whips out of the frame (under us, or over our head)
  const past = Math.max(0, p - 1);
  const distance = 1 - Math.min(p, 1) * (1 - FAR / NEAR);
  const scale = (FAR / distance) * (1 + past * 1.5);
  const exit = past * height * 4.5;
  const hx = HORIZON.x * width, hy = HORIZON.y * height;
  const w = o.width * scale;
  const fadeIn = Math.min(1, p / 0.12), fadeOut = 1 - Math.min(1, past / 0.15);
  const opacity = fadeIn * fadeOut;
  const haze = Math.min(1, p * 1.6); // far away things are paler, like through jungle air
  const imgFilter = `saturate(${0.75 + 0.25 * haze}) brightness(${1.12 - 0.12 * haze}) drop-shadow(0 ${6 * scale}px ${10 * scale}px rgba(0,0,0,0.3))`;

  // where the path under the obstacle is: base reaches just below the frame bottom as it passes the camera
  const groundY = hy + ((height * 1.02 - hy) / NEAR) * Math.min(scale, NEAR) + (o.kind === "ground" ? exit : 0);
  const laneX = hx + o.lane * 0.2 * width * scale;

  if (o.kind === "ground") {
    const spin = o.roll ? -p * 600 : 0;
    return (
      <>
        <div
          style={{
            position: "absolute", left: laneX, top: groundY, width: w * 0.9, height: w * 0.17, opacity: opacity * 0.85,
            transform: "translate(-50%, -60%)", borderRadius: "50%",
            background: "radial-gradient(ellipse at center, rgba(25,15,5,0.55) 0%, rgba(25,15,5,0.25) 45%, transparent 72%)",
          }}
        />
        <div style={{ position: "absolute", left: laneX, top: groundY, width: w, opacity, transform: "translate(-50%, -100%)" }}>
          <Img src={src} style={{ width: "100%", display: "block", transform: `rotate(${spin}deg)`, transformOrigin: "50% 55%", filter: imgFilter }} />
        </div>
      </>
    );
  }

  // air: at head height, drifting in from its side to the middle; flapping bob
  const airY = hy - ((hy - height * 0.33) / NEAR) * Math.min(scale, NEAR) - exit;
  const drift = o.from * width * 0.36 * Math.max(0, 1 - p);
  const flap = o.flap ? Math.sin(t * Math.PI * 2 * 2.6) : 0;
  return (
    <>
      <div
        style={{
          position: "absolute", left: laneX + drift, top: groundY, width: w * 0.7, height: w * 0.1, opacity: opacity * 0.3,
          transform: "translate(-50%, -50%)", borderRadius: "50%",
          background: "radial-gradient(ellipse at center, rgba(25,15,5,0.6) 0%, transparent 70%)",
        }}
      />
      <div
        style={{
          position: "absolute", left: laneX + drift, top: airY + flap * 14 * scale, width: w, opacity,
          transform: `translate(-50%, -50%) rotate(${flap * 3}deg) scaleY(${1 + flap * 0.05})`,
        }}
      >
        <Img src={src} style={{ width: "100%", display: "block", filter: imgFilter }} />
      </div>
    </>
  );
};
