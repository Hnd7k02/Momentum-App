// Render a transparent bust directly from the shipped mesh for WidgetKit.
// The portrait is decorative and never encodes personal training data.
import { Mesh, PerspectiveCamera, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { studioMaterial, studioPalette } from '../../src/features/body/studio';

export async function render(data: string) {
  const bin = Uint8Array.from(atob(data), ch => ch.charCodeAt(0));
  const { scene } = await new GLTFLoader().parseAsync(bin.buffer, '');
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(720, 960);
  const camera = new PerspectiveCamera(12.9, .75, .01, 10);
  camera.position.set(2.27, 1.40, 1.78);
  camera.lookAt(0, 1.455, 0);
  const palette = studioPalette();
  scene.traverse(mesh => {
    if (!(mesh instanceof Mesh)) return;
    const material = studioMaterial(mesh.material.name, palette);
    material.fragmentShader = material.fragmentShader.replace('gl_FragColor=vec4(outLight,1.);', `
      float violet=pow(1.-abs(dot(v,n)),2.);
      vec3 mint=vec3(.035,.36,.135)*light(n,vec3(.42,.89,.34),.08)*smoothstep(80.,121.,h)*ao;
      outLight=outLight*vec3(.38,.36,.51)+mint+vec3(.31,.075,.7)*violet;
      outLight+=vec3(.26,.26,.32)*strip*ao+vec3(.42,.14,.62)*side*ao;
      outLight*=.61+.39*smoothstep(-.3,.62,n.y);
      gl_FragColor=vec4(outLight,1.);
    `);
    mesh.material = material;
  });
  renderer.render(scene, camera);
  const png = renderer.domElement.toDataURL('image/png');
  renderer.dispose();
  return png;
}
