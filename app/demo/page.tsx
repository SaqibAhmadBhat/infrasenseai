import type { Metadata } from "next";
import DemoPresentation from "@/components/demo/DemoPresentation";

export const metadata: Metadata = {
  title: "Live Demo Presentation",
  description:
    "Interactive InfraSense AI presentation with live ThingSpeak telemetry, YOLOv8 detection simulator, and multi-role platform walkthrough.",
};

export default function DemoPage() {
  return <DemoPresentation />;
}
