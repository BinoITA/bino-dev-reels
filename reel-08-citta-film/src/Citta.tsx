// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// La scena 3D: una città di notte sotto la pioggia. Niente modelli scaricati: forme semplici, shader e luci.
import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { texturaMacchia, texturaRumore, generatore } from "./caso";
import { FIUME_MEZZA_LARGHEZZA, fiumeX, generaCitta, trovaSpeciale, type Luce } from "./pianta";

export const NEBBIA = new THREE.Color("#1c1719");

export type OpzioniCitta = {
  seme: number;
  /** 1 = finestre accese, 0 = spente (resta solo la finestra speciale) */
  accese: number;
  /** quanto sono accesi i lampioni (0-1) */
  lampioni: number;
  finestraSpeciale: boolean;
  camera: { pos: [number, number, number]; guarda: [number, number, number]; fov: number };
  /** tempo in secondi (pioggia, auto, nebbia che scorre) */
  t: number;
  /** z oltre il quale i quartieri non sono ancora saliti dalla nebbia (-1e6 = tutti su) */
  fronte?: number;
  /** 0 = città accesa, 1 = spenta a mezzanotte (a zone; restano la finestra speciale e un po' di lampioni) */
  spegni?: number;
};

/** La camera di riferimento: le scie dei riflessi nel fiume puntano verso di lei. */
const CAMERA_RIF: [number, number, number] = [-80, 560, 700];
const liscio = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hash1 = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const COLORI_LUCE: Record<Luce["tipo"], [number, number, number]> = {
  caldo: [1.0, 0.56, 0.22],
  led: [0.85, 0.9, 1.0],
  rosso: [1.0, 0.06, 0.03],
  faro: [1.0, 0.92, 0.78],
  stop: [1.0, 0.05, 0.02],
};

// ------------------------------------------------------------------ shader delle finestre (aggiunto al materiale standard)

