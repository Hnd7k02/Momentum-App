import { ShaderMaterial, Vector4 } from 'three';
import { BODY_REGIONS } from './muscleMeshMap';
import { BODY_MIX, BODY_STATE_COLOR } from './tokens';
import type { MuscleVisual, RegionRole } from './useMuscleHighlight';

// Pigments in linear light. What is neutral is the figure itself: a muscle
// that holds has the porcelain of head and hands, as in the owner's picture,
// and only what changed has a colour. A muscle nobody trains yet is a shade
// duller; beside a chosen group everything steps back. `w` is how much of a
// surface is pigment: a painted surface shines a little less.
const PORCELAIN = new Vector4(0.655, 0.655, 0.7, 0);
const DULL = new Vector4(0.5, 0.5, 0.545, 0);
const REST = new Vector4(0.4, 0.405, 0.46, 0);
const GREEN = new Vector4(0.175, 0.8, 0.41, 1);
const AMBER = new Vector4(1.02, 0.47, 0.055, 1);
const RED = new Vector4(1, 0.17, 0.12, 1);

export function pigment(visual: MuscleVisual | undefined, role: RegionRole, tinted: boolean) {
  if (role === 'rest') return REST.clone();
  if (!tinted || !visual) return PORCELAIN.clone();
  if (!visual.tint) return (role === 'chosen' ? PORCELAIN : DULL).clone();
  const share = Math.max(0, Math.min(1, visual.mix ?? 0));
  if (visual.tint === BODY_STATE_COLOR.up) return PORCELAIN.clone().lerp(GREEN, share);
  if (visual.tint !== BODY_STATE_COLOR.down) return PORCELAIN.clone();
  // From amber to red, by how far a fall or a neglect has gone.
  const full = Math.min(1, share / BODY_MIX.falling.mixTo);
  return PORCELAIN.clone().lerp(AMBER.clone().lerp(RED, visual.heat ?? 0), full);
}

const regions: readonly string[] = ['none', ...BODY_REGIONS];

export function studioPalette() {
  return regions.map(() => PORCELAIN.clone());
}

/** One region's surface: its own live colour, and everything else baked into the model. */
export function studioMaterial(name: string, tones: Vector4[]) {
  return new ShaderMaterial({
    name,
    vertexShader,
    fragmentShader,
    vertexColors: true,
    extensions: { derivatives: true },
    uniforms: { tone: { value: tones[regions.indexOf(name)] } },
  });
}

// The studio stands still around the camera: the body turns in its light.
//
// COLOR_0 of the model says what was measured on the dense surface:
//   r  how open a place is to the light around it
//   g  on skin, whether it is a hollow or a ridge; on cloth, how far it is
//      from the side seam
//   b  where the cloth of the shorts lies
//   a  on cloth, how far it is from the edge at the waist or at the hem
// A distance runs evenly over a triangle, so a seam drawn from it is a clean
// line at every size — finer than any triangle could hold it.
export const vertexShader = `
varying vec3 norm, eye;
varying vec4 baked;
varying float across;
void main() {
  baked=color;
  norm=normalMatrix*normal;
  vec4 world=modelMatrix*vec4(position,1.);
  across=world.x*${(536 / 1.75).toFixed(4)};
  vec4 mv=viewMatrix*world;
  eye=-mv.xyz;
  gl_Position=projectionMatrix*mv;
}`;

export const fragmentShader = `
varying vec3 norm,eye;
varying vec4 baked;
varying float across;
uniform vec4 tone;
// A broad light wraps around the form: no hard line where it ends.
float lamp(vec3 n,vec3 l,float w){
  float d=dot(n,normalize(l));
  return .5*(d+sqrt(d*d+w*w));
}
// A line of a width that never falls below a pixel, and pales instead.
float line(float d,float w){
  float wide=max(w,fwidth(d)*.75);
  d/=wide;
  return w/wide*exp(-d*d);
}
void main(){
  vec3 n=normalize(norm),v=normalize(eye);
  float ao=baked.r,cloth=step(.5,baked.b),hollow=(baked.g*2.-1.)*(1.-cloth);
  const vec3 KEY=vec3(-.46,.80,.72);
  float key=lamp(n,KEY,.22);
  float fill=lamp(n,vec3(.80,.18,.62),.45);
  float sky=lamp(n,vec3(0.,1.,-.25),.30);
  float ground=lamp(n,vec3(.1,-1.,.35),.2);
  vec3 light=vec3(.075,.075,.088)+key*vec3(.80,.79,.785)+fill*vec3(.235,.235,.25)+sky*vec3(.115,.12,.145)+ground*vec3(.055,.055,.065);
  vec3 albedo=mix(tone.rgb,vec3(.235,.235,.272),cloth);
  vec3 c=albedo*light*pow(ao,1.25)*(1.+.55*hollow);
  if(cloth>.5){
    // The band at the waist, the stitching above the hem, the seams at the
    // side and down the middle: each a furrow, and the light on its lower lip.
    float waist=28.*(1.-baked.a),hem=28.*baked.a,side=(baked.g*2.-1.)*8.;
    float open_=smoothstep(8.6,10.,waist)*smoothstep(3.6,4.4,hem);
    float furrow=.50*line(waist-8.8,.42)+.34*line(hem-4.2,.36)+open_*(.34*line(side,.34)+.20*line(across,.34));
    float lip=.17*line(waist-9.75,.5)+.10*line(hem-3.45,.4)+open_*.09*line(abs(side)-.8,.4);
    c*=1.-furrow+lip;
  }
  // Satin: one wide sheen from the key, a small one inside it.
  float sheen=max(0.,dot(n,normalize(v+normalize(KEY))));
  float dull=(1.-.75*cloth)*(1.-.45*tone.a);
  c+=ao*dull*(.10*pow(sheen,14.)+.05*pow(sheen,60.))*vec3(1.,1.,1.02);
  // Two strips behind the figure draw its edge.
  float rim=pow(1.-clamp(dot(n,v),0.,1.),2.6);
  float strips=lamp(n,vec3(.80,.42,-.52),.10)+.85*lamp(n,vec3(-.82,.30,-.50),.10)+.35*lamp(n,vec3(0.,1.,-.3),.1);
  c+=ao*(1.-.6*cloth)*rim*strips*.62*vec3(.86,.89,1.);
  // The brightest places roll off and keep their colour.
  vec3 over=max(vec3(0.),c-.70);
  c+=over/(1.+2.4*over)-over;
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  // Less than one step of the display: long gradients stay free of bands.
  float dither=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  gl_FragColor.rgb+=dither/255.;
}`;
