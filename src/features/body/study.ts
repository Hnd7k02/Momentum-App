import { Color, type MeshStandardMaterial } from 'three';
import { BODY_BASE_COLOR, BODY_LOOK, type BodyLook } from './tokens';

// Dev harness only. Same triangle index, silhouette and ray hits as the
// bare legs. Multiplication preserves the hue of a highlighted region.
function textile(material: MeshStandardMaterial, neutralWaist = false) {
  material.customProgramCacheKey = () => neutralWaist ? 'study-textile-v2' : 'study-textile-v1';
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 vMetres;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
    vMetres=(modelMatrix * vec4(transformed,1.)).xyz;`,
      );
    if (neutralWaist) {
      shader.uniforms.clothBase = { value: new Color(BODY_BASE_COLOR) };
      shader.uniforms.legPanel = {
        value: material.name === 'quadriceps' || material.name === 'hamstringsGlutes' ? 1 : 0,
      };
    }
    shader.fragmentShader =
      (neutralWaist ? 'uniform vec3 clothBase; uniform float legPanel;\n' : '') +
      'varying vec3 vMetres;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
    float side=abs(vMetres.x);
    float waist=vMetres.y-1.034-.009*smoothstep(.025,.15,side);
    float hem=vMetres.y-.748+.007*smoothstep(.045,.18,side);
    float cover=smoothstep(-.002,.002,hem)*(1.-smoothstep(-.002,.002,waist));
    float seams=smoothstep(-.025,-.021,waist)+1.-smoothstep(.009,.013,hem);
    float band=1.-smoothstep(.001,.004,abs(waist+.023));
    ${neutralWaist ? `
    // The waist and cloth over the torso are neutral. Leg tint and
    // selection glow still pass through the two leg panels.
    float neutral=cover*max(1.-legPanel,smoothstep(-.026,-.023,waist));
    vec3 base=clothBase;
    #if defined(USE_COLOR_ALPHA) || defined(USE_COLOR)
      base*=vColor.rgb;
    #endif
    diffuseColor.rgb=mix(diffuseColor.rgb,base,neutral);
    totalEmissiveRadiance*=1.-neutral;` : ''}
    diffuseColor.rgb*=mix(1.,.32+.052*seams-.09*band,cover);`,
      );
  };
}

export function studyLook(variant: string | null): BodyLook | undefined {
  if (!variant || !['light', 'head', 'sport', 'contour'].includes(variant)) return;
  const soft = variant === 'contour';
  return {
    ...BODY_LOOK,
    hemisphere: soft ? 0.54 : 0.51,
    key: { position: [-2.25, 3.5, 2.1], intensity: soft ? 1.2 : 1.31 },
    fill: { ...BODY_LOOK.fill, intensity: 0.26 },
    back: { ...BODY_LOOK.back, intensity: soft ? 1.83 : 2.14 },
    surface: {
      ...BODY_LOOK.surface,
      roughness: soft ? 0.63 : 0.56,
      inertRoughness: soft ? 0.72 : 0.66,
      ...(variant === 'sport' || soft ? { dress: (material: MeshStandardMaterial) => textile(material, soft) } : {}),
    },
  };
}