const VERTEX_DICH = /* glsl */ `
#include <common>
attribute float aSeme;
attribute float aIndice;
attribute float aAlto;
attribute float aCima;
uniform float uFronte;
varying vec3 vMondo;
varying vec3 vNormMondo;
varying float vSeme;
varying float vIndice;
varying float vAlto;
varying float vSalita;
`;
const VERTEX_CORPO = /* glsl */ `
#include <begin_vertex>
// posizione nel mondo PRIMA della salita: le finestre restano attaccate al palazzo mentre sale
vec4 mondoP = vec4(transformed, 1.0);
float scalaY = 1.0;
vec3 centro = vec3(0.0);
#ifdef USE_INSTANCING
mondoP = instanceMatrix * mondoP;
scalaY = length(instanceMatrix[1].xyz);
centro = instanceMatrix[3].xyz;
#endif
mondoP = modelMatrix * mondoP;
vMondo = mondoP.xyz;
vNormMondo = normalize(mat3(modelMatrix) * objectNormal);
vSeme = aSeme;
vIndice = aIndice;
vAlto = aAlto;
// salita dalla nebbia: i palazzi più vicini del "fronte" sono già su, gli altri salgono a ondate irregolari
float ritardo = fract(aSeme * 91.7) * 0.8;
float salita = clamp((centro.z - uFronte) / 180.0 + 1.0 - ritardo, 0.0, 1.0);
salita = salita * salita * (3.0 - 2.0 * salita);
vSalita = salita;
transformed.y -= (1.0 - salita) * (aCima + 4.0) / scalaY;
`;
const FRAG_DICH = /* glsl */ `
#include <common>
uniform float uAccese;
uniform float uIntensita;
uniform vec4 uSpeciale; // indice del pezzo, piano, colonna, attiva
uniform vec3 uPuntoSpeciale;
uniform float uBase;
uniform float uSpegni;
varying float vSalita;
varying vec3 vMondo;
varying vec3 vNormMondo;
varying float vSeme;
varying float vIndice;
varying float vAlto;
float h13(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}
`;
const FRAG_COLORE = /* glsl */ `
#include <color_fragment>
vec3 nW = normalize(vNormMondo);
float vetro = 0.0;
vec3 luceFinestre = vec3(0.0);
if (abs(nW.y) < 0.5) {
  float u = abs(nW.x) > 0.5 ? vMondo.z : vMondo.x;
  float v = vMondo.y;
  float colW = 1.7 + 0.9 * fract(vSeme * 13.7);
  float pianoH = 3.2 + 0.7 * fract(vSeme * 7.1);
  vec2 cella = vec2(u / colW, v / pianoH);
  vec2 id = floor(cella);
  vec2 f = fract(cella);
  float nastro = step(0.72, fract(vSeme * 3.3));
  float wx = mix(0.56, 0.94, nastro);
  float wy = mix(0.5, 0.6, nastro);
  vec2 fw = max(fwidth(cella), vec2(1e-4));
  float mx = smoothstep(0.5 - wx * 0.5 - fw.x, 0.5 - wx * 0.5 + fw.x, f.x) * (1.0 - smoothstep(0.5 + wx * 0.5 - fw.x, 0.5 + wx * 0.5 + fw.x, f.x));
  float my = smoothstep(0.5 - wy * 0.5 - fw.y, 0.5 - wy * 0.5 + fw.y, f.y) * (1.0 - smoothstep(0.5 + wy * 0.5 - fw.y, 0.5 + wy * 0.5 + fw.y, f.y));
  float mask = mx * my * step(2.6, v) * step(v, vAlto - 1.4);
  // a mezzanotte la città si spegne a zone, con un po' di disordine tra un palazzo e l'altro
  float zona = h13(vec3(floor(vMondo.xz / 170.0), 5.0));
  float spento = clamp((uSpegni * 1.9 - zona * 0.75 - fract(vSeme * 37.0) * 0.25) * 5.0, 0.0, 1.0);
  float quota = (0.12 + 0.45 * fract(vSeme * 5.9)) * uAccese * smoothstep(0.55, 1.0, vSalita) * (1.0 - spento);
  // negli uffici si accendono piani interi: probabilità diversa per ogni piano
  float perPiano = mix(0.15, 1.9, h13(vec3(id.y, vSeme * 500.0, 7.0)));
  float accesa = step(h13(vec3(id, vSeme * 1000.0)), quota * perPiano);
  float spec = uSpeciale.w * step(abs(vIndice - uSpeciale.x), 0.5) * step(abs(id.y - uSpeciale.y), 0.5) * step(abs(id.x - uSpeciale.z), 0.5) * step(0.5, nW.z);
  accesa = max(accesa, spec);
  float h2 = h13(vec3(id.yx, vSeme * 77.0));
  vec3 col = h2 < 0.58 ? vec3(1.0, 0.55, 0.22) : (h2 < 0.84 ? vec3(1.0, 0.75, 0.48) : (h2 < 0.95 ? vec3(0.78, 0.86, 1.0) : vec3(0.35, 0.5, 1.0)));
  float forza = mix(0.12, 1.9, pow(h13(vec3(id, vSeme * 31.0)), 2.2));
  forza = max(forza, spec * 6.0);
  // anti-moiré: quando le finestre diventano più piccole di un pixel si passa alla media,
  // prima lungo il piano (facce viste di taglio) e poi del tutto (lontano)
  float lx = smoothstep(0.3, 0.8, fw.x) * (1.0 - spec);
  float ly = smoothstep(0.3, 0.8, fw.y) * (1.0 - spec);
  float dentro = step(2.6, v) * step(v, vAlto - 1.4);
  vec3 coloreMedio = vec3(1.0, 0.62, 0.32) * 1.1 * quota;
  vec3 vicino = col * forza * accesa * mask;
  vec3 riga = coloreMedio * wx * my * dentro;
  vec3 media = coloreMedio * wx * wy * dentro;
  luceFinestre = mix(mix(vicino, riga, lx), media, ly);
  vetro = mix(mix(mask, wx * my * dentro, lx), wx * wy * dentro, ly);
  // le finestre sono incassate: viste di taglio se ne vede meno la luce
  vec3 versoCamera = normalize(cameraPosition - vMondo);
  luceFinestre *= mix(smoothstep(0.03, 0.45, abs(dot(nW, versoCamera))), 1.0, spec);
  // piani leggermente diversi tra loro (sporco, tende)
  diffuseColor.rgb *= 0.86 + 0.14 * h13(vec3(id.y, vSeme * 13.0, 3.0));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02, 0.025, 0.03), vetro * 0.85);
}
`;
const FRAG_RUVIDITA = /* glsl */ `
#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.1, vetro);
`;
const FRAG_EMISSIVO = /* glsl */ `
#include <emissivemap_fragment>
totalEmissiveRadiance += luceFinestre * uIntensita;
// la finestra rimasta accesa illumina un po' il muro intorno
float suoPalazzo = uSpeciale.w * step(abs(vIndice - uSpeciale.x), 0.5) * step(0.5, nW.z);
totalEmissiveRadiance += vec3(1.0, 0.6, 0.3) * 0.35 * exp(-length(vMondo.xy - uPuntoSpeciale.xy) / 2.2) * suoPalazzo * (1.0 - vetro * 0.5);
// alcuni grattacieli hanno la cima illuminata (corona)
float corona = step(120.0, vAlto) * step(0.88, fract(vSeme * 17.3)) * smoothstep(vAlto - 5.0, vAlto - 1.0, vMondo.y) * (1.0 - abs(nW.y)) * uAccese;
totalEmissiveRadiance += mix(vec3(1.0, 0.85, 0.65), vec3(0.6, 0.85, 1.0), step(0.8, fract(vSeme * 23.1))) * 0.0 * corona;
// la luce dei lampioni che sale sulle facciate dal basso
totalEmissiveRadiance += vec3(1.0, 0.55, 0.25) * uBase * exp(-max(vMondo.y, 0.0) / 9.0) * (1.0 - abs(nW.y));
`;

