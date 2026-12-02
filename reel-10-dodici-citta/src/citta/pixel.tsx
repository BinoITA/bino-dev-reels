// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Bino in pixel (la sua forma di base), al buio: la tensione prima del drop.
import { Sfondo } from "../Sfondo";
import { PRELUDIO } from "./comune";
import type { Citta } from "./tipi";

export const PIXEL: Citta = {
  id: 0,
  chiave: "pixel",
  luogo: "",
  glsl: /* glsl */ `
vec3 faccia_pixel(vec2 uv, vec2 cella, float parte, float t, inout float luce, inout float lucido) {
  ${PRELUDIO}
  return tinta * (0.86 + 0.14 * smoothstep(0.0, 0.1, e));
}
`,
  Mondo: ({ m }) => <Sfondo mondo={0} t={m.t} />,
  stile: { luce: 1.4, controluce: 0.8 },
};
