// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Il nome (o l'attività) diventa una texture: l'aurora lo "scrive" nel cielo.
import { useEffect, useState } from "react";
import { continueRender, delayRender } from "remotion";
import * as THREE from "three";
import { fontTitolo } from "./stile";

/** Disegna una o due righe di testo bianco su trasparente e le restituisce come texture (aspetta il font). */
export const usaTestoTexture = (righe: string[]) => {
  const [tex, setTex] = useState<THREE.CanvasTexture | null>(null);
  const [attesa] = useState(() => delayRender("disegno il testo"));
  const chiave = righe.join("|");
  useEffect(() => {
    let vivo = true;
    document.fonts.load(`700 200px ${fontTitolo}`).then(() => {
      if (!vivo) return;
      const c = document.createElement("canvas");
      c.width = 2048;
      c.height = 512;
      const g = c.getContext("2d")!;
      g.clearRect(0, 0, c.width, c.height);
      g.fillStyle = "#fff";
      g.textAlign = "center";
      g.textBaseline = "alphabetic";
      const dim = righe.length > 1 ? 170 : 230;
      g.font = `700 ${dim}px ${fontTitolo}`;
      righe.forEach((r, i) => g.fillText(r, c.width / 2, c.height * (righe.length > 1 ? 0.42 + i * 0.42 : 0.7)));
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.NoColorSpace;
      t.wrapS = THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.generateMipmaps = true;
      // il canvas ha l'origine in alto: la texture va girata perché in basso nel cielo ci sia il basso delle lettere
      t.flipY = true;
      t.needsUpdate = true;
      setTex(t);
      continueRender(attesa);
    });
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chiave]);
  return tex;
};
