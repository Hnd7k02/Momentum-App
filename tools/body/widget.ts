// Render a transparent bust directly from the shipped mesh for WidgetKit.
// The portrait is decorative and never encodes personal training data.
import { Mesh, PerspectiveCamera, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { studioMaterial, studioPalette } from '../../src/features/body/studio';

export async function render(data: string) {
  const bin = Uint8Array.from(atob(data), ch => ch.charCodeAt(0));
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bin.buffer, '');
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(720, 960);
  const camera = new PerspectiveCamera(12.9, .75, .01, 10);
  camera.position.set(2.27, 1.40, 1.78);
  camera.lookAt(0, 1.455, 0);
  const palette = studioPalette();
  scene.traverse(mesh => {
    if (!(mesh instanceof Mesh)) return;
    const material = studioMaterial(mesh.material.name, palette);
    const plain = 'gl_FragColor=vec4(c,1.);';
    if (!material.fragmentShader.includes(plain)) throw new Error('the studio\'s shader ends another way: the widget\'s light has to follow it');
    material.fragmentShader = material.fragmentShader.replace(plain, `
      float violet=pow(1.-abs(dot(v,n)),2.);
      vec3 mint=vec3(.035,.36,.135)*lamp(n,vec3(.42,.89,.34),.08)*ao*(1.-smoothstep(.48,.62,gl_FragCoord.y/960.));
      c=c*vec3(.38,.36,.51)+mint+vec3(.31,.075,.7)*violet;
      c+=vec3(.42,.14,.62)*rim*strips*ao;
      c*=.61+.39*smoothstep(-.3,.62,n.y);
      ${plain}
    `);
    mesh.material = material;
  });
  renderer.render(scene, camera);
  const png = renderer.domElement.toDataURL('image/png');
  renderer.dispose();
  return png;
}
