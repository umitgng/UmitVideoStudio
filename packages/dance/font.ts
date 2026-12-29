import { useEffect, useState } from "react";
import { continueRender, delayRender } from "remotion";
import pressStart from "@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2";

// "Press Start 2P" (OFL-1.1) pixel font, bundled with the project; rendering waits until it is loaded.
export const PIXEL_FONT = "'Press Start 2P', 'Arial Black', monospace";

let loading: Promise<void> | null = null;
export const loadPixelFont = () =>
  (loading ??= new FontFace("Press Start 2P", `url(${pressStart}) format("woff2")`).load().then((f) => {
    document.fonts.add(f);
  }));

export const usePixelFont = () => {
  const [handle] = useState(() => delayRender("Loading pixel font"));
  useEffect(() => {
    loadPixelFont().then(() => continueRender(handle), () => continueRender(handle));
  }, [handle]);
};
