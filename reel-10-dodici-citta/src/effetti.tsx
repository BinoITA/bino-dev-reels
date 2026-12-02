// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Il "look da film" dopo il render 3D: profondità di campo, bagliore delle luci, tono AgX, colore, vignetta e grana.
// Usa la libreria postprocessing (licenza Zlib). Dentro Remotion ogni fotogramma passa da useFrame: deterministico.
import { useFrame, useThree } from "@react-three/fiber";
import {
  BlendFunction,
  BloomEffect,
  DepthOfFieldEffect,
  Effect,
  EffectComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from "postprocessing";
import React, { useEffect, useLayoutEffect, useMemo } from "react";
import * as THREE from "three";

const PELLICOLA = /* glsl */ `
uniform float seme;
uniform float grana;
uniform float colore;

float h12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = inputColor.rgb;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  // colore da film: ombre verso il blu-verde, luci verso l'ambra (poco)
  c += colore * (vec3(-0.004, 0.0, 0.006) * (1.0 - smoothstep(0.0, 0.3, l)) + vec3(0.035, 0.012, -0.03) * smoothstep(0.35, 1.0, l));
  // un filo di contrasto a S
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.2 * colore);
  // grana: più visibile nelle zone scure, come la pellicola
  vec2 p = uv * resolution + vec2(seme * 37.0, seme * 91.0);
  float n = (h12(p) + h12(p + 17.3) - 1.0);
  c += n * grana * (0.4 + 0.6 * (1.0 - l));
  outputColor = vec4(max(c, 0.0), inputColor.a);
}
`;

export class Pellicola extends Effect {
  constructor(grana: number, seme: number, colore: number) {
    super("Pellicola", PELLICOLA, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, THREE.Uniform>([
        ["seme", new THREE.Uniform(seme)],
        ["grana", new THREE.Uniform(grana)],
        ["colore", new THREE.Uniform(colore)],
      ]),
    });
  }
}

export type OpzioniEffetti = {
  tono?: "agx" | "aces" | "neutro";
  /** distanza a fuoco in metri (0 = niente profondità di campo) */
  fuoco?: number;
  rangeFuoco?: number;
  bokeh?: number;
  bloom?: number;
  sogliaBloom?: number;
  grana?: number;
  colore?: number;
  vignetta?: number;
  esposizione?: number;
  seme?: number;
};

export const Effetti: React.FC<OpzioniEffetti> = ({
  tono = "agx",
  fuoco = 0,
  rangeFuoco = 50,
  bokeh = 2,
  bloom = 0.8,
  sogliaBloom = 1,
  grana = 0.035,
  colore = 1,
  vignetta = 0.55,
  esposizione = 1,
  seme = 1,
}) => {
  const { gl, scene, camera, size } = useThree();

  // il composer si crea una volta sola: fuoco e grana cambiano a ogni fotogramma senza ricrearlo
  const { composer, dof, pellicola } = useMemo(() => {
    gl.toneMappingExposure = esposizione;
    const c = new EffectComposer(gl, { frameBufferType: THREE.HalfFloatType, multisampling: 4 });
    c.addPass(new RenderPass(scene, camera));
    const dof = new DepthOfFieldEffect(camera, { focusDistance: Math.max(fuoco, 1), focusRange: rangeFuoco, bokehScale: fuoco > 0 ? bokeh : 0 });
    c.addPass(new EffectPass(camera, dof));
    const pellicola = new Pellicola(grana, seme, colore);
    c.addPass(
      new EffectPass(
        camera,
        new BloomEffect({ mipmapBlur: true, intensity: bloom, luminanceThreshold: sogliaBloom, luminanceSmoothing: 0.25, radius: 0.8, levels: 8 }),
        new ToneMappingEffect({ mode: tono === "agx" ? ToneMappingMode.AGX : tono === "neutro" ? ToneMappingMode.NEUTRAL : ToneMappingMode.ACES_FILMIC }),
        new VignetteEffect({ offset: 0.3, darkness: vignetta }),
        pellicola,
      ),
    );
    return { composer: c, dof, pellicola };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera, tono, bloom, sogliaBloom, colore, vignetta, esposizione]);

  useLayoutEffect(() => {
    dof.cocMaterial.focusDistance = Math.max(fuoco, 1);
    dof.cocMaterial.focusRange = rangeFuoco;
    dof.bokehScale = fuoco > 0 ? bokeh : 0;
    pellicola.uniforms.get("seme")!.value = seme;
    pellicola.uniforms.get("grana")!.value = grana;
  }, [dof, pellicola, fuoco, rangeFuoco, bokeh, seme, grana]);

  useEffect(() => {
    composer.setSize(size.width, size.height);
  }, [composer, size.width, size.height]);
  useEffect(() => () => composer.dispose(), [composer]);

  // priorità 1: il disegno lo fa il composer, non React Three Fiber
  useFrame(() => {
    composer.render();
  }, 1);
  return null;
};
