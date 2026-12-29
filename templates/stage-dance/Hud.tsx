import React from "react";
import { AbsoluteFill, interpolate, spring } from "remotion";
import { PIXEL_FONT, pixelSvg } from "../../packages/dance";
import { ICONS, LETTERS, LETTER_COLOR } from "./art";
import type { StageDanceProps } from "./schema";
import type { Clock, Timeline } from "./timeline";

const INK = "#1b0f3b";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

type H = { c: Clock; fps: number; width: number; height: number; tl: Timeline; p: StageDanceProps };

/** Pixel text with a hard dark outline and a drop shadow: readable over any background. */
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

/** Largest pixel-font size that keeps `text` inside the safe area (about 1 em per letter). */
const fit = (text: string, max: number, width: number, safe: number) => Math.min(max, (width - 2 * safe) / (text.length * 1.05));

const Pop: React.FC<{ show: boolean; since: number; until: number; fps: number; top: number; children: React.ReactNode }> = ({ show, since, until, fps, top, children }) => {
  if (!show) return null;
  const s = spring({ frame: since * fps, fps, config: { damping: 11, stiffness: 160 } });
  const out = interpolate(until, [0, 0.15], [0, 1], clamp);
  return (
    <div style={{ position: "absolute", top, width: "100%", display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${0.3 + 0.7 * s})`, opacity: out }}>
      {children}
    </div>
  );
};

const Img: React.FC<{ rows: string[]; palette: Record<string, string>; size: number }> = ({ rows, palette, size }) => (
  <img src={pixelSvg(rows, palette)} style={{ width: size, height: (size * rows.length) / rows[0].length, imageRendering: "pixelated" }} />
);

export const Hud: React.FC<H> = ({ c, fps, width, height, tl, p }) => {
  const s = c.s;
  const portrait = height > width;
  const safe = portrait ? 72 : 96;
  const top = (k: number) => height * k;
  const w = (from: number, to: number) => ({ show: s >= from && s < to, since: s - from, until: to - s });
  const lines = [...p.lyrics].sort((a, b) => a.at - b.at);
  const firstLetter = Math.min(...p.letters.map((l) => l.soundAt), Infinity);

  return (
    <AbsoluteFill>
      {/* ---------- title while the moon rises ---------- */}
      <Pop {...w(0.2, p.titleUntil)} fps={fps} top={top(0.14)}>
        {p.title.split(" ").map((word, i) => (
          <span key={i} style={pixelText(fit(word, 130, width, safe), i % 2 ? "#ff9ee0" : "#ffe27a")}>
            {word}
          </span>
        ))}
      </Pop>

      {/* ---------- letter shelf ---------- */}
      {s >= firstLetter - 0.4 ? (
        <div style={{ position: "absolute", top: safe + 10, width: "100%", display: "flex", justifyContent: "center", gap: 14 }}>
          {p.letters.map((l) => {
            const got = s >= l.soundAt;
            const bump = got ? interpolate(s - l.soundAt, [0, 0.25], [1.35, 1], clamp) : 1;
            const spell = l.spellAt !== undefined && s >= l.spellAt ? interpolate(s - l.spellAt, [0, 0.12, 0.4], [1, 1.35, 1.12], clamp) : 1;
            return (
              <div
                key={l.letter}
                style={{
                  width: 100,
                  height: 100,
                  borderRadius: 14,
                  border: `6px solid ${INK}`,
                  background: got ? LETTER_COLOR[l.letter] : "rgba(255,255,255,0.14)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transform: `scale(${bump * spell})`,
                  boxShadow: spell > 1 ? `0 0 26px ${LETTER_COLOR[l.letter]}` : "0 6px 0 rgba(27,15,59,0.45)",
                }}
              >
                <Img rows={LETTERS[l.letter] ?? LETTERS.c} palette={{ x: got ? "#ffffff" : "rgba(255,255,255,0.35)" }} size={72} />
              </div>
            );
          })}
        </div>
      ) : null}

      {/* ---------- phonics card: letter, sound, picture, word ---------- */}
      {p.letters.map((l, i) => {
        const next = p.letters[i + 1]?.soundAt ?? Infinity;
        const freezeAt = Math.min(...tl.freezes.filter((f) => f.at > l.soundAt).map((f) => f.at), Infinity);
        const end = Math.min(next, freezeAt, l.soundAt + 4.5);
        const icon = ICONS[l.word.toLowerCase()];
        const showWord = s >= l.wordAt;
        return (
          <Pop key={`l${l.letter}`} {...w(l.soundAt, end)} fps={fps} top={top(0.115)}>
            <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
              <div style={{ background: LETTER_COLOR[l.letter], border: `8px solid ${INK}`, borderRadius: 28, padding: 20, boxShadow: "0 12px 0 rgba(27,15,59,0.5)" }}>
                <Img rows={LETTERS[l.letter] ?? LETTERS.c} palette={{ x: "#ffffff" }} size={180} />
              </div>
              {showWord && icon ? (
                <div
                  style={{
                    background: "rgba(27,15,59,0.55)",
                    border: `6px solid ${LETTER_COLOR[l.letter]}`,
                    borderRadius: 24,
                    padding: 18,
                    transform: `scale(${spring({ frame: (s - l.wordAt) * fps, fps, config: { damping: 10 } })})`,
                  }}
                >
                  <Img rows={icon.rows} palette={icon.palette} size={150} />
                </div>
              ) : null}
            </div>
            <span style={{ ...pixelText(46, "#ffe9a8"), marginTop: 26 }}>{`${l.sound}, ${l.sound}...`}</span>
            {showWord ? (
              <span style={{ ...pixelText(fit(l.word, 96, width, safe), "#ffffff"), marginTop: 14, transform: `scale(${spring({ frame: (s - l.wordAt) * fps, fps, config: { damping: 9 } })})` }}>
                {l.word}
              </span>
            ) : null}
          </Pop>
        );
      })}

      {/* ---------- calls: the words to do ---------- */}
      {lines.map((l, i) => {
        if (!l.call) return null;
        const until = Math.min(lines[i + 1]?.at ?? Infinity, l.at + 1.4);
        return (
          <Pop key={`c${i}`} {...w(l.at, until)} fps={fps} top={top(0.2)}>
            <span style={pixelText(fit(l.text, 130, width, safe), "#ffe27a")}>{l.text}</span>
          </Pop>
        );
      })}

      {/* ---------- freeze ---------- */}
      {tl.freezes.map((f, i) => {
        const mine = c.hold?.i === i;
        const inWindow = (s >= f.at && s < f.cut) || mine;
        const holdK = mine ? interpolate(c.hold!.since, [0, 0.4], [0, 1], clamp) * interpolate(c.hold!.left, [0, 0.3], [0, 1], clamp) : 0;
        const resumeSince = s - f.cut;
        // no DANCE! when the song itself calls the next move right away (CLAP!)
        const called = lines.some((l) => l.call && l.at >= f.cut && l.at < f.cut + 0.9);
        return (
          <React.Fragment key={`f${i}`}>
            {holdK > 0 ? (
              <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(120,190,255,0) 45%, rgba(110,170,255,0.45) 100%)", opacity: holdK }} />
            ) : null}
            <Pop show={inWindow} since={s - f.at + (mine ? c.hold!.since : 0)} until={mine ? c.hold!.left : 9} fps={fps} top={top(0.13)}>
              <span style={pixelText(fit("FREEZE!", 130, width, safe), "#bfe6ff")}>FREEZE!</span>
              {mine ? <span style={{ ...pixelText(180, "#ffffff"), marginTop: 36 }}>{Math.max(1, Math.ceil(c.hold!.left))}</span> : null}
            </Pop>
            <Pop show={!called && !c.hold && resumeSince >= 0 && resumeSince < 0.9} since={resumeSince} until={0.9 - resumeSince} fps={fps} top={top(0.15)}>
              <span style={pixelText(fit("DANCE!", 140, width, safe), "#ffe27a")}>DANCE!</span>
            </Pop>
          </React.Fragment>
        );
      })}

      {/* ---------- subtitles ---------- */}
      {(() => {
        if (c.hold) return null;
        const i = lines.findIndex((l, j) => !l.call && s >= l.at && s < Math.min(lines.slice(j + 1).find((n) => !n.call)?.at ?? Infinity, l.at + 3.2));
        if (i < 0 || !lines[i].text.trim()) return null;
        return (
          <div style={{ position: "absolute", bottom: portrait ? 230 : 100, width: "100%", display: "flex", justifyContent: "center" }}>
            <div style={{ maxWidth: width - 2 * safe, padding: "18px 30px", borderRadius: 20, background: "rgba(20,10,48,0.62)", textAlign: "center", ...pixelText(34, "#ffffff"), whiteSpace: "normal" }}>
              {lines[i].text}
            </div>
          </div>
        );
      })()}
    </AbsoluteFill>
  );
};
