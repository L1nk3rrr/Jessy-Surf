import * as T from "three";
import { laneWidth } from "./course";
import { type Run, step } from "./game";
import { bathPose, washWaterEntry } from "./wash";

// Every pond shares the shader. Positions in the impact wave are in metres.
export function water(scene: T.Scene) {
  const clock = { value: 0 };
  const hit = { value: new T.Vector3() };
  const surface = new T.ShaderMaterial({
    uniforms: { clock, hit },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 p, world;
      void main(){
        p = position.xy;
        vec4 w = modelMatrix * vec4(position,1.);
        world = w.xz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      varying vec2 p, world;
      uniform float clock;
      uniform vec3 hit;
      float hash(vec2 v){
        vec3 a=fract(v.xyx*.1031);
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float noise(vec2 v){
        vec2 i=floor(v), f=fract(v);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 q=p/vec2(1.09,1.94);
        float edge=1.-length(q)+.13*(noise(p*3.)-.5)+.055*(noise(p*13.)-.5);
        if(edge<-.1) discard;
        vec2 uv=p*vec2(3.,16.);
        float wave=noise(uv+vec2(clock*.43,clock*1.6))*.67+
                   noise(uv*2.7-vec2(clock,clock*2.))*.33;
        float shore=smoothstep(.0,.32,edge+.07*(wave-.5));
        float sky=smoothstep(.24,.83,wave-.2*q.y+.14*noise(p*2.));
        vec3 deep=mix(vec3(.016,.143,.21),vec3(.16,.56,.74),sky);
        vec3 water=mix(vec3(.18,.48,.41),deep,shore);
        float ripple=length(world-hit.xy)+.04*wave-hit.z*2.9;
        float foam=(1.-smoothstep(.0,.23,abs(ripple)))*(.55+.45*cos(51.*ripple));
        water+=vec3(.69,.85,.96)*(foam+smoothstep(.71,.86,wave));
        water+=vec3(.31,.39,.39)*(1.-smoothstep(.0,.034,abs(edge-.039-.07*(wave-.5))))*wave;
        vec3 bank=vec3(.12,.068,.035)*(.62+noise(24.*p));
        gl_FragColor=vec4(mix(bank,water,smoothstep(-.012,.025,edge)),
          smoothstep(-.1,.014,edge)*.95);
        #include <colorspace_fragment>
      }`,
  });
  const pond = new T.Mesh(new T.PlaneGeometry(2.6, 4.6), surface);
  pond.rotation.x = -Math.PI / 2;
  pond.position.y = 0.019;
  const lake = pond.clone();
  lake.scale.set(3.35, 2.18, 1);
  lake.position.set(0, 0.027, -5.3);
  scene.add(lake);
  const spray = new T.InstancedMesh(
    new T.SphereGeometry(1, 7, 5),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.91,
      depthWrite: false,
    }),
    64,
  );
  spray.frustumCulled = false;
  scene.add(spray);
  const drop = new T.Object3D();
  for (let i = 0; i < 64; i++)
    spray.setColorAt(i, new T.Color([0xeaffff, 0x68cdf7, 0xa2edff][i % 3]));
  return {
    pond,
    update(r: Run, washAge: number) {
      const washing = r.phase === "caught";
      lake.visible = washing;
      const bath = washing ? bathPose(washAge, r.x * laneWidth) : undefined;
      clock.value = r.elapsed + washAge;
      const age = washing ? (washAge - washWaterEntry) % 0.64 : (r.waterTime - r.slow) * step;
      const z = bath?.dogZ ?? (r.distance - r.waterAt);
      const heelsInWater = washing && washAge >= washWaterEntry && washAge < 2.94;
      hit.value.set(bath?.dogX ?? (r.waterX * laneWidth), z, heelsInWater || r.slow ? age : -1);
      spray.visible = heelsInWater || !washing && r.slow > 0 && age < 0.72;
      if (!spray.visible) return;
      for (let i = 0; i < 64; i++) {
        const side = i % 2 ? 1 : -1;
        const t = age - (i % 8) * 0.026;
        const speed = 1.5 + ((i * 17) % 23) * 0.088;
        const height = t * (speed - 6.9 * t);
        const radius = height > 0 ? 0.019 + ((i * 7) % 11) * 0.0035 : 0;
        drop.position.set(
          hit.value.x + side * (0.21 + t * (1 + (i % 7) * 0.53)),
          0.057 + height,
          z - 0.42 + t * ((i % 5) - 2) - (i % 8) * 0.11,
        );
        drop.scale.set(
          radius,
          radius * (1.2 + Math.abs(speed - 13.8 * t) * 0.38),
          radius,
        );
        drop.rotation.z = -side * Math.atan2(2, speed - 13.8 * t);
        drop.updateMatrix();
        spray.setMatrixAt(i, drop.matrix);
      }
      spray.instanceMatrix.needsUpdate = true;
    },
  };
}
