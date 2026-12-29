import React, { useMemo } from "react";
import * as THREE from "three";
import { useGLTF } from "@react-three/drei";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { Pose } from "./pose";

// Drives a rigged glTF humanoid (KayKit Rig_Medium bone names) with our dance poses, and can blend in
// the ready-made clips that ship with the rig (Cheering, Waving, Jump...). Everything is computed from
// the pose and the clip time passed in, so a frame always renders the same (no mixer clock).
//
// Retargeting: from the rig's T-pose we build a "zero" pose with arms and legs pointing straight down.
// A pose rotation is a delta in character space (facing +z), exactly as in the blocky Character, applied
// on top of each bone's zero world rotation. So the bones' own local axes never matter.

const D = Math.PI / 180;
/** three.js strips "." from node names on load: KayKit's "upperarm.l" is the bone "upperarml". */
const N = (name: string) => THREE.PropertyBinding.sanitizeNodeName(name);
const DOWN = new THREE.Vector3(0, -1, 0);
const e = (x: number, y: number, z: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x * D, y * D, z * D));

/** One ready-made clip to blend in: `time` in seconds (loops), `weight` 0 = pure pose, 1 = pure clip. */
export type ClipMix = { name: string; time: number; weight: number };

type Rig = {
  scene: THREE.Object3D;
  /** Bones in parent-before-child order. */
  bones: THREE.Bone[];
  /** Zero-pose world rotation (scene space) of every bone. */
  zero: Map<string, THREE.Quaternion>;
  /** T-pose local rotation and position of every bone. */
  baseQ: Map<string, THREE.Quaternion>;
  baseP: Map<string, THREE.Vector3>;
  /** World rotation (scene space) of a bone's non-bone parent (the armature node). */
  outerQ: Map<string, THREE.Quaternion>;
  /** Bone name prefix suffix for the screen-left / screen-right side, e.g. ".r" / ".l". */
  sl: string;
  sr: string;
  /** Pose metres → rig units (our blocky hips are 0.95 high). */
  unit: number;
};

const depth = (o: THREE.Object3D) => {
  let d = 0;
  for (let p = o.parent; p; p = p.parent) d++;
  return d;
};

const sampleClip = (clip: THREE.AnimationClip, time: number) => {
  const t = clip.duration > 0 ? ((time % clip.duration) + clip.duration) % clip.duration : 0;
  const q = new Map<string, THREE.Quaternion>();
  const p = new Map<string, THREE.Vector3>();
  for (const track of clip.tracks) {
    const dot = track.name.lastIndexOf(".");
    const bone = track.name.slice(0, dot);
    const prop = track.name.slice(dot + 1);
    // createInterpolant is set per track at runtime (slerp for quaternions) but missing from the types
    const v = (track as unknown as { createInterpolant: () => THREE.Interpolant }).createInterpolant().evaluate(t) as unknown as number[];
    if (prop === "quaternion") q.set(bone, new THREE.Quaternion(v[0], v[1], v[2], v[3]).normalize());
    if (prop === "position") p.set(bone, new THREE.Vector3(v[0], v[1], v[2]));
  }
  return { q, p };
};

const buildRig = (source: THREE.Object3D, clips: THREE.AnimationClip[]): Rig => {
  const scene = clone(source);
  scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.frustumCulled = false; // skinned meshes move outside their bind-pose bounds
    }
  });
  const bones: THREE.Bone[] = [];
  scene.traverse((o) => {
    if ((o as THREE.Bone).isBone) bones.push(o as THREE.Bone);
  });
  bones.sort((a, b) => depth(a) - depth(b));

  // Put the rig in its T-pose (the clip, when the file has one) before measuring.
  const tpose = clips.find((c) => c.name === "T-Pose");
  if (tpose) {
    const s = sampleClip(tpose, 0);
    for (const b of bones) {
      const q = s.q.get(b.name);
      if (q) b.quaternion.copy(q);
      const p = s.p.get(b.name);
      if (p) b.position.copy(p);
    }
  }
  scene.updateMatrixWorld(true);
  const baseQ = new Map(bones.map((b) => [b.name, b.quaternion.clone()]));
  const baseP = new Map(bones.map((b) => [b.name, b.position.clone()]));
  const world = new Map(bones.map((b) => [b.name, b.getWorldQuaternion(new THREE.Quaternion())]));
  const pos = new Map(bones.map((b) => [b.name, b.getWorldPosition(new THREE.Vector3())]));
  const outerQ = new Map<string, THREE.Quaternion>();
  for (const b of bones) if (b.parent && !(b.parent as THREE.Bone).isBone) outerQ.set(b.name, b.parent.getWorldQuaternion(new THREE.Quaternion()));

  // Which side is the viewer's left when the rig faces +z: the arm with negative x.
  const sl = (pos.get(N("upperarm.l"))?.x ?? 1) < 0 ? ".l" : ".r";
  const sr = sl === ".l" ? ".r" : ".l";

  // Zero pose: each limb segment turned (shortest way) to point straight down.
  const zero = new Map<string, THREE.Quaternion>();
  const limbs: [string, string][] = [];
  for (const s of [".l", ".r"]) {
    for (const [a, b] of [["upperarm", "lowerarm"], ["lowerarm", "wrist"], ["upperleg", "lowerleg"], ["lowerleg", "foot"]]) limbs.push([N(a + s), N(b + s)]);
  }
  for (const b of bones) zero.set(b.name, world.get(b.name)!.clone());
  for (const [bone, child] of limbs) {
    const a = pos.get(bone);
    const c = pos.get(child);
    if (!a || !c) continue;
    const dir = c.clone().sub(a).normalize();
    const turn = new THREE.Quaternion().setFromUnitVectors(dir, DOWN);
    zero.set(bone, turn.multiply(world.get(bone)!.clone()));
  }
  const hips = pos.get("hips")?.y ?? 0.95;
  return { scene, bones, zero, baseQ, baseP, outerQ, sl, sr, unit: hips / 0.95 };
};

