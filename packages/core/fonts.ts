import { cancelRender, continueRender, delayRender } from "remotion";
import archivoLatin from "@fontsource/archivo-black/files/archivo-black-latin-400-normal.woff2";
import archivoExt from "@fontsource/archivo-black/files/archivo-black-latin-ext-400-normal.woff2";
import openLatin from "@fontsource/open-sans/files/open-sans-latin-600-normal.woff2";
import openExt from "@fontsource/open-sans/files/open-sans-latin-ext-600-normal.woff2";
import openCyrillic from "@fontsource/open-sans/files/open-sans-cyrillic-600-normal.woff2";
import openGreek from "@fontsource/open-sans/files/open-sans-greek-600-normal.woff2";
import gelasioLatin from "@fontsource/gelasio/files/gelasio-latin-700-normal.woff2";
import gelasioExt from "@fontsource/gelasio/files/gelasio-latin-ext-700-normal.woff2";

// The fonts of the templates come with the project (all OFL-1.1), so a film looks the same on Windows, macOS and Linux.
// They cover Latin letters with accents (Turkish, Spanish, Polish...); TEXT_FONT also Cyrillic and Greek. For another
// script add its @fontsource package here, otherwise the computer's own font steps in and looks different elsewhere.

/** Heavy, for titles, calls and lyrics. */
export const BIG_FONT = "'Archivo Black', 'Open Sans', sans-serif";
/** Calm and easy to read, for captions. */
export const TEXT_FONT = "'Open Sans', sans-serif";
/** With serifs, for the titles of a story. */
export const STORY_FONT = "Gelasio, 'Open Sans', serif";

const EXT = "U+100-2BA, U+2BD-2C5, U+2C7-2CC, U+2CE-2D7, U+2DD-2FF, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF";
// each file holds one part of the letters; the weight range keeps the browser from thickening the font by itself
const FILES: [family: string, url: string, range?: string][] = [
  ["Archivo Black", archivoLatin],
  ["Archivo Black", archivoExt, EXT],
  ["Open Sans", openLatin],
  ["Open Sans", openExt, EXT],
  ["Open Sans", openCyrillic, "U+400-4FF, U+2116"],
  ["Open Sans", openGreek, "U+370-3FF"],
  ["Gelasio", gelasioLatin],
  ["Gelasio", gelasioExt, EXT],
];
const LATIN = "U+0-FF, U+131, U+152-153, U+2BB-2BC, U+2C6, U+2DA, U+2DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD";

/** Resolves when every font is there: a canvas, unlike a page, is not drawn again when one arrives. */
export let fontsReady: Promise<unknown> = Promise.resolve();
if (typeof document !== "undefined") {
  const waiting = delayRender("Loading the fonts");
  fontsReady = Promise.all(
    FILES.map(async ([family, url, range]) => {
      const font = new FontFace(family, `url(${url}) format("woff2")`, { weight: "100 900", unicodeRange: range ?? LATIN });
      document.fonts.add(await font.load());
    }),
  );
  fontsReady.then(() => continueRender(waiting), cancelRender);
}
