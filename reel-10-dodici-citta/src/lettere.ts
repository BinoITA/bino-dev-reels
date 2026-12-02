// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Atlante di 64 lettere (8×8) per il tabellone di Milano: le palette mostrano lettere vere, disegnate su una tela.
import * as THREE from "three";

const CARATTERI = "MILANOCETRBDPSGUVZFHK0123456789:./- AEIOUMILANOROMATORINOBARI.";

let atlante: THREE.Texture | null = null;
export const atlanteLettere = () => {
  if (atlante) return atlante;
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 512;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#000";
  c.fillRect(0, 0, 512, 512);
  c.fillStyle = "#fff";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = "bold 52px Arial, Helvetica, sans-serif";
  for (let k = 0; k < 64; k++) {
    const ch = CARATTERI[k] ?? " ";
    c.fillText(ch, (k % 8) * 64 + 32, Math.floor(k / 8) * 64 + 35);
  }
  atlante = new THREE.CanvasTexture(cv);
  atlante.colorSpace = THREE.NoColorSpace;
  atlante.minFilter = THREE.LinearFilter;
  atlante.magFilter = THREE.LinearFilter;
  atlante.needsUpdate = true;
  return atlante;
};
