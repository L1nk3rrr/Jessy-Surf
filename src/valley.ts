import * as T from "three";
import { seeded } from "./course";
import { valleyWeather } from "./weather";

function surface(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return canvas.getContext("2d")!;
}
function texture(ctx: CanvasRenderingContext2D) {
  const t = new T.CanvasTexture(ctx.canvas);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}

// Distant ridges use a common profile at all camera aspect ratios.
function skyline() {
  const c = surface(2048, 768),
    rand = seeded(88);
  const sky = c.createLinearGradient(0, 0, 0, 580);
  sky.addColorStop(0, "#478ec3");
  sky.addColorStop(0.64, "#9bc8dd");
  sky.addColorStop(1, "#fff0c8");
  c.fillStyle = sky;
  c.fillRect(0, 0, 2048, 768);
  const sun = c.createRadialGradient(1220, 390, 5, 1220, 390, 410);
  sun.addColorStop(0, "#fff7d9");
  sun.addColorStop(0.17, "#ffeab296");
  sun.addColorStop(1, "#fff9e100");
  c.fillStyle = sun;
  c.fillRect(0, 0, 2048, 768);
  for (let i = 0; i < 34; i++) {
    const x = rand() * 2048,
      y = rand() * 470;
    for (let k = 0; k < 32; k++) {
      c.fillStyle = "rgba(255,250,242,0.11)";
      c.beginPath();
      c.ellipse(
        x + rand() * 172,
        y - rand() * 12,
        rand() * 63,
        rand() * 13,
        0,
        0,
        7,
      );
      c.fill();
    }
  }
  for (let layer = 0; layer < 4; layer++) {
    let detail = 0;
    for (let x = 0; x < 2048; x++) {
      detail = detail * 0.93 + (rand() - 0.5) * 5;
      const a = x + layer * 534;
      const y =
        368 +
        layer * 58 +
        detail * 0.56 +
        Math.sin(a * 0.019) * 14 +
        Math.cos(a * 0.075) * 3 +
        Math.cos(a * 0.008) * 46 +
        Math.sin(a * 0.04) * 6;
      const gradient = c.createLinearGradient(
        0,
        330 + layer * 50,
        0,
        563 + layer * 35,
      );
      gradient.addColorStop(
        0,
        ["#899fae", "#738fa0", "#557c81", "#527874"][layer],
      );
      gradient.addColorStop(1, "#d7e2d4");
      c.fillStyle = gradient;
      c.fillRect(x, y, 1, 740 - y);
      if (layer < 2 && y < 385) {
        c.fillStyle = "#fff6e2bf";
        c.fillRect(
          x,
          y,
          1,
          (385 - y) * (0.18 + 0.064 * Math.sin(x * 0.13) + rand() * 0.08),
        );
      }
      if (layer > 1) {
        c.fillStyle = "#42666855";
        c.fillRect(x, y - rand() * 11, 1, 17);
      }
    }
  }
  return texture(c);
}

function pathMap() {
  const c = surface(1024, 1024),
    r = seeded(350);
  // World-space grain, rough edges and three compressed running tracks.
  const pixels = c.createImageData(1024, 1024);
  for (let y = 0; y < 1024; y++) {
    const edge =
      3.76 +
      0.06 * Math.sin(y * 0.049087) +
      0.09 * Math.sin((y * Math.PI) / 128);
    for (let x = 0; x < 1024; x++) {
      const ix = (y * 1024 + x) * 4,
        d = Math.abs(x - 512) / 64;
      const rough =
        6 * Math.sin(x * 0.062 + y * 0.03) +
        4 * Math.cos(x * 0.17 - y * 0.06) +
        6 * Math.sin(x * 0.012 + y * 0.046);
      const f = Math.max(
        0,
        Math.min(1, (d - edge + (r() - 0.5) * 0.24 + rough * 0.008) * 3 + 0.5),
      );
      const worn = Math.cos((d * Math.PI) / 1.2) * 9;
      const noise = (r() - 0.5) * 35 + rough;
      const base = 183 + noise + worn - 18 * Math.max(0, d - 3);
      pixels.data[ix] = base * (1 - f) + (115 + noise) * f;
      pixels.data[ix + 1] = (base - 37) * (1 - f) + (137 + noise) * f;
      pixels.data[ix + 2] = (base - 78) * (1 - f) + (59 + noise * 0.65) * f;
      pixels.data[ix + 3] = 255;
    }
  }
  c.putImageData(pixels, 0, 0);
  const colors = ["#5b40264d", "#f7e6be66", "#77553944", "#ffe8ae44"];
  for (let i = 0; i < 37000; i++) {
    const x = r() * 1024,
      y = r() * 1024,
      w = r() ** 5 * 4 + 0.4;
    c.fillStyle = colors[i % 4];
    c.fillRect(x, y, w, w * 0.6);
  }
  for (let i = 0; i < 1200; i++) {
    const x = 512 + (r() > 0.5 ? 1 : -1) * (205 + r() * 90),
      y = r() * 1024,
      w = r() ** 2 * 6;
    c.fillStyle = colors[i % 4];
    c.beginPath();
    c.ellipse(x, y, w, w * 0.69, r(), 0, 7);
    c.fill();
  }
  const t = texture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(9, 5);
  t.anisotropy = 4;
  return t;
}

