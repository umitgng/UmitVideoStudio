// Three drawn pictures instead of clips, and captions without a voice: the timing shows how a told story is built.
const night = (body) => `<defs><linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1b3d"/><stop offset="0.62" stop-color="#3b4f86"/><stop offset="1" stop-color="#0b1a33"/></linearGradient></defs>
  <rect width="1080" height="1920" fill="url(#n)"/>${Array.from({ length: 60 }, (_, i) => `<circle cx="${(i * 397) % 1080}" cy="${(i * 211) % 900}" r="${2 + (i % 3)}" fill="#fff" opacity="${0.35 + (i % 5) / 8}"/>`).join("")}${body}`;
const sea = (y) => `<rect y="${y}" width="1080" height="${1920 - y}" fill="#14305c"/>${Array.from({ length: 40 }, (_, i) => `<path d="M${(i * 619) % 1080} ${y + 40 + ((i * 97) % (1880 - y))} q30 -16 60 0 t60 0" stroke="#4d78b8" stroke-width="6" fill="none" opacity="0.7"/>`).join("")}`;
const tower = `<path d="M430 1180 L480 560 h120 L650 1180 Z" fill="#f3ead8"/><path d="M452 910 L464 760 h152 l12 150 Z M438 1080 h204 l8 100 h-220 z" fill="#c8453b"/><rect x="455" y="470" width="170" height="100" fill="#ffd97a"/><path d="M440 470 L540 380 L640 470 Z" fill="#c8453b"/>`;
const rock = `<path d="M180 1330 Q300 1130 540 1160 Q800 1120 920 1330 Z" fill="#2b2a3c"/>`;
const boat = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-170 0 H170 L110 90 H-110 Z" fill="#8a4b2a"/><path d="M0 -10 V-260 L130 -30 Z" fill="#f7f0df"/><path d="M-14 -10 V-220 L-110 -30 Z" fill="#e6d9bd"/></g>`;

const SENTENCES = [
  [0.6, "On a rock in the sea stood an old lighthouse."],
  [4.6, "One night a small boat lost its way in the dark."],
  [8.8, "Then the lamp came on, and the boat found its way home."],
];
const PACE = 9; // frames a word

export default async ({ tune, picture }) => {
  tune("mix.wav", 15);
  await Promise.all([
    picture("images/lighthouse.png", night(sea(1250) + rock + tower), 1080, 1920),
    picture("images/boat.png", night(sea(1100) + boat(560, 1270, 1.2)), 1080, 1920),
    picture("images/light.png", night(`${sea(1250)}<path d="M560 510 L0 900 V1240 Z" fill="#ffe9a0" opacity="0.55"/>${rock}${tower}${boat(190, 1430, 0.8)}`), 1080, 1920),
  ]);
  return {
    audio: "mix.wav",
    durationInFrames: 450,
    shots: [
      { id: "lighthouse", start: 0, still: "images/lighthouse.png", cam: [{ t: 0, s: 1.05 }, { t: 5, s: 1.3, y: 0.45 }] },
      { id: "boat", start: 4.3, still: "images/boat.png", cam: [{ t: 0, s: 1.35, x: 0.4, y: 0.6 }, { t: 5, s: 1.15, x: 0.55, y: 0.6 }], enter: { kind: "dissolve", d: 0.6 } },
      { id: "light", start: 8.6, still: "images/light.png", cam: [{ t: 0, s: 1.4, x: 0.5, y: 0.35 }, { t: 5.5, s: 1.05 }], enter: { kind: "dip", d: 0.6 } },
    ],
    texts: [{ from: 12.9, to: 14.6, text: "The Old\nLighthouse", kind: "title", at: [12.9, 13.3] }],
    words: SENTENCES.flatMap(([at, text], line) => text.split(" ").map((word, i) => ({ text: word, from: Math.round(at * 30) + i * PACE, to: Math.round(at * 30) + (i + 1) * PACE - 1, line }))),
  };
};
