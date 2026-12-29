import { useWindowedAudioData, visualizeAudio } from "@remotion/media-utils";
import { useCurrentFrame, useVideoConfig } from "remotion";

/**
 * Loudness of the low frequencies at the current frame, 0..1.
 * Stateless per frame, so it renders identically in Studio and in parallel render workers.
 */
export const useAudioLevel = (src: string, bands = 32): number => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { audioData, dataOffsetInSeconds } = useWindowedAudioData({
    src,
    frame,
    fps,
    windowInSeconds: 10,
  });
  if (!audioData) return 0;

  const spectrum = visualizeAudio({
    audioData,
    frame,
    fps,
    numberOfSamples: bands,
    optimizeFor: "speed",
    dataOffsetInSeconds,
  });
  // The lowest quarter of the spectrum carries kick and bass.
  const low = spectrum.slice(0, Math.max(1, Math.floor(bands / 4)));
  const avg = low.reduce((a, b) => a + b, 0) / low.length;
  return Math.min(1, avg * 4);
};
