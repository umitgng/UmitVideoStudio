import React from "react";
import { AbsoluteFill, interpolate, random, spring } from "remotion";
import { BIG_FONT } from "../../packages/core";
import type { Motion } from "./motion";
import type { Action, ThreeRunnerProps } from "./schema";
import { NEON } from "./World";

const INK = "#1b0f3b";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

type H = { t: number; total: number; fps: number; width: number; height: number; m: Motion; p: ThreeRunnerProps };

const outlined = (size: number, color = "#ffe600"): React.CSSProperties => ({
  fontFamily: BIG_FONT,
  fontWeight: 900,
  fontSize: size,
  lineHeight: 1,
  color,
  WebkitTextStroke: `${Math.round(size * 0.075)}px ${INK}`,
  paintOrder: "stroke fill",
  textShadow: `0 ${Math.round(size * 0.05)}px 0 rgba(27,15,59,0.6)`,
  letterSpacing: Math.round(size * 0.02),
  whiteSpace: "nowrap",
});

/** Largest font size (up to `max`) that keeps the text inside the safe area. */
const fit = (text: string, max: number, width: number, safe: number) => Math.min(max, (width - 2 * safe) / (text.length * 0.78));

/** A word that springs in at `from` and fades out at `to`. */
const Pop: React.FC<{ text: string; from: number; to: number; t: number; fps: number; top: number; size: number; color?: string }> = ({
  text,
  from,
  to,
  t,
  fps,
  top,
  size,
  color,
}) => {
  if (t < from || t > to) return null;
  const s = spring({ frame: (t - from) * fps, fps, config: { damping: 9, stiffness: 170 } });
  const out = interpolate(t, [to - 0.15, to], [1, 0], clamp);
  return (
    <div
      style={{
        position: "absolute",
        top,
        width: "100%",
        textAlign: "center",
        transform: `scale(${0.25 + 0.75 * s}) rotate(${(1 - s) * -8}deg)`,
        opacity: out,
        ...outlined(size, color),
      }}
    >
      {text}
    </div>
  );
};

const Gem: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 40 40">
    <polygon points="20,2 38,16 20,38 2,16" fill="#2bf0ff" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <polygon points="20,2 28,16 20,38 12,16" fill="#a8fbff" />
    <line x1="2" y1="16" x2="38" y2="16" stroke={INK} strokeWidth={3} />
  </svg>
);

const Arrow: React.FC<{ move: Action["move"]; size: number }> = ({ move, size }) => {
  const rot = { jump: 0, duck: 180, left: -90, right: 90 }[move as "jump"];
  if (rot === undefined) return null;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ transform: `rotate(${rot}deg)` }}>
      <path d="M50 10 L88 52 L64 52 L64 90 L36 90 L36 52 L12 52 Z" fill="#ffe600" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
    </svg>
  );
};

const label = (a: Action) => `${a.move.toUpperCase()}!`;

