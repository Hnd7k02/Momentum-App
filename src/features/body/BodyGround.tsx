import { useEffect, useMemo } from 'react';
import { BufferAttribute, BufferGeometry, Color, MeshBasicMaterial } from 'three';
import { BODY_GROUND } from './tokens';

/**
 * The ground under the body's feet (block 7B, contract §8; D257): a contact
 * shadow under each foot and a faint light around them.
 *
 * One flat disc in the scene, on the floor, whose colour fades to nothing at
 * its rim. It is geometry with a colour at each corner — a gradient the
 * graphics chip interpolates, never a blur and never a texture (D146) — and
 * it is in the scene, not a layer of the page: it turns and tilts with the
 * body and leaves the picture with the feet when a zoom looks elsewhere. It
 * costs one draw call and 1,728 triangles, and it answers no tap. Seen from
 * below the floor — the camera can tilt that far — it is not drawn: a floor
 * between the eye and the feet would darken the feet.
 *
 * The shadow lies where the soles stand and is darkest there: a single dark
 * spot between the feet, as it was until Forma IV, let the figure float.
 */

const SEGMENTS = 64;
const RINGS = 14;
/** Just under the soles, so the feet stand on it and never in it. */
const HEIGHT = -0.002;
/** The soles of Forma IV, in metres: beside the middle, before the axis, how wide, how long, and turned out by this. */
const SOLE = { x: 0.157, z: 0.052, wide: 0.058, long: 0.122, turned: (8.9 * Math.PI) / 180 };

/** How much of the light a sole takes at a place: all of it under the sole, softly less beside it. */
function underSole(x: number, z: number, side: 1 | -1): number {
  const dx = side * x - SOLE.x;
  const dz = z - SOLE.z;
  const across = dx * Math.cos(SOLE.turned) - dz * Math.sin(SOLE.turned);
  const along = dx * Math.sin(SOLE.turned) + dz * Math.cos(SOLE.turned);
  return Math.exp(-((across / SOLE.wide) ** 2) - (along / SOLE.long) ** 2);
}

/**
 * The colour at a place on the floor: the shadow over the glow — as one
 * colour and one opacity.
 */
function groundAt(x: number, z: number, shadow: Color, glow: Color): [number, number, number, number] {
  const distance = Math.hypot(x, z - SOLE.z / 2);
  const rim = Math.max(0, 1 - distance / BODY_GROUND.glowRadius);
  const between = Math.max(0, 1 - distance / BODY_GROUND.shadowRadius);
  const covered = Math.min(1, underSole(x, z, 1) + underSole(x, z, -1) + 0.3 * between * between);
  // Everything ends at the rim, the shadow too.
  const shadowAlpha = BODY_GROUND.shadowStrength * covered * Math.min(1, rim * 4);
  const glowAlpha = BODY_GROUND.glowStrength * rim * rim * (3 - 2 * rim);
  const alpha = 1 - (1 - shadowAlpha) * (1 - glowAlpha);
  if (alpha <= 0) return [glow.r, glow.g, glow.b, 0];
  // The shadow lies over the glow: what shows of the glow is what the shadow lets through.
  const fromGlow = (glowAlpha * (1 - shadowAlpha)) / alpha;
  const fromShadow = shadowAlpha / alpha;
  return [
    glow.r * fromGlow + shadow.r * fromShadow,
    glow.g * fromGlow + shadow.g * fromShadow,
    glow.b * fromGlow + shadow.b * fromShadow,
    alpha,
  ];
}

function groundGeometry(): BufferGeometry {
  const shadow = new Color(BODY_GROUND.shadow);
  const glow = new Color(BODY_GROUND.glow);
  const middle = SOLE.z / 2;
  const positions: number[] = [0, HEIGHT, middle];
  const colors: number[] = [...groundAt(0, middle, shadow, glow)];
  for (let ring = 1; ring <= RINGS; ring += 1) {
    const radius = (ring / RINGS) * BODY_GROUND.glowRadius;
    for (let segment = 0; segment < SEGMENTS; segment += 1) {
      const angle = (segment / SEGMENTS) * 2 * Math.PI;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius + middle;
      positions.push(x, HEIGHT, z);
      colors.push(...groundAt(x, z, shadow, glow));
    }
  }
  const index: number[] = [];
  const at = (ring: number, segment: number) => 1 + (ring - 1) * SEGMENTS + (segment % SEGMENTS);
  for (let segment = 0; segment < SEGMENTS; segment += 1) {
    // The middle fan, wound so the disc faces up.
    index.push(0, at(1, segment + 1), at(1, segment));
    for (let ring = 1; ring < RINGS; ring += 1) {
      index.push(at(ring, segment), at(ring, segment + 1), at(ring + 1, segment + 1));
      index.push(at(ring, segment), at(ring + 1, segment + 1), at(ring + 1, segment));
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 4));
  geometry.setIndex(index);
  return geometry;
}

/**
 * The ground is not part of the body and answers no tap. One function for
 * every render: a new one would be a changed prop, and a changed prop on
 * anything in the scene draws a frame — one for every render of the viewer,
 * with nothing moving (found with the measuring display, block 7B).
 */
const NO_RAYCAST = () => null;

export function BodyGround({ visible }: { visible: boolean }) {
  const geometry = useMemo(groundGeometry, []);
  const material = useMemo(
    () => new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false }),
    [],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  return <mesh geometry={geometry} material={material} visible={visible} raycast={NO_RAYCAST} renderOrder={1} />;
}
