// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Prova di look per l'idea "la galassia nella tazzina": la stessa spirale disegna la galassia e la crema del caffè.
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill } from "remotion";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { generatore, texturaMacchia } from "./caso";
import { Effetti } from "./effetti";

// la spirale comune: 2 bracci logaritmici
const BRACCI = 2;
const AVVOLGIMENTO = 2.2; // quanto girano i bracci

const Camera: React.FC<{ pos: [number, number, number]; guarda: [number, number, number]; fov: number }> = ({ pos, guarda, fov }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    const c = camera as THREE.PerspectiveCamera;
    c.position.set(...pos);
    c.fov = fov;
    c.near = 0.01;
    c.far = 5000;
    c.lookAt(...guarda);
    c.updateProjectionMatrix();
  }, [camera, pos, guarda, fov]);
  return null;
};

// ------------------------------------------------------------------ galassia

const Galassia: React.FC = () => {
  const alone = useMemo(() => texturaMacchia(128), []);
  const geo = useMemo(() => {
    const r = generatore(42);
    const n = 180000;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const gauss = () => (r() + r() + r() + r() - 2) / 2;
    for (let i = 0; i < n; i++) {
      const nucleo = r() < 0.22;
      const raggio = nucleo ? Math.abs(gauss()) * 1.4 : 0.4 + -Math.log(1 - r() * 0.985) * 2.2;
      const braccio = Math.floor(r() * BRACCI);
      const ang = (braccio / BRACCI) * Math.PI * 2 + Math.log(raggio + 0.3) * AVVOLGIMENTO + gauss() * (0.5 + 0.05 * raggio);
      const sparso = nucleo ? 0 : gauss() * 0.3 * raggio;
      const x = Math.cos(ang) * raggio + sparso;
      const z = Math.sin(ang) * raggio + gauss() * 0.18 * raggio;
      const y = gauss() * (nucleo ? 0.35 : 0.08) * Math.exp(-raggio * 0.15);
      pos.set([x, y, z], i * 3);
      const t = Math.min(1, raggio / 7);
      // nucleo dorato, bracci blu e viola, qualche stella rosa
      const c = new THREE.Color().setRGB(1.0, 0.78, 0.48).lerp(r() < 0.75 ? new THREE.Color(0.45, 0.6, 1.0) : new THREE.Color(0.85, 0.5, 1.0), Math.pow(t, 0.6));
      if (r() < 0.02) c.setRGB(1.0, 0.45, 0.6);
      const k = (nucleo ? 0.32 : 0.14) * (0.2 + r() * r() * 1.8);
      col.set([c.r * k, c.g * k, c.b * k], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, []);
  const stelle = useMemo(() => {
    const r = generatore(7);
    const n = 6000;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize().multiplyScalar(60 + r() * 40);
      pos.set([v.x, v.y, v.z], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);
  return (
    <>
      <color attach="background" args={["#020205"]} />
      <group rotation={[0.5, 0, 0.25]}>
        <points geometry={geo}>
          <pointsMaterial size={0.05} vertexColors transparent opacity={1} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} sizeAttenuation />
        </points>
        {/* bagliore del nucleo */}
        <sprite scale={[3.2, 3.2, 1]}>
          <spriteMaterial map={alone} color={[1.6, 1.15, 0.7]} toneMapped={false} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
        </sprite>
      </group>
      <points geometry={stelle}>
        <pointsMaterial size={0.12} color={[1.6, 1.6, 1.8]} toneMapped={false} sizeAttenuation />
      </points>
    </>
  );
};

// ------------------------------------------------------------------ tazzina

const CREMA = /* glsl */ `
varying vec2 vUv;
uniform float bracci;
uniform float avvolgimento;
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float rumore(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h12(i), h12(i+vec2(1,0)), f.x), mix(h12(i+vec2(0,1)), h12(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for(int i=0;i<5;i++){ s += a*rumore(p); p *= 2.03; a *= 0.5; } return s; }
void main(){
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float a = atan(p.y, p.x);
  // la stessa spirale della galassia
  float s = 0.5 + 0.5 * cos(bracci * (a - log(r * 3.4 + 0.3) * avvolgimento));
  float n = fbm(p * 6.0 + vec2(s * 0.8));
  float crema = smoothstep(0.5, 0.95, s * 0.8 + n * 0.4) * smoothstep(0.05, 0.25, r);
  // cuore chiaro e bordo di crema contro la tazza
  crema = max(crema, smoothstep(0.78, 0.98, r) * 0.9);
  crema = max(crema, (1.0 - smoothstep(0.0, 0.16, r)) * 0.85);
  vec3 caffe = vec3(0.055, 0.025, 0.012);
  vec3 nocciola = vec3(0.62, 0.36, 0.16);
  vec3 chiaro = vec3(0.86, 0.66, 0.42);
  vec3 c = mix(caffe, mix(nocciola, chiaro, n), crema);
  // bollicine
  float b = step(0.985, h12(floor(p * 140.0))) * smoothstep(0.7, 0.95, r);
  c = mix(c, chiaro * 1.1, b * 0.6);
  // riflesso morbido della finestra sul liquido e bordo più scuro (menisco)
  c += vec3(1.0, 0.88, 0.72) * 0.22 * exp(-pow(length(p - vec2(-0.42, 0.3)), 2.0) * 9.0);
  c *= 0.75 + 0.25 * (1.0 - smoothstep(0.9, 1.0, r));
  gl_FragColor = vec4(c, 1.0);
}
`;

const Ambiente: React.FC = () => {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const rt = pm.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = rt.texture;
    scene.environmentIntensity = 0.28;
    return () => {
      rt.dispose();
      pm.dispose();
    };
  }, [gl, scene]);
  return null;
};

const Tazza: React.FC = () => {
  // profilo della tazzina (raggio, altezza) in centimetri/10: girato attorno all'asse
  const tazza = useMemo(() => {
    const pts = [
      [0.0, 0.0], [0.9, 0.0], [1.0, 0.05], [1.05, 0.25], [1.35, 0.9], [1.55, 1.55], [1.62, 1.95], [1.66, 2.05],
      [1.6, 2.06], [1.52, 1.95], [1.45, 1.55], [1.26, 0.95], [0.95, 0.35], [0.0, 0.3],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 128);
  }, []);
  const piattino = useMemo(() => {
    const pts = [[0, 0], [1.4, 0], [2.1, 0.1], [2.45, 0.26], [2.5, 0.3], [2.42, 0.29], [2.05, 0.17], [1.5, 0.12], [0, 0.12]].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 128);
  }, []);
  const manico = useMemo(() => new THREE.TorusGeometry(0.42, 0.11, 24, 64, Math.PI * 1.2), []);
  const legno = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {},
        vertexShader: `varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP,1.0); }`,
        fragmentShader: `varying vec3 vP;
          float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
          float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
          void main(){
            float v = vP.z * 0.9 + n(vP.xz * vec2(0.25, 2.5)) * 2.0;
            float venature = 0.5 + 0.5 * sin(v * 9.0 + n(vP.xz * 0.6) * 6.0);
            vec3 c = mix(vec3(0.05, 0.025, 0.012), vec3(0.13, 0.07, 0.035), venature * 0.7 + n(vP.xz * 3.0) * 0.3);
            // luce calda della finestra che arriva da sinistra
            c *= 0.6 + 1.6 * exp(-pow(vP.x + 2.0, 2.0) * 0.02) * exp(-pow(vP.z - 1.0, 2.0) * 0.03);
            gl_FragColor = vec4(c, 1.0);
          }`,
      }),
    [],
  );
  const crema = useMemo(
    () => new THREE.ShaderMaterial({ uniforms: { bracci: { value: BRACCI }, avvolgimento: { value: AVVOLGIMENTO } }, vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`, fragmentShader: CREMA }),
    [],
  );
  // cerchietti di luce sfocati sullo sfondo (lucine della cucina)
  const lucine = useMemo(() => {
    const r = generatore(3);
    return Array.from({ length: 14 }, () => ({
      p: [-7 + r() * 14, 0.4 + r() * 2.6, -5 - r() * 6] as [number, number, number],
      c: r() < 0.7 ? [3, 1.9, 0.9] : [2.2, 2.0, 1.8],
      s: 0.08 + r() * 0.12,
    }));
  }, []);

  return (
    <>
      <color attach="background" args={["#070403"]} />
      <Ambiente />
      {/* luce di finestra da sinistra, calda */}
      <directionalLight position={[-6, 4, 1]} intensity={1.0} color="#ffd2a0" />
      <pointLight position={[3, 2.5, -3]} intensity={2.5} color="#ffb070" distance={12} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={legno}>
        <planeGeometry args={[60, 60]} />
      </mesh>
      <mesh geometry={piattino} position={[0, 0.001, 0]}>
        <meshPhysicalMaterial color="#f3efe8" roughness={0.18} clearcoat={1} clearcoatRoughness={0.08} side={THREE.DoubleSide} />
      </mesh>
      <group position={[0, 0.12, 0]}>
        <mesh geometry={tazza}>
          <meshPhysicalMaterial color="#f5f1ea" roughness={0.16} clearcoat={1} clearcoatRoughness={0.06} side={THREE.DoubleSide} />
        </mesh>
        <mesh geometry={manico} position={[1.62, 1.15, 0]} rotation={[0, 0, -Math.PI * 0.6]}>
          <meshPhysicalMaterial color="#f5f1ea" roughness={0.16} clearcoat={1} clearcoatRoughness={0.06} />
        </mesh>
        {/* il caffè: un disco con la crema a spirale */}
        <mesh position={[0, 1.78, 0]} rotation={[-Math.PI / 2, 0, 0.6]} material={crema}>
          <circleGeometry args={[1.49, 128]} />
        </mesh>
      </group>
      {lucine.map((l, i) => (
        <mesh key={i} position={l.p}>
          <sphereGeometry args={[l.s, 16, 8]} />
          <meshBasicMaterial color={l.c as [number, number, number]} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
};

export const ProvaGalassia: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <ThreeCanvas width={1080} height={1920} dpr={1} flat gl={{ antialias: false, stencil: false }}>
      <Camera pos={[0, 3.5, 15]} guarda={[0, 0, 0]} fov={38} />
      <Galassia />
      <Effetti fuoco={15.4} rangeFuoco={10} bokeh={1.2} bloom={0.9} sogliaBloom={0.5} grana={0.02} colore={0.4} vignetta={0.6} />
    </ThreeCanvas>
  </AbsoluteFill>
);

export const ProvaTazzina: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <ThreeCanvas width={1080} height={1920} dpr={1} flat gl={{ antialias: false, stencil: false }}>
      <Camera pos={[0.5, 4.3, 9.2]} guarda={[0, 1.45, 0]} fov={24} />
      <Tazza />
      <Effetti fuoco={9.6} rangeFuoco={2.0} bokeh={4} bloom={1.0} sogliaBloom={1.0} grana={0.02} colore={1} vignetta={0.65} />
    </ThreeCanvas>
  </AbsoluteFill>
);
