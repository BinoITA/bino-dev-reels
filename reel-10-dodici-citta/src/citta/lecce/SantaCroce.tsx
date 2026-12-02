// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Un accenno della facciata di Santa Croce a Lecce, in pietra leccese color miele, illuminata da sotto:
// il grande rosone scolpito (ghirlanda di frutti, archetti, raggi) con il vetro acceso da dentro, il balcone con la
// balaustra sorretta da mensole a figura, le colonne binate, le finestre laterali e il coronamento curvo.
// Si vede sopra la testa di Bino, tra gli archi delle luminarie. Tutto fatto di forme semplici, niente modelli scaricati.
import React, { useMemo } from "react";
import * as THREE from "three";
import { generatore } from "../../caso";

const SUOLO = -8.5;
export const PIETRA_LECCESE = "#dcb57a";
/** Di quanto è alzato il secondo ordine (balcone, rosone): così il rosone resta sopra la testa di Bino. */
const ALZA = 2;

/** Un elenco di trasformazioni in un InstancedMesh (per balaustri, frutti, archetti...). */
const istanze = (geo: THREE.BufferGeometry, mat: THREE.Material, pos: [number, number, number, number?, number?][]) => {
  const m = new THREE.InstancedMesh(geo, mat, pos.length);
  const o = new THREE.Object3D();
  pos.forEach(([x, y, z, rz = 0, s = 1], i) => {
    o.position.set(x, y, z);
    o.rotation.set(0, 0, rz);
    o.scale.setScalar(s);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  });
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

/**
 * La facciata a z (il muro); luce: 0-1 quanto sono accesi i fari; vetro: quanto è acceso il rosone da dentro.
 * Il rosone ha il centro a y = 18,3 + ALZA (sopra la testa di Bino).
 */
export const SantaCroce: React.FC<{ z: number; luce: number; vetro: number }> = ({ z, luce, vetro }) => {
  const r = useMemo(() => {
    const rnd = generatore(1695);
    const pietra = new THREE.MeshStandardMaterial({ color: PIETRA_LECCESE, roughness: 0.82, metalness: 0 });
    const scura = new THREE.MeshStandardMaterial({ color: "#b8935a", roughness: 0.9, metalness: 0 });
    const vetroMat = new THREE.MeshStandardMaterial({ color: "#0b0603", roughness: 0.35, emissive: "#ff8a30", emissiveIntensity: 0 });
    const g: THREE.Object3D[] = [];
    const box = (w: number, h: number, d: number, x: number, y: number, zz: number, mat = pietra) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, zz);
      m.castShadow = true;
      m.receiveShadow = true;
      g.push(m);
      return m;
    };
    const colonna = (x: number, y0: number, h: number, rr: number, zz: number) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr * 1.08, h, 20, 1), pietra);
      c.position.set(x, y0 + h / 2, zz);
      c.castShadow = true;
      c.receiveShadow = true;
      g.push(c);
      box(rr * 2.8, 0.5, rr * 2.8, x, y0 + 0.25, zz); // base
      box(rr * 3.0, 0.7, rr * 3.0, x, y0 + h - 0.1, zz); // capitello
      // foglie del capitello
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const f = new THREE.Mesh(new THREE.SphereGeometry(rr * 0.45, 8, 6), pietra);
        f.position.set(x + Math.cos(a) * rr * 1.05, y0 + h - 0.6, zz + Math.sin(a) * rr * 1.05);
        f.castShadow = true;
        g.push(f);
      }
    };

    // muro (un po' più scuro: è arretrato e prende meno luce)
    box(42, 47 + ALZA, 1.2, 0, SUOLO + (47 + ALZA) / 2, z - 0.6, scura);
    // primo ordine (in gran parte dietro Bino): colonne e trabeazione con il fregio
    for (const x of [-17.5, -11.5, -5, 5, 11.5, 17.5]) colonna(x, SUOLO, 14 + ALZA, 0.85, z + 0.9);
    // da qui in poi tutto (trabeazione, balcone, rosone, coronamento) sta ALZA unità più in alto
    const primoAlto = g.length;
    box(42, 1.4, 2.0, 0, 6.2, z + 1.0);
    box(43, 0.5, 2.4, 0, 7.15, z + 1.2);
    const fregio: [number, number, number][] = [];
    for (let k = 0; k < 40; k++) fregio.push([-19.5 + k, 6.2, z + 2.05]);
    g.push(istanze(new THREE.SphereGeometry(0.32, 8, 6), pietra, fregio));

    // il balcone: lastra sporgente, mensole a figura, balaustra con i balaustri e i putti
    box(40, 0.7, 3.2, 0, 8.4, z + 1.9);
    const mensole: [number, number, number][] = [];
    const teste: [number, number, number][] = [];
    for (let k = 0; k < 13; k++) {
      const x = -18 + k * 3;
      mensole.push([x, 7.75, z + 2.4]);
      teste.push([x, 7.65, z + 3.1]);
    }
    g.push(istanze(new THREE.BoxGeometry(0.9, 1.3, 1.4), scura, mensole));
    g.push(istanze(new THREE.SphereGeometry(0.42, 10, 8), pietra, teste));
    const profilo = [
      [0.0, 0],
      [0.26, 0],
      [0.26, 0.12],
      [0.16, 0.25],
      [0.3, 0.75],
      [0.34, 1.05],
      [0.18, 1.45],
      [0.14, 1.75],
      [0.24, 1.85],
      [0.24, 1.95],
      [0.0, 1.95],
    ].map(([a, b]) => new THREE.Vector2(a, b));
    const balaustri: [number, number, number][] = [];
    for (let k = 0; k < 52; k++) balaustri.push([-19.1 + k * 0.75, 8.75, z + 2.9]);
    g.push(istanze(new THREE.LatheGeometry(profilo, 12), pietra, balaustri));
    box(40, 0.45, 1.0, 0, 10.95, z + 2.9);
    // putti sulla balaustra
    const corpi: [number, number, number][] = [];
    const capi: [number, number, number][] = [];
    for (const x of [-16.5, -10.5, -4.5, 4.5, 10.5, 16.5]) {
      corpi.push([x, 11.85, z + 2.9]);
      capi.push([x, 12.85, z + 2.9]);
    }
    g.push(istanze(new THREE.CylinderGeometry(0.42, 0.55, 1.4, 12), pietra, corpi));
    g.push(istanze(new THREE.SphereGeometry(0.45, 12, 10), pietra, capi));

    // secondo ordine: colonne binate ai lati del rosone e delle finestre
    for (const x of [-18.5, -16.5, -9.6, -7.6, 7.6, 9.6, 16.5, 18.5]) colonna(x, 11.2, 13.6, 0.55, z + 0.7);
    // finestre laterali con il timpano
    for (const l of [-1, 1]) {
      box(3.2, 5.6, 0.3, l * 13, 17.2, z + 0.05, vetroMat);
      box(4.2, 0.5, 1.2, l * 13, 14.2, z + 0.6);
      box(4.2, 0.5, 1.2, l * 13, 20.3, z + 0.6);
      const t = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.9, 3, 1), pietra);
      t.rotation.set(Math.PI / 2, 0, Math.PI / 2);
      t.scale.set(1, 1, 0.45);
      t.position.set(l * 13, 21.6, z + 0.6);
      t.castShadow = true;
      g.push(t);
    }

    // il rosone
    const R = new THREE.Group();
    R.position.set(0, 18.3, z + 0.7);
    const disco = new THREE.Mesh(new THREE.CircleGeometry(6.0, 64), vetroMat);
    disco.position.z = -0.35;
    R.add(disco);
    const anello = (rr: number, tubo: number, zz = 0) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(rr, tubo, 12, 96), pietra);
      m.position.z = zz;
      m.castShadow = true;
      m.receiveShadow = true;
      R.add(m);
    };
    anello(6.3, 0.62, 0.2);
    anello(5.05, 0.28);
    anello(3.45, 0.24);
    anello(1.25, 0.28);
    // ghirlanda di frutti e foglie sull'anello esterno
    const frutti: [number, number, number, number?, number?][] = [];
    for (let k = 0; k < 56; k++) {
      const a = (k / 56) * Math.PI * 2;
      const rr = 6.3 + (rnd() - 0.5) * 0.25;
      frutti.push([Math.cos(a) * rr, Math.sin(a) * rr, 0.75, 0, 0.75 + rnd() * 0.5]);
    }
    R.add(istanze(new THREE.SphereGeometry(0.42, 10, 8), pietra, frutti));
    // archetti tra il secondo e il terzo anello
    const archetti: [number, number, number, number?, number?][] = [];
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      archetti.push([Math.cos(a) * 4.35, Math.sin(a) * 4.35, 0, a - Math.PI / 2]);
    }
    R.add(istanze(new THREE.TorusGeometry(0.5, 0.11, 8, 16, Math.PI), pietra, archetti));
    const colonnine: [number, number, number, number?, number?][] = [];
    for (let k = 0; k < 24; k++) {
      const a = ((k + 0.5) / 24) * Math.PI * 2;
      colonnine.push([Math.cos(a) * 4.25, Math.sin(a) * 4.25, 0, a - Math.PI / 2]);
    }
    R.add(istanze(new THREE.BoxGeometry(0.16, 1.55, 0.25), pietra, colonnine));
    // raggi
    const raggi: [number, number, number, number?, number?][] = [];
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2;
      raggi.push([Math.cos(a) * 2.35, Math.sin(a) * 2.35, 0, a]);
    }
    R.add(istanze(new THREE.BoxGeometry(2.2, 0.2, 0.3), pietra, raggi));
    const centro = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), pietra);
    centro.scale.z = 0.5;
    R.add(centro);
    g.push(R);

    // cornicione e coronamento curvo con le volute, la statua in cima e i pinnacoli
    box(43, 1.0, 2.6, 0, 25.4, z + 1.2);
    box(44, 0.45, 3.0, 0, 26.1, z + 1.3);
    const timpano = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 1.4, 48, 1, false, -Math.PI / 2, Math.PI), pietra);
    timpano.rotation.set(Math.PI / 2, 0, 0);
    timpano.position.set(0, 26.3, z + 0.3);
    timpano.castShadow = true;
    g.push(timpano);
    const bordo = new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.4, 10, 48, Math.PI), pietra);
    bordo.position.set(0, 26.3, z + 1.0);
    g.push(bordo);
    for (const l of [-1, 1]) {
      const v = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.5, 10, 24, Math.PI * 1.5), pietra);
      v.position.set(l * 10.6, 27.6, z + 0.9);
      v.rotation.set(0, 0, l > 0 ? Math.PI : 0);
      v.castShadow = true;
      g.push(v);
    }
    box(1.4, 3.2, 1.0, 0, 36.2, z + 0.6);
    const testa = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 10), pietra);
    testa.position.set(0, 38.3, z + 0.6);
    g.push(testa);
    for (const x of [-20, -14, 14, 20]) {
      box(1.2, 1.6, 1.2, x, 27.2, z + 1.2);
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 10), pietra);
      p.position.set(x, 28.6, z + 1.2);
      p.castShadow = true;
      g.push(p);
    }
    // fari: due da sotto, di taglio, che fanno le ombre degli intagli
    const fari = [-1, 1].map((l) => {
      const s = new THREE.SpotLight("#ffd6a0", 0, 0, 0.58, 0.6, 2);
      s.position.set(l * 17, -7, z + 13);
      s.target.position.set(-l * 3, 17 + ALZA, z);
      s.castShadow = true;
      s.shadow.mapSize.set(1024, 1024);
      s.shadow.bias = -0.0008;
      s.shadow.camera.near = 5;
      s.shadow.camera.far = 80;
      return s;
    });
    for (let k = primoAlto; k < g.length; k++) g[k].position.y += ALZA;
    return { g, fari, vetroMat };
  }, [z]);

  r.vetroMat.emissiveIntensity = 0.06 + 0.35 * vetro;
  r.fari.forEach((f) => (f.intensity = 2100 * luce));
  return (
    <group>
      {r.g.map((o, i) => (
        <primitive key={i} object={o} />
      ))}
      {r.fari.map((f, i) => (
        <group key={`f${i}`}>
          <primitive object={f} />
          <primitive object={f.target} />
        </group>
      ))}
      {/* luce calda morbida dall'alto della strada */}
      <pointLight position={[0, 30, z + 20]} intensity={14 * luce} distance={60} decay={1.4} color="#ffcf94" />
    </group>
  );
};