/** Target world rotations (scene space) of the posed bones. */
const poseTargets = (rig: Rig, p: Pose) => {
  const t = new Map<string, THREE.Quaternion>();
  const z = (n: string) => rig.zero.get(N(n));
  const put = (name: string, delta: THREE.Quaternion) => {
    const zq = z(name);
    if (zq) t.set(N(name), delta.clone().multiply(zq));
  };
  const torso = e(p.bend, 0, p.lean);
  put("spine", e(p.bend / 2, 0, p.lean / 2));
  put("chest", torso);
  put("head", torso.clone().multiply(e(p.head[0], p.head[1], p.head[2])));
  const arm = (raw: Pose["armSL"], side: number, sfx: string) => {
    // Big-headed rigs hide arms raised straight up behind the head: above 95° the arm also comes
    // forward and opens less, so "hands up" reads as a V in front of the head.
    const over = Math.max(0, raw[1] - 95);
    const limb: Pose["armSL"] = [raw[0] + over * 0.55, raw[1] - over * 0.35, raw[2]];
    const upper = torso.clone().multiply(e(-limb[0], 0, side * limb[1]));
    put(`upperarm${sfx}`, upper);
    put(`lowerarm${sfx}`, upper.clone().multiply(e(-limb[2], 0, 0)));
  };
  const leg = (limb: Pose["legSL"], side: number, sfx: string) => {
    const upper = e(-limb[0], 0, side * limb[1]);
    put(`upperleg${sfx}`, upper);
    put(`lowerleg${sfx}`, upper.clone().multiply(e(limb[2], 0, 0)));
  };
  arm(p.armSL, -1, rig.sl);
  arm(p.armSR, 1, rig.sr);
  leg(p.legSL, -1, rig.sl);
  leg(p.legSR, 1, rig.sr);
  return t;
};

/** Pose → local bone rotations (parent-before-child), keeping unposed bones as in the T-pose. */
const poseLocals = (rig: Rig, p: Pose) => {
  const targets = poseTargets(rig, p);
  const worldNow = new Map<string, THREE.Quaternion>();
  const local = new Map<string, THREE.Quaternion>();
  for (const b of rig.bones) {
    const parentW = (b.parent as THREE.Bone).isBone ? worldNow.get(b.parent!.name)! : rig.outerQ.get(b.name) ?? new THREE.Quaternion();
    const target = targets.get(b.name);
    const l = target ? parentW.clone().invert().multiply(target) : rig.baseQ.get(b.name)!.clone();
    local.set(b.name, l);
    worldNow.set(b.name, parentW.clone().multiply(l));
  }
  return local;
};

export const RiggedDancer: React.FC<{
  /** glTF character (staticFile url). */
  url: string;
  /** glTF files that hold the rig's animation clips (KayKit Rig_Medium_*.glb). */
  clipUrls: string[];
  pose: Pose;
  clip?: ClipMix;
  position?: [number, number, number];
  /** Degrees, 0 = toward the camera. */
  facing?: number;
  scale?: number;
}> = ({ url, clipUrls, pose, clip, position = [0, 0, 0], facing = 0, scale = 1 }) => {
  const gltf = useGLTF(url);
  const clipFiles = useGLTF(clipUrls);
  const clips = useMemo(() => clipFiles.flatMap((f) => f.animations), [clipFiles]);
  const rig = useMemo(() => buildRig(gltf.scene, clips), [gltf.scene, clips]);

  // Pose the bones now (during render): the canvas draws after React commits this frame.
  const local = poseLocals(rig, pose);
  const hipsBase = rig.baseP.get("hips") ?? new THREE.Vector3();
  const hipsPose = hipsBase.clone().add(new THREE.Vector3(pose.x * rig.unit, pose.y * rig.unit, 0));
  const mix = clip && clip.weight > 0 ? clips.find((c) => c.name === clip.name) : undefined;
  const sampled = mix ? sampleClip(mix, clip!.time) : null;
  for (const b of rig.bones) {
    const q = local.get(b.name)!;
    const cq = sampled?.q.get(b.name);
    b.quaternion.copy(cq ? q.slerp(cq, clip!.weight) : q);
    if (b.name === "hips") {
      const cp = sampled?.p.get("hips");
      b.position.copy(cp ? hipsPose.lerp(cp, clip!.weight) : hipsPose);
    }
  }

  return (
    <group position={position} rotation={[0, (facing + pose.turn) * D, 0]} scale={scale}>
      <primitive object={rig.scene} />
    </group>
  );
};
