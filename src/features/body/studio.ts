import { ShaderMaterial, Vector4, type Vector3 } from 'three';
import { BODY_REGIONS } from './muscleMeshMap';
import { BODY_MIX, BODY_STATE_COLOR } from './tokens';
import type { MuscleVisual, RegionRole } from './useMuscleHighlight';

// Forma III uses linear pigment coordinates. The original mint and amber
// are the full rise and the first fall; `heat` takes the amber to a coral
// red. Never apply the study's example data.
const GREY = new Vector4(0.635, 0.645, 0.684, 0);
const REST = new Vector4(0.44, 0.45, 0.5, 0);
const PIGMENTS = new Map([
  [BODY_STATE_COLOR.up, new Vector4(0.156, 0.79, 0.362, 1)],
  [BODY_STATE_COLOR.hold, new Vector4(0.7, 0.68, 0.98, 1)],
  [BODY_STATE_COLOR.down, new Vector4(1.24, 0.588, 0.031, 1)],
]);
const RED = new Vector4(1.3, 0.2, 0.13, 1);

export function pigment(visual: (MuscleVisual & { heat?: number }) | undefined, role: RegionRole, tinted: boolean) {
  if (role === 'rest') return REST.clone();
  const color = tinted && visual?.tint && PIGMENTS.get(visual.tint);
  if (!color) return GREY.clone();
  const falls = visual.tint === BODY_STATE_COLOR.down;
  const goal = falls ? color.clone().lerp(RED, visual.heat ?? 0) : color;
  return GREY.clone().lerp(goal, Math.max(0, Math.min(1, (visual.mix ?? 0) / (falls ? BODY_MIX.falling.mixTo : 1))));
}

const regions: readonly string[] = ['none', ...BODY_REGIONS];
const defines = Object.fromEntries(regions.map((id, index) => ['ZONE_' + id.toUpperCase(), index]));

export function studioPalette() {
  return regions.map(() => GREY.clone());
}

export function studioMaterial(name: string, tones: Vector4[]) {
  return new ShaderMaterial({
    name,
    vertexShader,
    fragmentShader,
    defines,
    vertexColors: true,
    uniforms: { tones: { value: tones }, region: { value: regions.indexOf(name) } },
  });
}

// Match the fragment's curved hem even when a triangle crosses it.
export function coveredByShorts(point: Vector3) {
  const x = Math.abs(point.x) * (536 / 1.75);
  const h = 536 - point.y * (536 / 1.75);
  return x < 68 && h >= 236.2 - 0.00335 * x * x && h <= 320 - 3 * Math.exp(-(((x - 54) / 22) ** 2));
}

// Studio lighting in view space, with baked occlusion locked to the sculpture.
export const vertexShader = `
varying vec3 norm, pos, eye;
varying float visibility;
void main() {
  pos = (modelMatrix*vec4(position,1.)).xyz * (536./1.75);
  pos.y -= 268.;
  visibility=color.r;
  norm=normalMatrix*normal;
  vec4 mv=modelViewMatrix*vec4(position,1.);
  eye=-mv.xyz;
  gl_Position=projectionMatrix*mv;
}`;

