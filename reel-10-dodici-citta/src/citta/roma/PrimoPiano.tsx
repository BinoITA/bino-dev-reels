// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Il primo piano di Roma: a destra un "nasone" (la fontanella di ghisa verde con il becco curvo) che butta acqua,
// a sinistra un blocco di cornicione antico di marmo con i dentelli, caduto sui sampietrini. Riempiono gli angoli
// in basso senza coprire Bino e il nome; l'acqua scorre sempre.
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { materiale, vec3 } from "../firenze/procedurale";
import { SUOLO } from "./Strada";

const GLSL_GHISA = /* glsl */ `
vec3 superficie(vec3 po, vec3 pm, vec3 nm, vec3 ci) {
  float n = fbm(pm.xy * 3.0 + pm.z * 2.0);
  // vernice verde consumata, con la ghisa scura che esce sugli spigoli e qualche colatura
  float usura = smoothstep(0.6, 0.85, fbm(pm.xy * 1.4 + 5.0));
  gRuv = mix(0.55, 0.8, usura);
  gAlt = 0.02 * n;
  return mix(${vec3("#2f5a40")} * (0.85 + 0.3 * n), ${vec3("#2a2724")}, usura * 0.7);
}
`;

const GLSL_CORNICE = /* glsl */ `
vec3 superficie(vec3 po, vec3 pm, vec3 nm, vec3 ci) {
  // modanature orizzontali e dentelli sul lato davanti; marmo bianco sporco
  float y = po.y + 0.5;
  float fasce = linea(fract(y * 4.0) - 0.5, 0.06);
  float dentelli = step(0.55, y) * step(y, 0.78) * step(0.5, fract(po.x * 7.0));
  float n = fbm(pm.xy * 1.2 + pm.z);
  float sporco = smoothstep(0.45, 0.8, fbm(pm.xz * 0.8 + pm.y * 2.0));
  gAlt = 0.06 * dentelli - 0.03 * fasce + 0.02 * n;
  gRuv = 0.8;
  vec3 c = mix(${vec3("#e4dccb")}, ${vec3("#b8ab92")}, n * 0.6);
  c = mix(c, c * 0.55, sporco * 0.6);
  return c * (1.0 - 0.3 * fasce) * (1.0 - 0.25 * dentelli);
}
`;

const GLSL_ACQUA = /* glsl */ `
uniform float uT;
vec3 superficie(vec3 po, vec3 pm, vec3 nm, vec3 ci) {
  // il getto: strisce chiare che scendono veloci
  float s = fract(po.y * 3.0 + uT * 9.0);
  float r = rum(vec2(atan(po.z, po.x) * 3.0, po.y * 6.0 + uT * 25.0));
  gLuce = 0.35 + 0.5 * smoothstep(0.6, 1.0, r);
  gRuv = 0.05;
  gAlfa = 0.55 + 0.35 * s;
  return ${vec3("#cfe6ef")};
}
`;

export const PrimoPiano: React.FC<{ t: number }> = ({ t }) => {
  const { g, uAcqua, gocce } = useMemo(() => {
    const g = new THREE.Group();
    // ---- il nasone
    const ghisa = materiale({ nome: "ro-ghisa", glsl: GLSL_GHISA, ruvido: 0.6, env: 0.4 });
    const nas = new THREE.Group();
    const fusto = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.25, 8.2, 28), ghisa);
    fusto.position.y = 4.1;
    const zoccolo = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.55, 0.7, 28), ghisa);
    zoccolo.position.y = 0.35;
    const anello = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.13, 8, 28), ghisa);
    anello.rotation.x = Math.PI / 2;
    anello.position.y = 7.6;
    const cappello = new THREE.Mesh(new THREE.SphereGeometry(1.08, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), ghisa);
    cappello.position.y = 8.2;
    const pomo = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), ghisa);
    pomo.position.y = 9.4;
    // il "naso": tubo curvo che esce di lato e scende
    const curva = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.6, 5.6, 0.4), new THREE.Vector3(-1.6, 5.9, 0.9), new THREE.Vector3(-2.3, 5.4, 1.2), new THREE.Vector3(-2.5, 4.7, 1.3)]);
    const naso = new THREE.Mesh(new THREE.TubeGeometry(curva, 20, 0.22, 10, false), ghisa);
    nas.add(fusto, zoccolo, anello, cappello, pomo, naso);
    // il getto d'acqua fino alla grata
    const uAcqua = { uT: { value: 0 } };
    const getto = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 4.5, 10, 6, true), materiale({ nome: "ro-acqua", glsl: GLSL_ACQUA, uniforms: uAcqua, ruvido: 0.05, env: 1, trasparente: true }));
    getto.position.set(-2.5, 4.7 - 2.25, 1.3);
    nas.add(getto);
    const grata = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.15, 2.0), new THREE.MeshStandardMaterial({ color: "#1d1b19", roughness: 0.7 }));
    grata.position.set(-2.5, 0.05, 1.3);
    nas.add(grata);
    // schizzi
    const gocce = Array.from({ length: 10 }, (_, i) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), new THREE.MeshStandardMaterial({ color: "#e8f4fa", roughness: 0.1, emissive: "#7a8890" }));
      nas.add(m);
      return { m, f: i * 0.61 };
    });
    nas.position.set(8.6, SUOLO, 19);
    nas.rotation.y = -0.5;
    nas.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = true;
    });
    g.add(nas);

    // ---- il blocco di cornicione caduto
    const blocco = new THREE.Mesh(new THREE.BoxGeometry(6.5, 2.6, 3.0), materiale({ nome: "ro-cornice", glsl: GLSL_CORNICE, ruvido: 0.8, env: 0.2 }));
    blocco.position.set(-8.4, SUOLO + 1.2, 19.5);
    blocco.rotation.set(0.04, 0.35, -0.06);
    blocco.castShadow = true;
    blocco.receiveShadow = true;
    g.add(blocco);
    const scheggia = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9, 0), blocco.material);
    scheggia.position.set(-5.2, SUOLO + 0.5, 21.5);
    scheggia.scale.set(1, 0.6, 0.8);
    g.add(scheggia);
    return { g, uAcqua, gocce };
  }, []);

  useLayoutEffect(() => {
    uAcqua.uT.value = t;
    gocce.forEach(({ m, f }) => {
      const k = (t * 2.2 + f) % 1;
      const a = f * 9.0;
      m.position.set(-2.5 + Math.cos(a) * 0.9 * k, 0.15 + 1.2 * k * (1 - k) * 2, 1.3 + Math.sin(a) * 0.9 * k);
      m.scale.setScalar(1 - k * 0.6);
    });
  }, [t, uAcqua, gocce]);

  return <primitive object={g} />;
};
