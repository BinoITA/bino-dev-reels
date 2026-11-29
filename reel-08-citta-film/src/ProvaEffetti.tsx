// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Prova minima: gli effetti (postprocessing) funzionano dentro Remotion? Luci che brillano, sfocato, grana.
import { ThreeCanvas } from "@remotion/three";
import React from "react";
import { AbsoluteFill } from "remotion";
import { Effetti } from "./effetti";

export const ProvaEffetti: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <ThreeCanvas
      width={1080}
      height={1920}
      dpr={1}
      flat
      gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }}
      camera={{ fov: 30, near: 0.1, far: 200, position: [0, 2, 10] }}
    >
      <color attach="background" args={["#0b1018"]} />
      <ambientLight intensity={0.2} />
      <directionalLight position={[3, 5, 4]} intensity={1.5} />
      <mesh position={[0, -1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#20242a" roughness={0.2} />
      </mesh>
      <mesh position={[-1.2, 0, 0]}>
        <boxGeometry args={[1.4, 1.4, 1.4]} />
        <meshStandardMaterial color="#8a8f99" roughness={0.5} />
      </mesh>
      {[-2, 0, 2, 4].map((z, i) => (
        <mesh key={z} position={[1.5, 0.2, -z * 2]}>
          <sphereGeometry args={[0.3, 32, 16]} />
          <meshBasicMaterial color={[4, 2.4, 1]} toneMapped={false} />
          {i === 0 ? null : null}
        </mesh>
      ))}
      <Effetti fuoco={10} rangeFuoco={3} bokeh={3} bloom={1} />
    </ThreeCanvas>
  </AbsoluteFill>
);