export const fragmentShader = `
varying vec3 norm,pos,eye;
varying float visibility;
uniform vec4 tones[11];
uniform int region;
float sq(float t){return t*t;}
// Integrate a broad light across the terminator without a hard break.
float light(vec3 n,vec3 l,float w) {
  float d=dot(n,normalize(l));
  return .5*(d+sqrt(d*d+w*w));
}
float line(float t,float width){return exp(-sq(t/width));}
float mask(float d) {
  float feather=max(fwidth(d)*.55,.25);
  return smoothstep(-feather,feather,d);
}
void main(){
  vec3 n=normalize(norm),v=normalize(eye);
  float x=abs(pos.x),h=268.-pos.y;
  vec3 key=normalize(vec3(-.51,.975,.625));
  float k=light(n,key,.32);
  float fill=light(n,vec3(.81,.23,.54),.4);
  float bounce=light(n,vec3(.12,-1.,.12),.1);
  float fresnel=1.-clamp(dot(n,v),0.,1.);
  float side=light(n,vec3(.68,.62,-.59),.15);
  float left=light(n,vec3(-.75,.35,-.53),.12);
  float sky=light(n,vec3(.12,.93,-.49),.06);
  float ao=visibility;
  float waist=h-236.2+.00335*x*x;
  float cuff=320.-3.*line(x-54.,22.)-h;
  float cloth=mask(waist)*mask(cuff)*mask(68.-x);
  float sideSeam=line(pos.z-13.+.044*(h-275.),.51)*smoothstep(42.,50.,x)*step(8.,waist)*step(3.8,cuff);
  float seams=.57*sideSeam+line(waist-8.,.64)+line(cuff-3.8,.55);
  float edge=line(waist-7.3,.55)+line(cuff-3.25,.52)+line(waist,1.)+line(cuff,.8);
  vec3 textile=vec3(.258,.259,.31)*(1.-.39*seams+.34*edge+.036*step(waist,8.));
  // Evaluate the boundaries on the surface instead of tracing triangle edges.
  float z=pos.z;
  float clavicle=103.1-.17*x-.0011*sq(x-26.)+1.2*line(x,5.);
  float fold=158.8-.0105*sq(x-21.)-1.82*line(x,6.)-3.15*line(x-51.,10.);
  float underarm=54.8-3.9*line(h-112.,14.)+3.45*smoothstep(119.,141.,h);
  float corner=max(0.,22.-z);
  float pec=mask(h-clavicle)*mask(fold-h-.058*corner*corner)*mask(underarm-x)*mask(z-1.2);
  float capBottom=143.6+.48*(x-67.)-.005*sq(x-69.)-4.85*line(z+9.,7.);
  float deltoid=mask(capBottom-h)*mask(h-92.)*mask(x-underarm)*mask(x-51.+.21*(h-96.));
  float armAxis=71.+.26*(h-150.);
  float frontArm=mask(z+14.-.049*(h-150.)-.04*(x-armAxis)-2.2*line(h-189.,14.));
  float arm=mask(x-armAxis+18.3)*mask(h-124.)*mask(x-55.8)*mask(192.4-h-2.85*sin(.155*(x-armAxis)));
  float biceps=arm*frontArm*(1.-deltoid)*(1.-pec);
  // One continuous surface. The fine boundaries are independent of the
  // mobile tessellation. Only the palette comes from the workout history.
  vec4 shade=tones[region];
  if (region==ZONE_CHEST || region==ZONE_BACK || region==ZONE_CORE || region==ZONE_SHOULDERS ||
      region==ZONE_BICEPS || region==ZONE_TRICEPS || region==ZONE_FOREARMS) {
    float forearm=mask(x-armAxis+18.3)*mask(h-192.4+2.85*sin(.155*(x-armAxis)))*mask(263.-h);
    if (region==ZONE_CHEST || region==ZONE_SHOULDERS || region==ZONE_BICEPS || region==ZONE_TRICEPS || region==ZONE_FOREARMS)
      shade=tones[ZONE_NONE];
    // The clavicle and neck stay neutral above the colour field.
    if (region==ZONE_BACK) shade=mix(tones[ZONE_NONE],shade,mask(-z-7.)*mask(h-93.));
    if (region==ZONE_CORE) shade=mix(tones[ZONE_NONE],shade,mask(z-6.)*mask(h-159.)*mask(42.-x));
    shade=mix(shade,tones[ZONE_FOREARMS],forearm);
    shade=mix(shade,tones[ZONE_TRICEPS],arm*(1.-frontArm)*(1.-deltoid)*(1.-pec));
    shade=mix(shade,tones[ZONE_BICEPS],biceps);
    shade=mix(shade,tones[ZONE_CHEST],pec);
    shade=mix(shade,tones[ZONE_SHOULDERS],deltoid);
  } else if (region==ZONE_QUADRICEPS || region==ZONE_HAMSTRINGSGLUTES) {
    shade=mix(tones[ZONE_HAMSTRINGSGLUTES],tones[ZONE_QUADRICEPS],mask(z+1.+.22*(x-34.)));
  }
  vec3 tint=shade.rgb;
  vec3 albedo=mix(tint,textile,cloth);
  // Studio key, fill, ceiling and low bounce. Warm pigment in the
  // direct light and cooler bounce on the neutral porcelain.
  vec3 lighting=vec3(.08,.08,.09)+vec3(.758,.75,.764)*k+vec3(.197,.197,.205)*fill;
  lighting+=vec3(.038,.038,.045)*bounce+vec3(.19,.20,.245)*sky;
  vec3 outLight=albedo*lighting*pow(ao,1.3);
  // Occlusion in the lower pectoral fold. The shadow is on the rib
  // cage and remains visible when the colour overlay is switched off.
  float tuck=line(h-fold-1.1,2.95)*smoothstep(16.,28.,z)*smoothstep(1.,10.,x);
  outLight*=1.-.33*tuck;
  float softbox=pow(max(0.,dot(n,normalize(vec3(-.29,.08,.96)))),6.);
  outLight+=ao*softbox*(1.-.72*cloth)*(1.-.79*shade.a)*vec3(.074,.074,.083);
  // Two soft strip lights define the edges of the larger muscle masses.
  float strip=pow(max(0.,dot(n,normalize(vec3(-.92,.24,.42)))),8.);
  float right=pow(max(0.,dot(n,normalize(vec3(.78,.50,.42)))),10.);
  float sheen=pow(max(0.,dot(n,normalize(v+key))),11.);
  float clear=(1.-.62*cloth)*(1.-.4*shade.a);
  outLight+=clear*ao*vec3(.128,.128,.145)*(strip+.75*right+.75*sheen);
  outLight+=pow(fresnel,2.25)*ao*(1.-.65*cloth)*vec3(.8,.85,.94)*(side+.82*left+.41*sky);
  // Shoulder rolloff retains the coloured highlights when the key and
  // rim lights overlap.
  vec3 over=max(vec3(0.),outLight-.735);
  outLight+=over/(1.+3.3*over)-over;
  // Fine, stationary dither breaks up long gradients in the matte finish.
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  outLight*=1.+grain*(.14+.15*cloth);
  gl_FragColor=vec4(outLight,1.);
  #include <colorspace_fragment>
}`;
