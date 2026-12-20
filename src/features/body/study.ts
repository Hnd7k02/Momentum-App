import { Color, type MeshStandardMaterial } from 'three';
import { INERT_REGION } from './muscleMeshMap';
import { BODY_BASE_COLOR, BODY_LOOK, type BodyLook } from './tokens';

// Dev harness only. All three looks keep the model and ray hits identical.
type Kit = 'sport' | 'contour' | 'shorts';

function metres(source: string) {
  return (
    'varying vec3 vMetres;\n' +
    source.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
    vMetres=(modelMatrix * vec4(transformed,1.)).xyz;`,
    )
  );
}

// The chest mesh extends up the throat. End the tint along the clavicles.
// Match the live neck colour even as selection dims all other muscles.
function dress(kit: Kit) {
  let neck = new Color(BODY_BASE_COLOR);
  return (material: MeshStandardMaterial) => {
    if (['quadriceps', 'hamstringsGlutes', 'core', 'back'].includes(material.name)) {
      textile(material, kit);
    }
    if (kit !== 'shorts') return;
    if (material.name === INERT_REGION) neck = material.color;
    if (material.name !== 'chest') return;
    material.customProgramCacheKey = () => 'study-clavicle';
    material.onBeforeCompile = (shader) => {
      shader.uniforms.neck = { value: neck };
      shader.vertexShader = metres(shader.vertexShader);
      shader.fragmentShader =
        'uniform vec3 neck; varying vec3 vMetres;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float clavicle=1.422+.032*smoothstep(.0,.158,abs(vMetres.x));
          float collar=smoothstep(clavicle-.003,clavicle+.003,vMetres.y);
          vec3 base=neck;
          #if defined(USE_COLOR_ALPHA) || defined(USE_COLOR)
            base*=vColor.rgb;
          #endif
          diffuseColor.rgb=mix(diffuseColor.rgb,base,collar);
          totalEmissiveRadiance*=1.-collar;`,
        );
    };
  };
}

function textile(material: MeshStandardMaterial, kit: Kit) {
  const opaque = kit === 'shorts';
  const neutralWaist = kit !== 'sport';
  material.customProgramCacheKey = () => 'study-textile-' + kit;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = metres(shader.vertexShader);
    if (neutralWaist) {
      shader.uniforms.clothBase = { value: new Color(BODY_BASE_COLOR) };
    }
    if (kit === 'contour') {
      shader.uniforms.legPanel = {
        value: material.name === 'quadriceps' || material.name === 'hamstringsGlutes' ? 1 : 0,
      };
    }
    shader.fragmentShader =
      (neutralWaist ? 'uniform vec3 clothBase;\n' : '') +
      (kit === 'contour' ? 'uniform float legPanel;\n' : '') +
      'varying vec3 vMetres;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
    float side=abs(vMetres.x);
    float waist=vMetres.y-1.034-.009*smoothstep(.025,.15,side);
    float hem=vMetres.y-${opaque ? '.786' : '.748'}+.007*smoothstep(.045,.18,side);
    float cover=smoothstep(-.002,.002,hem)*(1.-smoothstep(-.002,.002,waist));
    float seams=smoothstep(-.025,-.021,waist)+1.-smoothstep(.009,.013,hem);
    float band=1.-smoothstep(.001,.004,abs(waist+.023));
    ${
      neutralWaist
        ? `
    // Mask both colour and emissive highlights, preserving baked shadows.
    float neutral=${opaque ? 'cover' : 'cover*max(1.-legPanel,smoothstep(-.026,-.023,waist))'};
    vec3 base=clothBase${opaque ? '*vec3(.92,.94,1.)' : ''};
    #if defined(USE_COLOR_ALPHA) || defined(USE_COLOR)
      base*=vColor.rgb;
    #endif
    diffuseColor.rgb=mix(diffuseColor.rgb,base,neutral);
    totalEmissiveRadiance*=1.-neutral;`
        : ''
    }
    diffuseColor.rgb*=mix(1.,${opaque ? '.43+.038*seams-.068*band' : '.32+.052*seams-.09*band'},cover);`,
      );
  };
}

export function studyLook(variant: string | null): BodyLook | undefined {
  if (!variant || !['light', 'head', 'sport', 'contour', 'shorts'].includes(variant)) return;
  const soft = variant === 'contour' || variant === 'shorts';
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
      ...(variant === 'sport' || soft ? { dress: dress(variant) } : {}),
    },
  };
}
