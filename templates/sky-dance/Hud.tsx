import React from "react";
import { AbsoluteFill, interpolate, random, spring } from "remotion";
import { PIXEL_FONT, pixelSvg } from "../../packages/dance";
import { HELMET, ICONS, LETTERS, LETTER_COLOR } from "./art";
import type { SkyDanceProps } from "./schema";
import type { Clock, Timeline } from "./timeline";

const INK = "#1b0f3b";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

type H = { c: Clock; v: number; fps: number; width: number; height: number; tl: Timeline; p: SkyDanceProps };

/** Pixel text with a hard dark outline (8 offsets) and a drop shadow: readable over any sky. */
const pixelText = (size: number, color: string): React.CSSProperties => {
  const o = Math.max(3, Math.round(size / 12));
  const ring = [
    [o, 0],
    [-o, 0],
    [0, o],
    [0, -o],
    [o, o],
    [-o, o],
    [o, -o],
    [-o, -o],
  ]
    .map(([x, y]) => `${x}px ${y}px 0 ${INK}`)
    .join(", ");
  return { fontFamily: PIXEL_FONT, fontSize: size, lineHeight: 1.25, color, textShadow: `${ring}, 0 ${o * 2}px 0 rgba(27,15,59,0.55)`, whiteSpace: "nowrap" };
};

/** Largest pixel-font size that keeps `text` inside the safe area (the font is about 1 em per letter). */
const fit = (text: string, max: number, width: number, safe: number) => Math.min(max, (width - 2 * safe) / (text.length * 1.05));

