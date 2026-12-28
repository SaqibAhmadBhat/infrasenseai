import type { Metadata } from "next";
import SurveyWorkbench from "@/components/demo/SurveyWorkbench";

export const metadata: Metadata = {
  title: "Road Survey Workbench (/demo)",
  description:
    "Interactive no-login road survey workbench: replay an 800 m pass, inspect bypassed potholes, compare three inspection methods, and export GeoJSON, KML, KMZ, and PDF.",
};

export default function DemoPage() {
  return <SurveyWorkbench />;
}
