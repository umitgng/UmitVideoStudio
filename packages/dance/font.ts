import { useEffect, useState } from "react";
import { cancelRender, continueRender, delayRender } from "remotion";
import latin from "@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2";
import latinExt from "@fontsource/press-start-2p/files/press-start-2p-latin-ext-400-normal.woff2";

// "Press Start 2P" (OFL-1.1) pixel font, bundled with the project; rendering waits until it is loaded.
export const PIXEL_FONT = "'Press Start 2P', monospace";

let loading: Promise<unknown> | null = null;
export const loadPixelFont = () =>
  (loading ??= Promise.all(
    [
      { url: latinExt, unicodeRange: "U+100-130, U+132-151, U+154-2BA, U+1E00-1EFF" },
      { url: latin, unicodeRange: "U+0-FF, U+131, U+152-153, U+2000-206F, U+20AC, U+2122, U+2212" },
    ].map(async ({ url, unicodeRange }) => {
      const font = new FontFace("Press Start 2P", `url(${url}) format("woff2")`, { unicodeRange });
      document.fonts.add(await font.load());
    }),
  ));

export const usePixelFont = () => {
  const [handle] = useState(() => delayRender("Loading pixel font"));
  useEffect(() => {
    loadPixelFont().then(() => continueRender(handle), cancelRender);
  }, [handle]);
};
