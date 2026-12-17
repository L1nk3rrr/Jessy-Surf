import { sleeves } from "./sleeves";
import * as T from "three";
import { dress } from "./outfit";
import { items, catalog, type Outfit } from "./wardrobe";

export function studio(renderer: T.WebGLRenderer) {
  const room = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 30);
  const sun = new T.DirectionalLight(0xffefd7, 2.1);
  sun.position.set(3, 5, 4);
  const rim = new T.DirectionalLight(0xffefcf, 1.3);
  rim.position.set(-4, 3, -4);
  room.add(sun, rim, new T.HemisphereLight(0xfffaff, 0xffd5a5, 1.75));
  camera.position.set(0, 1.88, 5.4);
  camera.lookAt(0, 0.82, 0);
  const plinth = new T.Mesh(
    new T.CylinderGeometry(1.38, 1.36, 0.135, 72),
    new T.MeshStandardMaterial({ color: 0xfff2ca }),
  );
  plinth.position.y = -0.068;
  const trim = new T.Mesh(
    new T.TorusGeometry(1.36, 0.027, 10, 72).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ color: 0xfab84d }),
  );
  trim.position.y = -0.108;
  const shadow = new T.Mesh(
    new T.CircleGeometry(1, 32).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.18,
      color: 0x503b28,
    }),
  );
  shadow.scale.set(0.47, 1, 1.03);
  shadow.position.y = 0.008;
  room.add(plinth, trim);
  let sway: ReturnType<typeof sleeves> | undefined;
  let dog: T.Group | undefined, applyLook: ReturnType<typeof dress> | undefined;
  let angle = -0.49,
    look: Outfit = {};
  return {
    load(model: T.Group) {
      applyLook = dress(model);
      applyLook(look);
      dog = model.clone(true);
      sway = sleeves(dog);
      // Shared assets, independent pose for the fitting room.
      dog.add(shadow);
      room.add(dog);
    },
    wear(outfit: Outfit) {
      look = outfit;
      applyLook?.(outfit);
    },
    turn(delta: number) {
      angle += delta;
    },
    reset() {
      angle = -0.49;
    },
    draw(outfit: Outfit, aspect: number, now: number) {
      if (!dog) return;
      for (const id of items)
        dog.getObjectByName("look-" + id)!.visible =
          outfit[catalog[id].slot] === id;
      sway?.(now);
      dog.rotation.y = angle;
      const head = dog.getObjectByName("head")!;
      head.rotation.set(-0.132, 0, 0.052 * Math.sin(now * 0.0018));
      const h = Math.max(1.17, 1.49 / aspect);
      camera.left = -h * aspect;
      camera.right = h * aspect;
      camera.top = h;
      camera.bottom = -h;
      camera.updateProjectionMatrix();
      renderer.render(room, camera);
    },
  };
}