const usaMaterialePalazzi = () =>
  useMemo(() => {
    const uniformi = {
      uAccese: { value: 1 },
      uIntensita: { value: 1.35 },
      uSpeciale: { value: new THREE.Vector4(-1, 0, 0, 0) },
      uPuntoSpeciale: { value: new THREE.Vector3() },
      uBase: { value: 0.05 },
      uFronte: { value: -1e6 },
      uSpegni: { value: 0 },
    };
    const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.82, metalness: 0.0 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniformi);
      s.vertexShader = s.vertexShader.replace("#include <common>", VERTEX_DICH).replace("#include <begin_vertex>", VERTEX_CORPO);
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", FRAG_DICH)
        .replace("#include <color_fragment>", FRAG_COLORE)
        .replace("#include <roughnessmap_fragment>", FRAG_RUVIDITA)
        .replace("#include <emissivemap_fragment>", FRAG_EMISSIVO);
    };
    m.customProgramCacheKey = () => "palazzi-v3";
    return { m, uniformi };
  }, []);

// ------------------------------------------------------------------ cielo per l'illuminazione d'ambiente (fatto con codice, niente HDRI)

const usaAmbiente = () => {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    const cielo = new THREE.Scene();
    const geo = new THREE.SphereGeometry(100, 64, 32);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {},
      vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `varying vec3 vD; void main(){
        float y = vD.y;
        vec3 alto = vec3(0.02, 0.03, 0.05);
        vec3 orizzonte = vec3(0.16, 0.12, 0.09);
        vec3 basso = vec3(0.03, 0.025, 0.02);
        vec3 c = y > 0.0 ? mix(orizzonte, alto, pow(smoothstep(0.0, 0.6, y), 0.7)) : mix(orizzonte, basso, smoothstep(0.0, 0.25, -y));
        gl_FragColor = vec4(c, 1.0);
      }`,
    });
    cielo.add(new THREE.Mesh(geo, mat));
    const pm = new THREE.PMREMGenerator(gl);
    const rt = pm.fromScene(cielo, 0.02);
    scene.environment = rt.texture;
    scene.environmentIntensity = 1;
    return () => {
      rt.dispose();
      pm.dispose();
      geo.dispose();
      mat.dispose();
    };
  }, [gl, scene]);
};

// ------------------------------------------------------------------ la scena

