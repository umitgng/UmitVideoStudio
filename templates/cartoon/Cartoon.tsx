import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useDelayRender, useVideoConfig, type CalculateMetadataFunction } from "remotion";
import { PEOPLE, createStage, type Person, type Stage } from "../../packages/cartoon";
import { BIG_FONT, fontsReady } from "../../packages/core";
import { Captions } from "./Captions";
import type { CartoonProps } from "./schema";
import { mouthAt, timeline } from "./timeline";

export const calculateCartoonMetadata: CalculateMetadataFunction<CartoonProps> = ({ props }) => ({ durationInFrames: props.durationInFrames });

const SIGNS: Record<string, Record<string, string>> = {
  tr: { BAKERY: "FIRIN", BARBER: "BERBER", TAILOR: "TERZİ", CAFE: "KAHVEHANE", GROCERY: "BAKKAL", CHECKOUT: "KASA" },
};

const peopleOf = (cast: CartoonProps["cast"]): Record<string, Person> => {
  const own = Object.entries(cast).map(([name, { like, ...spec }]) => {
    if (like && !PEOPLE[like]) throw new Error(`cast "${name}" is like "${like}", who does not exist; there are: ${Object.keys(PEOPLE).join(", ")}`);
    return [name, like ? { ...PEOPLE[like], ...spec } : spec];
  });
  return { ...PEOPLE, ...Object.fromEntries(own) };
};

const Picture: React.FC<CartoonProps> = (props) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const [stage, setStage] = React.useState<Stage | null>(null);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [waiting] = React.useState(() => delayRender("Building the places"));
  const shots = React.useMemo(() => timeline(props), [props]);
  const { cast, signs, language } = props;
  const places = [...new Set(shots.map((s) => s.place))].join(" ");

  React.useEffect(() => {
    let made: Stage | null = null;
    let gone = false;
    fontsReady
      .then(() => {
        if (gone || !canvas.current) return;
        made = createStage({ canvas: canvas.current, width, height, places: places.split(" "), signs: { ...SIGNS[language], ...signs }, people: peopleOf(cast) });
        setStage(made);
      })
      .catch(cancelRender);
    return () => {
      gone = true;
      setStage(null);
      made?.dispose();
    };
  }, [width, height, places, cast, signs, language, cancelRender]);

  React.useLayoutEffect(() => {
    if (!stage) return;
    const shot = shots.find((s) => frame < s.to) ?? shots[shots.length - 1];
    stage.draw(shot, frame, (actor) => mouthAt(props, frame, actor));
    continueRender(waiting);
  }, [stage, frame, shots, props, continueRender, waiting]);

  return <canvas ref={canvas} width={width} height={height} style={{ width: "100%", height: "100%" }} />;
};

const Title: React.FC<CartoonProps["texts"][number]> = ({ from, to, text }) => {
  const { fps, width, height } = useVideoConfig();
  const t = useCurrentFrame() / fps;
  if (t < from || t >= to) return null;
  const grow = interpolate(t, [from, from + 0.18, from + 0.3], [0.6, 1.06, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ alignItems: "center", top: height * (width > height ? 0.08 : 0.13), opacity: interpolate(t, [from, from + 0.1, to - 0.2, to], [0, 1, 1, 0]) }}>
      <div style={{ fontFamily: BIG_FONT, fontSize: width > height ? 104 : 100, lineHeight: 1.12, color: "#ffd23f", textAlign: "center", whiteSpace: "pre-line", maxWidth: "84%", transform: `scale(${grow})`, WebkitTextStroke: "22px #1a1020", paintOrder: "stroke fill" }}>{text}</div>
    </AbsoluteFill>
  );
};

export const Cartoon: React.FC<CartoonProps> = (props) => (
  <AbsoluteFill style={{ backgroundColor: "#000" }}>
    <Picture {...props} />
    {props.captions === "none" ? null : <Captions words={props.words} look={props.captions} language={props.language} />}
    {props.texts.map((x) => <Title key={x.from + x.text} {...x} />)}
    {props.audio ? <Audio src={staticFile(`${props.assetDir}/${props.audio}`)} /> : null}
  </AbsoluteFill>
);
