import * as T from "three";

export function createScene(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  const scene = new T.Scene();
  const sky = 0xa2e5f4;
  scene.background = new T.Color(sky);
  scene.fog = new T.Fog(sky, 20, 66);
  const camera = new T.PerspectiveCamera(54, 1, 0.1, 85);
  camera.position.set(0, 5.2, 8.6);
  camera.lookAt(0, 1.1, -3);
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.fov = Math.max(
      54,
      (360 / Math.PI) * Math.atan(0.46 / camera.aspect),
    );
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    renderer.setSize(innerWidth, innerHeight);
  }
  resize();
  window.addEventListener("resize", resize);
  const light = new T.DirectionalLight(0xffedd3, 2);
  light.position.set(-5, 9, 3);
  scene.add(light, new T.HemisphereLight(0xfffeff, 0xadc2bb, 1.85));

  const box = new T.BoxGeometry();
  function block(color: number, width: number, depth: number, y: number) {
    const mesh = new T.Mesh(box, new T.MeshBasicMaterial({ color }));
    mesh.scale.set(width, 0.04, depth);
    mesh.position.set(0, y - 0.02, -24);
    scene.add(mesh);
    return mesh;
  }
  block(0x9bd871, 240, 80, -0.05);
  block(0xf1ba71, 7.6, 80, 0);
  for (const side of [-1, 1])
    block(0xffe6a3, 0.16, 80, 0.01).position.x = side * 3.65;

  // Recycle a fixed set of landmarks and markings as the runner advances.
  const transform = new T.Object3D();
  const marks = new T.InstancedMesh(
    box,
    new T.MeshBasicMaterial({ color: 0xffe6aa }),
    48,
  );
  const trees = new T.InstancedMesh(
    new T.ConeGeometry(1, 1, 7),
    new T.MeshStandardMaterial({ flatShading: true }),
    96,
  );
  const trunks = new T.InstancedMesh(
    box,
    new T.MeshStandardMaterial({ color: 0x935835 }),
    48,
  );
  scene.add(marks, trees, trunks);
  for (let i = 0; i < 48; i++) {
    const side = i % 2 ? 1 : -1;
    const z = 6 - Math.floor(i / 2) * 3;
    transform.position.set(side * 1.2, 0.008, z);
    transform.scale.set(0.065, 0.01, 1.35);
    transform.updateMatrix();
    marks.setMatrixAt(i, transform.matrix);
    const height = 2.8 + (((i % 8) * 7) % 11) * 0.34;
    transform.position.set(side * (5.7 + (((i % 8) * 13) % 9) * 0.94), 0.6, z);
    transform.scale.set(0.38, 1.4, 0.38);
    transform.updateMatrix();
    trunks.setMatrixAt(i, transform.matrix);
    for (let layer = 0; layer < 2; layer++) {
      const r = height * (0.34 - layer * 0.09);
      transform.scale.set(r, height * 0.71, r);
      transform.position.y = height * (0.45 + layer * 0.24);
      transform.updateMatrix();
      trees.setMatrixAt(i * 2 + layer, transform.matrix);
      trees.setColorAt(
        i * 2 + layer,
        new T.Color([0x25846a, 0x3eaa69, 0x167568, 0x65ba66][(i + layer) % 4]),
      );
    }
  }

  function marker(color: string) {
    const body = new T.Mesh(
      new T.CapsuleGeometry(0.42, 0.55, 6, 16),
      new T.MeshStandardMaterial({ color, roughness: 0.65 }),
    );
    const shadow = new T.Mesh(
      new T.CircleGeometry(0.55, 24),
      new T.MeshBasicMaterial({
        color: 0x733e24,
        transparent: true,
        opacity: 0.24,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    scene.add(body, shadow);
    return (x: number, z: number, y = 0, scale = 1) => {
      body.position.set(x * 2.4, y + 0.695 * scale, z);
      body.scale.y = scale;
      shadow.position.set(x * 2.4, 0.025, z);
      body.visible = shadow.visible = z > -58 && z < 7;
    };
  }
  const hurdle = new T.Mesh(
    box,
    new T.MeshStandardMaterial({ color: 0xb04e2a }),
  );
  hurdle.scale.set(2, 0.72, 0.55);
  scene.add(hurdle);
  return {
    marker,
    hurdle,
    draw(distance: number, lane: number) {
      camera.position.x = lane * Math.max(0, 1 - camera.aspect) * 1.4;
      marks.position.z = distance % 3;
      trees.position.z = trunks.position.z = distance % 12;
      renderer.render(scene, camera);
    },
  };
}