export const Citta: React.FC<OpzioniCitta> = ({ seme, accese, lampioni, finestraSpeciale, camera, t, fronte = -1e6, spegni = 0 }) => {
  const { camera: cam } = useThree();
  usaAmbiente();
  const dati = useMemo(() => generaCitta(seme), [seme]);
  const { m: matPalazzi, uniformi } = usaMaterialePalazzi();

  useLayoutEffect(() => {
    const c = cam as THREE.PerspectiveCamera;
    c.position.set(...camera.pos);
    c.fov = camera.fov;
    c.near = 2;
    c.far = 6000;
    c.lookAt(...camera.guarda);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  }, [cam, camera]);

  const speciale = useMemo(() => trovaSpeciale(dati), [dati]);

  useLayoutEffect(() => {
    uniformi.uAccese.value = accese;
    uniformi.uBase.value = 0.05 * lampioni;
    uniformi.uSpeciale.value.set(speciale.indice, speciale.piano, speciale.colonna, finestraSpeciale ? 1 : 0);
    uniformi.uPuntoSpeciale.value.set(...speciale.punto);
    uniformi.uFronte.value = fronte;
    uniformi.uSpegni.value = spegni;
  }, [uniformi, accese, lampioni, finestraSpeciale, speciale, fronte, spegni]);

  // palazzi: un solo InstancedMesh di cubi, con seme, indice e altezza di cima per lo shader
  const palazzi = useMemo(() => {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    geo.translate(0, 0.5, 0);
    const n = dati.pezzi.length;
    const mesh = new THREE.InstancedMesh(geo, matPalazzi, n);
    const semi = new Float32Array(n);
    const indici = new Float32Array(n);
    const alti = new Float32Array(n);
    const cime = new Float32Array(n);
    const mtx = new THREE.Matrix4();
    const col = new THREE.Color();
    dati.pezzi.forEach((p, i) => {
      mtx.compose(new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion(), new THREE.Vector3(p.w, p.h, p.d));
      mesh.setMatrixAt(i, mtx);
      // facciate scure: cemento, mattone scuro, pietra
      const tinte = ["#3a3d42", "#45403a", "#33363c", "#4a4540", "#2e3238"];
      col.set(tinte[Math.floor(p.tinta * tinte.length)]);
      mesh.setColorAt(i, col);
      semi[i] = p.seme;
      indici[i] = i;
      alti[i] = p.y + p.h;
      cime[i] = p.cima;
    });
    geo.setAttribute("aSeme", new THREE.InstancedBufferAttribute(semi, 1));
    geo.setAttribute("aIndice", new THREE.InstancedBufferAttribute(indici, 1));
    geo.setAttribute("aAlto", new THREE.InstancedBufferAttribute(alti, 1));
    geo.setAttribute("aCima", new THREE.InstancedBufferAttribute(cime, 1));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    return mesh;
  }, [dati, matPalazzi]);

  // luci: teste dei lampioni, fari, luci rosse in cima
  const macchia = useMemo(() => texturaMacchia(128), []);
  const luci = useMemo(() => {
    const visibili = dati.luci;
    const geoTesta = new THREE.SphereGeometry(1, 10, 8);
    const matTesta = new THREE.MeshBasicMaterial({ toneMapped: false, fog: true });
    const teste = new THREE.InstancedMesh(geoTesta, matTesta, visibili.length);
    const geoPiano = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const matScia = new THREE.MeshBasicMaterial({
      map: macchia,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: true,
    });
    const scie = new THREE.InstancedMesh(geoPiano, matScia, visibili.length);
    const pozze = new THREE.InstancedMesh(geoPiano, matScia.clone(), visibili.length);
    const mtx = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const su = new THREE.Vector3(0, 1, 0);
    const col = new THREE.Color();
    const [cx, , cz] = CAMERA_RIF;
    visibili.forEach((l, i) => {
      const [r, g, b] = COLORI_LUCE[l.tipo];
      const forte = l.tipo === "rosso" ? 7 : l.tipo === "faro" || l.tipo === "stop" ? 5 : 5.5;
      const raggio = l.tipo === "faro" || l.tipo === "stop" ? 0.45 : l.tipo === "rosso" ? 0.9 : 0.55;
      mtx.compose(new THREE.Vector3(l.x, l.y, l.z), q.identity(), new THREE.Vector3(raggio, raggio, raggio));
      teste.setMatrixAt(i, mtx);
      col.setRGB(r * forte, g * forte, b * forte);
      teste.setColorAt(i, col);
      // riflesso sull'asfalto bagnato: una scia allungata verso la camera
      const sulFiume = Math.abs(l.x - fiumeX(l.z, seme)) < FIUME_MEZZA_LARGHEZZA + 4;
      const ang = Math.atan2(cx - l.x, cz - l.z);
      const lung = sulFiume && l.tipo !== "rosso" ? 46 + l.y * 3 : 0.01;
      const larg = sulFiume ? 2.6 : 1.7;
      const avanti = sulFiume ? lung * 0.42 : lung * 0.3;
      const pos = new THREE.Vector3(l.x + Math.sin(ang) * avanti, sulFiume ? 0.35 : 0.08, l.z + Math.cos(ang) * avanti);
      q.setFromAxisAngle(su, ang);
      mtx.compose(pos, q, new THREE.Vector3(larg, 1, lung));
      scie.setMatrixAt(i, mtx);
      const k = sulFiume ? 0.8 : 0.4;
      col.setRGB(r * k, g * k, b * k);
      scie.setColorAt(i, col);
      // pozza di luce a terra
      const rp = l.y > 3 && l.y < 12 && l.tipo !== "rosso" ? 15 : 0.01;
      mtx.compose(new THREE.Vector3(l.x, 0.06, l.z), q.identity(), new THREE.Vector3(rp, 1, rp));
      pozze.setMatrixAt(i, mtx);
      col.setRGB(r * 0.14, g * 0.14, b * 0.14);
      pozze.setColorAt(i, col);
    });
    for (const m of [teste, scie, pozze]) {
      m.frustumCulled = false;
      m.instanceMatrix.needsUpdate = true;
    }
    // colori di partenza (per poterli abbassare a ogni fotogramma) e dati per l'animazione
    const base = [teste, scie, pozze].map((m) => Float32Array.from(m.instanceColor!.array as Float32Array));
    const posizioni = Float32Array.from(teste.instanceMatrix.array as Float32Array);
    const info = visibili.map((l, i) => ({
      z: l.z,
      ritardo: hash1(i * 1.37 + seme),
      zona: hash1(Math.floor(l.x / 170) * 31.7 + Math.floor(l.z / 170) * 17.3 + seme),
      caso: hash1(i * 0.731 + 5),
      auto: l.tipo === "faro" || l.tipo === "stop",
      rosso: l.tipo === "rosso",
      dir: l.dir,
    }));
    return { teste, scie, pozze, base, posizioni, info };
  }, [dati, macchia, seme]);

  // a ogni fotogramma: lampioni che si accendono con i quartieri, si abbassano a mezzanotte, auto che si muovono
  useLayoutEffect(() => {
    const meshes = [luci.teste, luci.scie, luci.pozze];
    const arr = meshes.map((m) => m.instanceColor!.array as Float32Array);
    const mtx = luci.teste.instanceMatrix.array as Float32Array;
    luci.info.forEach((l, i) => {
      const su = liscio(0.55, 1, Math.min(1, Math.max(0, (l.z - fronte) / 180 + 1 - l.ritardo * 0.8)));
      const sp = Math.min(1, Math.max(0, (spegni * 1.9 - l.zona * 0.75 - l.caso * 0.25) * 5));
      const resta = l.rosso ? 1 : l.auto ? 1 - sp * 0.75 : 1 - sp * 0.72;
      const k = su * resta * (l.rosso ? 1 : lampioni);
      for (let m = 0; m < 3; m++) {
        arr[m][i * 3] = luci.base[m][i * 3] * k;
        arr[m][i * 3 + 1] = luci.base[m][i * 3 + 1] * k;
        arr[m][i * 3 + 2] = luci.base[m][i * 3 + 2] * k;
      }
      if (l.auto && l.dir) {
        const corsa = ((t * 11 + l.caso * 300) % 300) - 150;
        mtx[i * 16 + 12] = luci.posizioni[i * 16 + 12] + l.dir[0] * corsa;
        mtx[i * 16 + 14] = luci.posizioni[i * 16 + 14] + l.dir[1] * corsa;
      }
    });
    for (const m of meshes) m.instanceColor!.needsUpdate = true;
    luci.teste.instanceMatrix.needsUpdate = true;
  }, [luci, fronte, spegni, lampioni, t]);

  // asfalto bagnato: ruvidità che cambia (pozzanghere)
  const asfalto = useMemo(() => {
    const rug = texturaRumore(seme + 11, (v) => 0.1 + 0.5 * Math.pow(v, 1.6));
    rug.repeat.set(60, 60);
    return new THREE.MeshStandardMaterial({ color: "#0c0d0f", roughness: 1, roughnessMap: rug, metalness: 0 });
  }, [seme]);

  // fiume: specchio vero (Reflector di three.js) con increspature, un po' sfocato e con la nebbia
  const fiume = useMemo(() => {
    const pts: number[] = [];
    const idx: number[] = [];
    let k = 0;
    // il nastro si disegna nel piano XY locale (y = -z) e poi si ruota a terra: il Reflector vuole così
    for (let z = 260; z > -2900; z -= 8, k++) {
      const x = fiumeX(z, seme);
      pts.push(x - FIUME_MEZZA_LARGHEZZA, -z, 0, x + FIUME_MEZZA_LARGHEZZA, -z, 0);
      if (k > 0) {
        const a = (k - 1) * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    g.setIndex(idx);
    const onde = texturaRumore(seme + 23, (v) => v, 256);
    const specchio = new Reflector(g, {
      textureWidth: 1080,
      textureHeight: 1920,
      clipBias: 0.003,
      shader: {
        name: "AcquaDiNotte",
        uniforms: {
          color: { value: null },
          tDiffuse: { value: null },
          textureMatrix: { value: null },
          tOnde: { value: onde },
          fogColor: { value: NEBBIA },
          fogDensity: { value: 0.0007 },
        },
        vertexShader: /* glsl */ `
          uniform mat4 textureMatrix;
          varying vec4 vUv;
          varying vec3 vMondo;
          varying float vProf;
          void main() {
            vUv = textureMatrix * vec4(position, 1.0);
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vMondo = wp.xyz;
            vec4 mv = viewMatrix * wp;
            vProf = -mv.z;
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 color;
          uniform sampler2D tDiffuse;
          uniform sampler2D tOnde;
          uniform vec3 fogColor;
          uniform float fogDensity;
          varying vec4 vUv;
          varying vec3 vMondo;
          varying float vProf;
          void main() {
            vec2 o = (texture2D(tOnde, vMondo.xz * 0.018).rg - 0.5) + (texture2D(tOnde, vMondo.xz * 0.06 + 0.37).gb - 0.5) * 0.6;
            vec4 uv = vUv;
            uv.x += o.x * 0.004 * uv.w;
            uv.y += o.y * 0.008 * uv.w;
            // acqua mossa dalla pioggia: il riflesso si allunga in verticale
            vec3 rifl = vec3(0.0);
            for (int i = -3; i <= 3; i++) {
              vec4 u2 = uv;
              u2.y += float(i) * 0.0035 * uv.w;
              rifl += texture2DProj(tDiffuse, u2).rgb;
            }
            rifl /= 7.0;
            float cosT = abs(normalize(cameraPosition - vMondo).y);
            float fresnel = 0.02 + 0.98 * pow(1.0 - cosT, 5.0);
            vec3 c = vec3(0.004, 0.006, 0.008) + rifl * fresnel * 1.6;
            float f = 1.0 - exp(-fogDensity * fogDensity * vProf * vProf);
            gl_FragColor = vec4(mix(c, fogColor, f), 1.0);
          }`,
      },
    });
    specchio.rotation.x = -Math.PI / 2;
    specchio.position.y = 0.3;
    return specchio;
  }, [seme]);

  // cielo: buio in alto, bagliore caldo della città all'orizzonte
  const cielo = useMemo(() => {
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { uOrizzonte: { value: NEBBIA }, uAlto: { value: new THREE.Color("#04060a") }, uBagliore: { value: new THREE.Color("#000000") } },
      vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
      fragmentShader: `uniform vec3 uOrizzonte; uniform vec3 uAlto; uniform vec3 uBagliore; varying vec3 vD;
        void main(){
          float y = normalize(vD).y;
          vec3 c = mix(uOrizzonte, uAlto, smoothstep(0.0, 0.22, y));
          c += uBagliore * exp(-max(y, 0.0) * 9.0) * step(-0.05, y);
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(4500, 48, 24), m);
    mesh.renderOrder = -10;
    mesh.frustumCulled = false;
    return mesh;
  }, []);
  useLayoutEffect(() => {
    cielo.position.set(...camera.pos);
  }, [cielo, camera.pos]);

  // nebbia bassa a chiazze: due strati che tagliano i palazzi
  const strati = useMemo(() => {
    const crea = (s: number, repeat: number) => {
      const t = texturaRumore(s, (v) => Math.max(0, Math.min(1, (v - 0.5) / 0.35)) ** 1.6);
      t.repeat.set(repeat, repeat);
      return t;
    };
    return [
      { y: 26, colore: "#8a7a68", opacita: 0.09, tex: crea(seme + 31, 3) },
      { y: 58, colore: "#6f7a8a", opacita: 0.06, tex: crea(seme + 47, 2) },
    ];
  }, [seme]);

  const nuvole = useMemo(() => {
    const t = texturaRumore(seme + 61, (v) => Math.max(0, Math.min(1, (v - 0.25) / 0.6)) ** 1.2, 512);
    t.repeat.set(5, 5);
    return t;
  }, [seme]);

  // pioggia: gocce in un volume davanti alla camera che cadono davvero (con la profondità di campo diventano morbide)
  const pioggia = useMemo(() => {
    const r = generatore(seme + 99);
    const n = 1100;
    const gocce = Array.from({ length: n }, () => ({ nx: r() * 2.4 - 1.2, ny: r() * 2.4 - 1.2, u: Math.pow(r(), 1.3), fase: r(), lung: 2.5 + r() * 2.5 }));
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    return { g, gocce };
  }, [seme]);
  useLayoutEffect(() => {
    const c = cam as THREE.PerspectiveCamera;
    const pos = pioggia.g.getAttribute("position") as THREE.BufferAttribute;
    const a = pos.array as Float32Array;
    const k = Math.max(1, 30 / camera.fov); // con il teleobiettivo la pioggia sta più lontano
    const vento = new THREE.Vector3(0.18, -1, 0.06).normalize();
    const p = new THREE.Vector3();
    pioggia.gocce.forEach((d, i) => {
      const dist = k * (25 + d.u * 260);
      const hy = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist;
      p.set(d.nx * hy * 0.5625, d.ny * hy, -dist);
      c.localToWorld(p);
      // la goccia cade lungo il vento e ricomincia dall'alto
      const corsa = 2.4 * hy;
      const caduta = ((t * 9 * k + d.fase * corsa) % corsa) - corsa / 2;
      p.addScaledVector(vento, caduta);
      a.set([p.x, p.y, p.z, p.x + vento.x * d.lung * k, p.y + vento.y * d.lung * k, p.z + vento.z * d.lung * k], i * 6);
    });
    pos.needsUpdate = true;
  }, [pioggia, cam, camera, t]);

  return (
    <>
      <color attach="background" args={[NEBBIA]} />
      <fogExp2 attach="fog" args={[NEBBIA, 0.0007]} />
      {/* luna dietro le nuvole: dà forma ai tetti */}
      <directionalLight position={[-500, 380, 420]} intensity={1.1} color="#8ea6cc" />
      <hemisphereLight args={["#3a4458", "#1a120c", 0.45]} />

      <primitive object={palazzi} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -800]} material={asfalto}>
        <planeGeometry args={[20000, 20000]} />
      </mesh>
      <primitive object={cielo} />
      <primitive object={fiume} />
      {dati.ponti.map((p) => (
        <mesh key={p.z} position={[(p.x0 + p.x1) / 2, 9.5, p.z]}>
          <boxGeometry args={[p.x1 - p.x0, 2.4, 16]} />
          <meshStandardMaterial color="#26282c" roughness={0.7} />
        </mesh>
      ))}
      <primitive object={luci.pozze} />
      <primitive object={luci.scie} />
      <primitive object={luci.teste} />

      {/* soffitto di nuvole basse, illuminato dal basso dalla città */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 900, -1500]} renderOrder={4}>
        <planeGeometry args={[16000, 16000]} />
        <meshBasicMaterial color="#5a3f30" alphaMap={nuvole} transparent opacity={0.55} depthWrite={false} fog side={THREE.DoubleSide} />
      </mesh>
      {strati.map((s) => (
        <mesh key={s.y} rotation={[-Math.PI / 2, 0, 0]} position={[0 + t * 0.8, s.y, -800]} renderOrder={5}>
          <planeGeometry args={[3200, 3200]} />
          <meshBasicMaterial color={s.colore} alphaMap={s.tex} transparent opacity={s.opacita} depthWrite={false} fog />
        </mesh>
      ))}

      <lineSegments geometry={pioggia.g} renderOrder={10} frustumCulled={false}>
        <lineBasicMaterial color={[0.55, 0.6, 0.66]} transparent opacity={0.03} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
      </lineSegments>
    </>
  );
};