export const Hud: React.FC<H> = ({ t, total, fps, width, height, m, p }) => {
  const portrait = height > width;
  const safe = portrait ? 72 : 96;

  // ---------- gems ----------
  const got = m.gems.filter((g) => g.t <= t).length;
  const lastGem = m.gems.filter((g) => g.t <= t).at(-1);
  const bump = lastGem ? interpolate(t - lastGem.t, [0, 0.18], [1.35, 1], clamp) : 1;

  // ---------- lines ----------
  const lines = [...p.lyrics].sort((a, b) => a.at - b.at);
  const nextAt = (i: number) => lines[i + 1]?.at ?? Infinity;
  const sub = lines.findIndex((l, i) => !l.call && t >= l.at && t < Math.min(nextAt(i), l.at + 3.2));

  // ---------- boosts, claps ----------
  const boost = m.boostEnv(t);
  const clap = p.actions.filter((a) => a.move === "clap" && t >= a.at && t < a.at + 0.15).length ? 1 : 0;
  const clapFlash = p.actions.reduce((s, a) => (a.move === "clap" && t >= a.at ? Math.max(s, 1 - (t - a.at) / 0.15) : s), 0) * clap;

  const actionTop = height * (portrait ? 0.2 : 0.12);
  const callTop = height * (portrait ? 0.36 : 0.3);
  const beat = m.beatIndex(t);

  return (
    <AbsoluteFill>
      {/* speed lines while boosting */}
      {boost > 0.01 ? (
        <svg width={width} height={height} style={{ position: "absolute", opacity: boost * 0.8 }}>
          {Array.from({ length: 28 }, (_, i) => {
            const ang = random(`sl${i}`) * Math.PI * 2;
            const r0 = 0.3 + ((t * 2.2 + random(`so${i}`)) % 1) * 0.6;
            const cx = width / 2;
            const cy = height * 0.45;
            const R = Math.hypot(width, height) / 2;
            return (
              <line
                key={i}
                x1={cx + Math.cos(ang) * R * r0}
                y1={cy + Math.sin(ang) * R * r0}
                x2={cx + Math.cos(ang) * R * (r0 + 0.25)}
                y2={cy + Math.sin(ang) * R * (r0 + 0.25)}
                stroke="#ffffff"
                strokeWidth={6}
                strokeLinecap="round"
                opacity={0.7}
              />
            );
          })}
        </svg>
      ) : null}
      {clapFlash > 0 ? <AbsoluteFill style={{ background: "#ffffff", opacity: clapFlash * 0.35 }} /> : null}
      {/* flash as the camera lands on the track and as a boost kicks in */}
      {p.fx.sparkles
        ? [p.goAt - 0.05, ...p.boosts.map((b) => b.from)].map((at, i) =>
            t >= at && t < at + 0.3 ? <AbsoluteFill key={`f${i}`} style={{ background: "#ffffff", opacity: (1 - (t - at) / 0.3) * 0.5 }} /> : null,
          )
        : null}

      {/* progress and gems */}
      <div style={{ position: "absolute", top: safe + 10, left: safe + 20, right: safe + 20, height: 26, borderRadius: 13, background: "rgba(27,15,59,0.55)", border: `5px solid ${INK}` }}>
        <div
          style={{
            width: `${Math.min(100, (t / total) * 100)}%`,
            height: "100%",
            borderRadius: 13,
            background: "linear-gradient(90deg, #ff2bd6, #ffe600, #2bf0ff)",
          }}
        />
      </div>
      {t >= p.goAt - 0.5 ? (
        <div style={{ position: "absolute", top: safe + 62, right: safe + 20, display: "flex", alignItems: "center", gap: 12, transform: `scale(${bump})`, transformOrigin: "right center" }}>
          <Gem size={portrait ? 64 : 54} />
          <span style={outlined(portrait ? 64 : 54, "#ffffff")}>{got}</span>
        </div>
      ) : null}

      {/* title and count-in */}
      {t < p.titleUntil
        ? p.title.map((line, i) => (
            <Pop key={i} text={line} from={0.1 + i * 0.25} to={p.titleUntil} t={t} fps={fps} top={height * (portrait ? 0.14 : 0.1) + i * fit(line, 170, width, safe) * 1.05} size={fit(line, 170, width, safe)} color={i % 2 ? "#ff7ae0" : "#ffe600"} />
          ))
        : null}
      {p.countIn.map((at, i) => (
        <Pop key={`c${i}`} text={String(i + 1)} from={at} to={p.countIn[i + 1] ?? at + 0.6} t={t} fps={fps} top={callTop} size={portrait ? 360 : 300} color="#ffffff" />
      ))}

      {/* big calls ("READY?", "GO!", "GREAT JOB!") */}
      {lines.map((l, i) =>
        l.call ? (
          <Pop key={`l${i}`} text={l.text} from={l.at} to={Math.min(nextAt(i), l.at + 1.8)} t={t} fps={fps} top={callTop} size={fit(l.text, 190, width, safe)} color="#ffe600" />
        ) : null,
      )}

      {/* move commands */}
      {p.actions.map((a, i) => {
        const from = a.warn ?? a.at - (a.soft ? 0.12 : 0.6);
        const to = a.at + (a.soft ? 0.3 : 0.45);
        if (t < from || t > to) return null;
        const size = fit(label(a), portrait ? 200 : 180, width, safe);
        const warnLen = Math.max(0.01, a.at - from);
        return (
          <React.Fragment key={`a${i}`}>
            <Pop text={label(a)} from={from} to={to} t={t} fps={fps} top={actionTop} size={size} />
            {!a.soft && t < a.at ? (
              <div style={{ position: "absolute", top: actionTop + size * 1.2, width: "100%", display: "flex", justifyContent: "center" }}>
                <div style={{ position: "relative", width: 150, height: 150 }}>
                  <svg width={150} height={150} style={{ position: "absolute" }}>
                    <circle cx={75} cy={75} r={60} stroke="rgba(27,15,59,0.6)" strokeWidth={18} fill="none" />
                    <circle
                      cx={75}
                      cy={75}
                      r={60}
                      stroke="#ffe600"
                      strokeWidth={13}
                      fill="none"
                      strokeLinecap="round"
                      strokeDasharray={2 * Math.PI * 60}
                      strokeDashoffset={2 * Math.PI * 60 * (1 - (a.at - t) / warnLen)}
                      transform="rotate(-90 75 75)"
                    />
                  </svg>
                  <div style={{ position: "absolute", left: 35, top: 35 }}>
                    <Arrow move={a.move} size={80} />
                  </div>
                </div>
              </div>
            ) : null}
          </React.Fragment>
        );
      })}

      {p.boosts.map((b, i) => (
        <Pop key={`b${i}`} text={b.label} from={b.from} to={b.from + 1.4} t={t} fps={fps} top={actionTop} size={fit(b.label, 200, width, safe)} color="#2bf0ff" />
      ))}

      {/* gem total */}
      {p.scoreAt !== undefined && t >= p.scoreAt ? (
        <div
          style={{
            position: "absolute",
            top: height * (portrait ? 0.56 : 0.5),
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 10,
            transform: `scale(${spring({ frame: (t - p.scoreAt) * fps, fps, config: { damping: 10 } })})`,
          }}
        >
          <span style={outlined(portrait ? 90 : 70, "#ffffff")}>YOU GOT</span>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <Gem size={portrait ? 150 : 110} />
            <span style={outlined(portrait ? 170 : 130)}>{got}</span>
          </div>
          <span style={outlined(portrait ? 90 : 70, "#ffffff")}>GEMS!</span>
        </div>
      ) : null}

      {/* subtitle */}
      {sub >= 0 && lines[sub].text.trim() ? (
        <div style={{ position: "absolute", bottom: portrait ? 330 : 140, width: "100%", display: "flex", justifyContent: "center" }}>
          <div
            style={{
              maxWidth: width - 2 * safe,
              padding: "14px 34px",
              borderRadius: 26,
              background: "rgba(27,15,59,0.55)",
              textAlign: "center",
              // fixed size, wraps to two lines instead of shrinking
              ...outlined(portrait ? 60 : 54, "#ffffff"),
              lineHeight: 1.2,
              whiteSpace: "normal",
            }}
          >
            {lines[sub].text}
          </div>
        </div>
      ) : null}

      {/* beat dots */}
      <div style={{ position: "absolute", bottom: portrait ? 220 : 60, width: "100%", display: "flex", justifyContent: "center", gap: 28 }}>
        {[0, 1, 2, 3].map((i) => {
          const on = ((beat % 4) + 4) % 4 === i;
          return (
            <div
              key={i}
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                background: on ? NEON[i] : "rgba(255,255,255,0.35)",
                border: `6px solid ${INK}`,
                transform: `scale(${on ? 1 + m.beatPulse(t) * 0.4 : 1})`,
              }}
            />
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
