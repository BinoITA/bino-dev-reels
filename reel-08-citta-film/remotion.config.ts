// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
// fotogrammi in PNG: niente perdita di qualità sulle sfumature scure della notte
Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);
// WebGL nel browser che fa il render: "angle" usa la scheda video su Windows
Config.setChromiumOpenGlRenderer("angle");
