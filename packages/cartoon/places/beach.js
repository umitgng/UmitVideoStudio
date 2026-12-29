// A beach: sand, the sea from z -4 on, a jetty and a boat that rocks.
import * as THREE from "three";

export default {
  outdoors: true,
  /** the sea lies where the hills would be */
  ownGround: true,
  build: ({ add, ball, block, dayNight, noShadow, paint, toon, tube }, g, animate) => {
    const sand = add(new THREE.PlaneGeometry(80, 16), paint("#f0d498"), 0, 0.004, 4, g, noShadow);
    sand.rotation.x = -Math.PI / 2;
    const water = toon({ color: "#3f94b4" }),
      sea = add(new THREE.PlaneGeometry(900, 500), water, 0, 0.03, -254, g, noShadow);
    sea.rotation.x = -Math.PI / 2;
    const foam = [];
    for (let i = 0; i < 4; i++) {
      const k = add(
        new THREE.PlaneGeometry(80, 0.3),
        dayNight(i ? "#8cc8d8" : "#fbfaf2", i ? "#4a64a8" : "#b8c4ee"),
        0,
        0.05 + i * 0.002,
        -4 - i * 2.2,
        g,
        noShadow,
      );
      k.rotation.x = -Math.PI / 2;
      foam.push(k);
    }
    const boat = new THREE.Group();
    boat.position.set(-2.6, 0.1, -9);
    g.add(boat);
    const s = new THREE.Shape();
    s.moveTo(-1.7, 0.8);
    s.lineTo(-1.3, 0);
    s.lineTo(1.3, 0);
    s.lineTo(1.9, 0.85);
    s.closePath();
    add(new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }), paint("#d8483c"), 0, 0, -0.5, boat);
    block(boat, 3.3, 0.1, 1.05, "#f4ecd8", 0.05, 0.78, 0);
    block(boat, 0.9, 0.7, 0.7, "#f4ecd8", -0.3, 1.15, 0);
    tube(boat, 0.04, 2.2, "#7a4a2c", 0.6, 1.8, 0);
    for (let i = 0; i < 9; i++) {
      block(g, 1.3, 0.07, 0.5, i % 2 ? "#b0784a" : "#a06c40", 2.9, 0.5, -3 - i * 0.54);
      if (i % 3 === 0) for (const q of [-1, 1]) tube(g, 0.08, 1.2, "#7a4a2c", 2.9 + q * 0.6, 0.35, -3 - i * 0.54);
    }
    const umbrella = new THREE.Group();
    umbrella.position.set(-1.9, 0, -1.6);
    umbrella.rotation.z = 0.12;
    g.add(umbrella);
    tube(umbrella, 0.035, 2.5, "#f4ecd8", 0, 1.25, 0);
    for (let i = 0; i < 8; i++)
      add(
        new THREE.ConeGeometry(1.25, 0.5, 3, 1, true, (i * Math.PI) / 4, Math.PI / 4),
        toon({ color: i % 2 ? "#f4ecd8" : "#e8783c", side: THREE.DoubleSide }),
        0,
        2.45,
        0,
        umbrella,
      );
    block(g, 0.85, 0.02, 1.7, "#4a90c8", -1.7, 0.02, -0.7).rotation.y = 0.2;
    ball(g, 0.2, "#e8584c", 1.2, 0.2, -1.4);
    for (const [x, z, c] of [
      [0.6, 0.9, "#e88a6a"],
      [-3.1, 0.4, "#f4ecd8"],
      [2.2, 0.2, "#e8a8b8"],
    ])
      ball(g, 0.07, c, x, 0.04, z, [1.2, 0.6, 1]);
    animate((S, f) => {
      water.color.set("#3f94b4").lerp(new THREE.Color("#1c2f6a"), S.night || 0);
      foam.forEach((k, i) => {
        k.position.z = -3.9 - i * 2.4 + 0.22 * Math.sin(f * 0.05 + i);
        k.scale.y = 1 + 0.4 * Math.sin(f * 0.06 + i * 2);
      });
      boat.position.y = 0.05 + 0.07 * Math.sin(f * 0.06);
      boat.rotation.z = 0.04 * Math.sin(f * 0.045);
    });
  },
};
