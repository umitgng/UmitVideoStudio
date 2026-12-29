import React from "react";
import { Environment, Lightformer } from "@react-three/drei";
import { Bloom, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";

/** Post-processing: glow on anything brighter than white, darker corners, filmic tone mapping. */
export const PostFx: React.FC<{ fx: { bloom: boolean; vignette: boolean } }> = ({ fx }) => {
  if (!fx.bloom && !fx.vignette) return null;
  return (
    <EffectComposer multisampling={4}>
      <Bloom intensity={fx.bloom ? 0.9 : 0} luminanceThreshold={0.75} luminanceSmoothing={0.2} mipmapBlur radius={0.7} />
      <Vignette offset={0.32} darkness={fx.vignette ? 0.55 : 0} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
};

/**
 * Reflections without an HDRI download: a small environment map rendered once from glowing panels
 * in sunset colours. Shiny materials (gems, track, obstacles) pick it up.
 */
export const Reflections: React.FC = () => (
  <Environment resolution={256} frames={1}>
    <Lightformer form="rect" intensity={2.5} color="#ffb37a" position={[0, 4, -12]} scale={[30, 6, 1]} />
    <Lightformer form="rect" intensity={1.6} color="#b06cff" position={[0, 14, 0]} rotation-x={Math.PI / 2} scale={[30, 30, 1]} />
    <Lightformer form="rect" intensity={1.4} color="#2bf0ff" position={[-12, 3, 0]} rotation-y={Math.PI / 2} scale={[20, 4, 1]} />
    <Lightformer form="rect" intensity={1.4} color="#ff2bd6" position={[12, 3, 0]} rotation-y={-Math.PI / 2} scale={[20, 4, 1]} />
    <Lightformer form="ring" intensity={3} color="#ffffff" position={[0, 8, 10]} scale={4} />
  </Environment>
);
