import * as T from "three";
import { mat } from "../assets/materials";
import { dark, type Mix } from "./state";
export function climate(
  scene: T.Scene,
  sun: T.DirectionalLight,
  hemi: T.HemisphereLight,
  lamps: T.PointLight[],
  renderer: T.WebGLRenderer,
) {
  let seed = 731;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sky = new T.Mesh(
    new T.SphereGeometry(340, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        zenith: { value: new T.Color() },
        horizon: { value: new T.Color() },
        solar: { value: new T.Vector3() },
        radiance: { value: 0 },
        stars: { value: 0 },
      },
      vertexShader:
        "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 v; uniform vec3 horizon,zenith,solar;uniform float radiance,stars;
 void main(){
 vec3 d=normalize(v);float h=smoothstep(-.08,.66,d.y);
 float dist=max(0.,dot(d,solar));vec3 c=mix(horizon,zenith,h);
 c+=vec3(1.,.68,.32)*radiance*(pow(dist,28.)*.45+pow(dist,320.)+smoothstep(.9996,.9998,dist)*4.);
 if(stars>0.){vec3 q=floor(d*380.);
 c+=stars*h*step(.998,fract(sin(dot(q,vec3(31.,17.,83.)))*5793.))*vec3(.8,.85,1.);}
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  );
  // Shade the sky only where opaque geometry left the depth buffer clear.
  sky.renderOrder = 1000;
  scene.add(sky);
  const pts = [];
  for (let i = 0; i < 5800; i++) {
    const x = rand() * 61 - 12,
      z = rand() * 48 - 12,
      y = rand() * 23;
    pts.push(x, y, z, x + 0.045, y + 0.34, z + 0.024);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  const rain = new T.LineSegments(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time: { value: 0 }, amount: { value: 0 } },
      vertexShader: `uniform float time;void main(){vec3 p=position;float top=step(.5,mod(float(gl_VertexID),2.));p.y=mod(p.y-.34*top-time*9.,23.)+.34*top; if(p.x>-.1&&p.x<37.1&&p.z>-.1&&p.z<23.1)p.y=(p.x>25.&&p.z>15. ? 10.5 : 7.)+p.y*.7;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader:
        "uniform float amount;void main(){gl_FragColor=vec4(.72,.84,.96,.44*amount);}",
    }),
  );
  rain.frustumCulled = false;
  scene.add(rain);
  const sheet = document.createElement("canvas");
  sheet.width = sheet.height = 512;
  const g = sheet.getContext("2d")!;
  g.fillStyle = "#777";
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1650; i++) {
    const x = rand() * 512,
      y = rand() * 512,
      r = 0.5 + rand() * 2.6;
    g.fillStyle = "#dedede";
    g.beginPath();
    g.ellipse(x, y, r, r * 1.45, 0, 0, 7);
    g.fill();
    g.fillStyle = "#333";
    g.fillRect(x - r * 0.45, y, r, 0.85);
  }
  const wet = new T.CanvasTexture(sheet);
  wet.wrapS = wet.wrapT = T.RepeatWrapping;
  mat.glass.bumpMap = wet;
  let last = "";
  return (m: Mix, cam: T.Camera, weather: boolean, now: number) => {
    sky.position.copy(cam.position);
    sky.visible = weather && !document.body.classList.contains("optics");
    rain.visible = weather && m.rain > 0;
    const sec = now / 1000;
    rain.material.uniforms.time.value = sec % 2300;
    rain.material.uniforms.amount.value = m.rain;
    wet.offset.y = sec * 0.024;
    mat.glass.bumpScale = m.rain * 0.065;
    if (mat.water.map)
      mat.water.map.offset.set(sec * 0.016, Math.sin(sec * 0.4) * 0.023);
    const stamp = [m.hour, m.light, m.rain].join();
    const night = dark(m.hour),
      phase = ((m.hour - 6) * Math.PI) / 12,
      day = night ? 0 : Math.max(0.06, Math.sin(phase));
    const dusk = night ? 0 : Math.pow(1 - day, 2),
      cloud = m.rain;
    if (stamp !== last) {
      last = stamp;
      const u = sky.material.uniforms;
      u.horizon.value
        .set(night ? 0x263958 : 0xffedcf)
        .lerp(new T.Color(0xff9048), dusk)
        .lerp(new T.Color(night ? 0x1c324a : 0x99a7ad), cloud);
      u.zenith.value
        .set(night ? 0x040922 : 0x528dd4)
        .lerp(new T.Color(0x765182), dusk)
        .lerp(new T.Color(night ? 0x060c1b : 0x506377), cloud);
      sun.position.set(
        18.5 + 40 * Math.cos(phase),
        night ? 24 : day * 38 + 2,
        25,
      );
      u.solar.value.copy(sun.position).sub(sun.target.position).normalize();
      u.radiance.value = night ? 0 : 1 - cloud;
      u.stars.value = night ? 1 - cloud : 0;
      renderer.shadowMap.needsUpdate = true;
    }
    sun.intensity = (night ? 0.45 : 1.45 + 1.3 * day) * (1 - 0.77 * cloud);
    sun.color
      .set(night ? 0x94baff : 0xffe6bf)
      .lerp(new T.Color(0xff8938), dusk);
    hemi.intensity = night ? 0.19 + m.light * 0.18 : 0.78 + 0.28 * day;
    hemi.color.lerp(new T.Color(0xffba79), dusk * 0.8);
    lamps.forEach((l) => (l.intensity = m.light * (night ? 52 : 24)));
    mat.glow.emissiveIntensity = m.light * (night ? 4 : 1);
  };
}