const Pop: React.FC<{ show: boolean; since: number; until: number; fps: number; top: number; children: React.ReactNode }> = ({ show, since, until, fps, top, children }) => {
  if (!show) return null;
  const s = spring({ frame: since * fps, fps, config: { damping: 10, stiffness: 180 } });
  const out = interpolate(until, [0, 0.15], [0, 1], clamp);
  return (
    <div style={{ position: "absolute", top, width: "100%", display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${0.3 + 0.7 * s})`, opacity: out }}>
      {children}
    </div>
  );
};

const Img: React.FC<{ rows: string[]; palette: Record<string, string>; size: number }> = ({ rows, palette, size }) => (
  <img src={pixelSvg(rows, palette)} style={{ width: size, height: (size * rows.length) / rows[0].length, imageRendering: "pixelated", filter: `drop-shadow(0 8px 0 rgba(27,15,59,0.5))` }} />
);

export const Hud: React.FC<H> = ({ c, v, fps, width, height, tl, p }) => {
  const s = c.s;
  const portrait = height > width;
  const safe = portrait ? 72 : 96;
  const top = (k: number) => height * k;
  /** A window in song time: visible, seconds since start, seconds until end. */
  const w = (from: number, to: number) => ({ show: s >= from && s < to, since: s - from, until: to - s });
  const intro = p.intro;
  const firstFreeze = (after: number) => Math.min(...tl.freezes.filter((f) => f.at > after).map((f) => f.at), Infinity);

  return (
    <AbsoluteFill>
      {/* ---------- letter shelf ---------- */}
      {s > intro.takeOff - 0.5 ? (
        <div style={{ position: "absolute", top: safe + 16, width: "100%", display: "flex", justifyContent: "center", gap: 14 }}>
          {p.letters.map((l) => {
            const got = s >= l.collectAt;
            const bump = got ? interpolate(s - l.collectAt, [0, 0.25], [1.4, 1], clamp) : 1;
            const spell = l.spellAt !== undefined && s >= l.spellAt ? interpolate(s - l.spellAt, [0, 0.12, 0.4], [1, 1.35, 1.12], clamp) : 1;
            return (
              <div
                key={l.letter}
                style={{
                  width: 104,
                  height: 104,
                  borderRadius: 14,
                  border: `6px solid ${INK}`,
                  background: got ? LETTER_COLOR[l.letter] : "rgba(255,255,255,0.28)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transform: `scale(${bump * spell})`,
                  boxShadow: spell > 1 ? `0 0 30px ${LETTER_COLOR[l.letter]}` : "0 6px 0 rgba(27,15,59,0.45)",
                }}
              >
                <Img rows={LETTERS[l.letter]} palette={{ x: got ? "#ffffff" : "rgba(27,15,59,0.35)" }} size={76} />
              </div>
            );
          })}
        </div>
      ) : null}

      {/* ---------- intro checklist ---------- */}
      <Pop {...w(intro.seatbelt, intro.helmet)} fps={fps} top={top(0.2)}>
        <span style={pixelText(fit("SEATBELT ON!", 78, width, safe), "#ffffff")}>SEATBELT ON!</span>
        {/* buckle: the tongue slides into the lock on the first click */}
        <svg width={420} height={120} style={{ marginTop: 40 }}>
          <rect x={20} y={46} width={380} height={28} fill="#3a3a5a" />
          <rect x={interpolate(s, [intro.seatbelt, intro.clicks[0] ?? intro.helmet], [40, 150], clamp)} y={30} width={90} height={60} rx={8} fill="#d9dbe8" stroke={INK} strokeWidth={6} />
          <rect x={220} y={22} width={110} height={76} rx={10} fill="#ff3355" stroke={INK} strokeWidth={6} />
        </svg>
      </Pop>
      {intro.clicks.map((at, i) => (
        <Pop key={`k${i}`} {...w(at, at + 0.45)} fps={fps} top={top(0.36) + i * 20}>
          <span style={pixelText(64, "#ffd84a")}>CLICK!</span>
        </Pop>
      ))}
      <Pop {...w(intro.helmet, intro.ready)} fps={fps} top={top(0.2)}>
        <span style={pixelText(fit("HELMET ON!", 78, width, safe), "#ffffff")}>HELMET ON!</span>
        <div style={{ marginTop: 30, transform: `translateY(${interpolate(s, [intro.helmet, intro.helmet + 0.35], [-260, 0], clamp)}px)` }}>
          <Img rows={HELMET.rows} palette={HELMET.palette} size={220} />
        </div>
      </Pop>
      <Pop {...w(intro.ready, intro.steady)} fps={fps} top={top(0.24)}>
        <span style={pixelText(96, "#ffd84a")}>READY...</span>
      </Pop>
      <Pop {...w(intro.steady, intro.count[0] ?? intro.takeOff)} fps={fps} top={top(0.24)}>
        <span style={pixelText(96, "#ff9ec4")}>STEADY...</span>
      </Pop>
      {intro.count.map((at, i) => (
        <Pop key={`n${i}`} {...w(at, intro.count[i + 1] ?? intro.takeOff)} fps={fps} top={top(0.22)}>
          <span style={pixelText(260, "#ffffff")}>{String(intro.count.length - i)}</span>
        </Pop>
      ))}
      <Pop {...w(intro.takeOff, intro.takeOff + 1.3)} fps={fps} top={top(0.22)}>
        <span style={pixelText(fit("TAKE OFF!", 110, width, safe), "#7fe7ff")}>TAKE OFF!</span>
      </Pop>

      {/* ---------- flying commands ---------- */}
      {p.actions
        .filter((a) => !a.soft)
        .map((a, i) => (
          <Pop key={`a${i}`} {...w(a.at - 0.55, a.at + Math.max(0.4, a.hold))} fps={fps} top={top(0.2)}>
            <span style={pixelText(120, a.move === "jump" ? "#ffd84a" : "#7fe7ff")}>{a.move === "jump" ? "JUMP!" : "DUCK!"}</span>
          </Pop>
        ))}

      {/* ---------- phonics on stage ---------- */}
      {p.letters.map((l, i) => {
        const next = p.letters[i + 1]?.soundAt ?? Infinity;
        const end = Math.min(next, firstFreeze(l.soundAt), l.soundAt + 6);
        const icon = ICONS[l.word.toLowerCase()];
        const showWord = s >= l.wordAt;
        return (
          <Pop key={`l${l.letter}`} {...w(l.soundAt, end)} fps={fps} top={top(0.12)}>
            <div style={{ background: LETTER_COLOR[l.letter], border: `8px solid ${INK}`, borderRadius: 28, padding: 20, boxShadow: "0 12px 0 rgba(27,15,59,0.5)" }}>
              <Img rows={LETTERS[l.letter]} palette={{ x: "#ffffff" }} size={170} />
            </div>
            {showWord ? (
              <div
                style={{
                  marginTop: 22,
                  display: "flex",
                  alignItems: "center",
                  gap: 30,
                  transform: `scale(${spring({ frame: (s - l.wordAt) * fps, fps, config: { damping: 10 } })})`,
                }}
              >
                {icon ? <Img rows={icon.rows} palette={icon.palette} size={140} /> : null}
                <span style={pixelText(fit(l.word, 84, width - 220, safe), "#ffffff")}>{l.word}</span>
              </div>
            ) : null}
          </Pop>
        );
      })}

      {/* ---------- freeze ---------- */}
      {tl.freezes.map((f, i) => {
        const inWindow = s >= f.at && (s < f.cut || (c.hold?.i === i && c.hold.left > 0));
        const resumeSince = s - f.cut;
        const holdK = c.hold?.i === i ? interpolate(c.hold.since, [0, 0.4], [0, 1], clamp) * interpolate(c.hold.left, [0, 0.3], [0, 1], clamp) : 0;
        return (
          <React.Fragment key={`f${i}`}>
            {holdK > 0 ? (
              <AbsoluteFill
                style={{
                  background: "radial-gradient(ellipse at center, rgba(180,235,255,0) 40%, rgba(180,235,255,0.75) 100%)",
                  opacity: holdK,
                }}
              />
            ) : null}
            <Pop show={inWindow} since={s - f.at + (c.hold?.i === i ? c.hold.since : 0)} until={c.hold?.i === i ? c.hold.left : 9} fps={fps} top={top(0.15)}>
              <span style={pixelText(fit("FREEZE!", 130, width, safe), "#bff4ff")}>FREEZE!</span>
              {c.hold?.i === i ? <span style={{ ...pixelText(190, "#ffffff"), marginTop: 40 }}>{Math.max(1, Math.ceil(c.hold.left))}</span> : null}
            </Pop>
            <Pop show={!c.hold && resumeSince >= 0 && resumeSince < 0.9} since={resumeSince} until={0.9 - resumeSince} fps={fps} top={top(0.17)}>
              <span style={pixelText(fit("DANCE!", 140, width, safe), "#ffd84a")}>DANCE!</span>
            </Pop>
          </React.Fragment>
        );
      })}

      {/* ---------- end ---------- */}
      {p.flyAgainAt !== undefined ? (
        <Pop {...w(p.flyAgainAt, Infinity)} fps={fps} top={top(0.3)}>
          <span style={pixelText(fit("LET'S FLY", 100, width, safe), "#ffffff")}>LET'S FLY</span>
          <span style={{ ...pixelText(fit("AGAIN!", 120, width, safe), "#ffd84a"), marginTop: 20 }}>AGAIN!</span>
        </Pop>
      ) : null}

      {/* ---------- subtitles (not during the intro checklist) ---------- */}
      {(() => {
        if (s < intro.takeOff + 1.3) return null;
        const lines = [...p.lyrics].sort((a, b) => a.at - b.at);
        const i = lines.findIndex((l, j) => !l.call && s >= l.at && s < Math.min(lines[j + 1]?.at ?? Infinity, l.at + 3));
        if (i < 0 || !lines[i].text.trim() || c.hold) return null;
        return (
          <div style={{ position: "absolute", bottom: portrait ? 250 : 110, width: "100%", display: "flex", justifyContent: "center" }}>
            <div style={{ maxWidth: width - 2 * safe, padding: "18px 30px", borderRadius: 20, background: "rgba(27,15,59,0.6)", textAlign: "center", ...pixelText(34, "#ffffff"), whiteSpace: "normal" }}>
              {lines[i].text}
            </div>
          </div>
        );
      })()}

      {/* twinkles in the sky during the outro */}
      {p.flyAgainAt !== undefined && s > p.flyAgainAt
        ? Array.from({ length: 24 }, (_, i) => {
            const x = random(`tw${i}`) * width;
            const y = random(`ty${i}`) * height * 0.6;
            const on = Math.sin(v * 6 + i) > 0.3;
            return on ? <div key={i} style={{ position: "absolute", left: x, top: y, width: 14, height: 14, background: "#ffffff", boxShadow: "0 0 12px #fff" }} /> : null;
          })
        : null}
    </AbsoluteFill>
  );
};