// A layered spray of needles is cheaper to draw on crossed cards than as
// thousands of individual meshes. Alpha testing also shapes the cast shadows.
function fir() {
  const c = surface(384, 768),
    r = seeded(712);
  c.fillStyle = "#533e29";
  c.fillRect(187, 58, 10, 710);
  for (let i = 0; i < 100; i++) {
    const v = 1 - i / 102,
      y = 18 + v * 618,
      side = i % 2 ? 1 : -1;
    const length = (18 + 156 * Math.pow(v, 0.74)) * (0.46 + r() * 0.58);
    const shade = 16 + r() * 16 + (1 - v) * 9;
    for (let j = 0; j < 52; j++) {
      const t = j / 52,
        x = 192 + side * t * length,
        h = y + (v * 65 + 12) * t - 22 * t * t * t;
      const w = (0.3 + v) * 18 * (1 - t * 0.58);
      c.fillStyle =
        "hsl(" + (139 - 27 * t) + " 32% " + (shade + 7 * t + r() * 4) + "%)";
      c.beginPath();
      c.moveTo(x - side * 9, h - w * 0.6);
      c.lineTo(x + side * (4 + r() * 17), h - w * r() * 2.2);
      c.lineTo(x, h + w * r());
      c.fill();
    }
  }
  return texture(c);
}
export function valley(scene: T.Scene, renderer: T.WebGLRenderer) {
  const sky = skyline();
  scene.background = sky;
  const fog = new T.FogExp2(0xd7e2d4, 0.025);
  scene.fog = fog;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const sun = new T.DirectionalLight(0xffe2b3, 2.4);
  sun.position.set(-11, 14, -5);
  sun.target.position.set(0, 0, -1);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -14,
    right: 14,
    top: 15,
    bottom: -15,
    near: 0.2,
    far: 44,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.035;
  sun.shadow.radius = 2;
  const fill = new T.DirectionalLight(0xfff3e7, 0.83);
  fill.position.set(3, 5, 6);
  const ambient = new T.HemisphereLight(0xcfe8ff, 0xe5bc91, 1.56);
  scene.add(sun, sun.target, fill, ambient);
  const drawWeather = valleyWeather(scene, fog, sun, ambient, fill);
  const map = pathMap();
  const ground = new T.Mesh(
    new T.PlaneGeometry(144, 80),
    new T.MeshStandardMaterial({ map, roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = -30;
  ground.receiveShadow = true;
  scene.add(ground);
  const pine = new T.MeshLambertMaterial({ map: fir(), alphaTest: 0.5 });
  const tree = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const blades = new T.ConeGeometry(0.035, 1, 3).translate(0, 0.5, 0);
  const stone = new T.IcosahedronGeometry(1, 0);
  const transform = new T.Object3D();
  const strip = new T.Group();
  const period = 24;
  const random = seeded(313);
  function batch(
    geometry: T.BufferGeometry,
    material: T.Material,
    count: number,
    plant: (i: number) => number,
  ) {
    const instances = new T.InstancedMesh(geometry, material, count * 4);
    for (let i = 0; i < count; i++) {
      transform.rotation.set(0, 0, 0);
      const color = new T.Color(plant(i));
      for (let n = 0; n < 4; n++) {
        transform.updateMatrix();
        instances.setMatrixAt(i + n * count, transform.matrix);
        instances.setColorAt(i + n * count, color);
        transform.position.z -= period;
      }
    }
    instances.castShadow = geometry === tree || geometry === stone;
    instances.receiveShadow = geometry !== tree;
    strip.add(instances);
  }
  const side = (i: number) => (i % 2 ? 1 : -1);
  const forest = Array.from({ length: 48 }, (_, i) => ({
    x: side(i) * (7.25 + random() ** 1.5 * 16),
    z: 10 - random() * period,
    h: 4.5 + random() * 6.2,
  }));
  batch(tree, pine, forest.length * 2, (i) => {
    const { x, z, h } = forest[i >> 1];
    transform.position.set(x, -0.1, z);
    transform.scale.set(h * 0.49, h, 1);
    transform.rotation.y = i % 2 ? 1.19 : -0.25;
    return i % 4 === 0 ? 0xb5c6bb : 0xf9eed4;
  });
  const rough = new T.MeshLambertMaterial({ flatShading: true });
  batch(blades, rough, 3000, (i) => {
    const x = 3.67 + random() ** 1.8 * 5;
    transform.position.set(side(i) * x, 0, 10 - random() * period);
    transform.rotation.z = (random() - 0.5) * 1.3;
    transform.scale.set(1, 0.08 + random() * 0.35 * Math.min(1, x - 3.5), 1);
    return [0x597328, 0xb7bd50, 0x728337, 0x818e34][i % 4];
  });
  batch(stone, rough, 190, (i) => {
    const size = 0.04 + random() ** 3 * 0.49;
    transform.position.set(
      side(i) * (3.76 + size * 2 + random() * 4),
      0,
      10 - random() * period,
    );
    transform.scale.set(size * 1.5, size * 0.84, size);
    transform.rotation.y = random() * 6;
    return [0x887560, 0x988c74, 0x767466, 0xbfb099][i % 4];
  });
  batch(stone, rough, 190, (i) => {
    transform.position.set(
      side(i) * (4.04 + random() * 2),
      0.12 + random() * 0.06,
      10 - random() * period,
    );
    transform.scale.setScalar(0.032 + random() * 0.035);
    return [0xffda49, 0xfffcdf, 0xe5ad64][i % 3];
  });
  scene.add(strip);
  return {
    resize(aspect: number, fov: number) {
      const height = Math.tan((fov * Math.PI) / 360);
      sky.repeat.set(Math.min(1, aspect * height * 0.56), height * 0.82);
      sky.offset.set((1 - sky.repeat.x) / 2, 0.28 - sky.repeat.y / 2);
    },
    draw(distance: number, score = 0, elapsed = 0) {
      drawWeather(distance, score, elapsed);
      map.offset.y = (distance % 16) / 16;
      strip.position.z = distance % period;
    },
  };
}

export function fibre(fur: boolean) {
  const c = surface(512, 512),
    r = seeded(912);
  c.fillStyle = "#edeae6";
  c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 68000; i++) {
    const x = r() * 512,
      y = r() * 512;
    c.strokeStyle = r() > 0.45 ? "rgba(255,255,255,.62)" : "rgba(88,64,42,.23)";
    c.lineWidth = 0.4 + r() * 0.9;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(
      x + (fur ? Math.sin(x * 0.038) * 3 + r() * 2 - 1 : i % 2 ? 3 : 0),
      y + (fur ? 5 + 9 * r() : i % 2 ? 0 : 3),
    );
    c.stroke();
  }
  const t = texture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}

export function timber(end = false) {
  const c = surface(256, 256),
    r = seeded(407);
  c.fillStyle = end ? "#dea46b" : "#874b2d";
  c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    c.strokeStyle = r() > 0.4 ? "#45271b61" : "#ffdc9c40";
    c.lineWidth = r() * 2 + 0.4;
    c.beginPath();
    if (end) {
      const radius = r() * 170,
        angle = r() * 6.28;
      c.ellipse(122, 130, radius, radius * 0.98, 0.2, angle, angle + 0.6);
    } else {
      const x = r() * 256,
        y = r() * 256;
      c.moveTo(x, y);
      c.lineTo(x + r() * 3 - 1.5, y + r() * 48 - 6);
    }
    c.stroke();
  }
  return texture(c);
}
