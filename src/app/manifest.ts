import type { MetadataRoute } from "next";
import { getPublicSettings } from "@/lib/data";

export default function manifest(): MetadataRoute.Manifest {
  let name = "منوی دیجیتال";
  let description = "منوی دیجیتال رستوران";
  try {
    const settings = getPublicSettings();
    name = settings.name || name;
    description = settings.about || description;
  } catch {
    // Use defaults during build if the database is unavailable.
  }

  return {
    name,
    short_name: name.split(" ")[0] || name,
    description,
    start_url: "/",
    display: "standalone",
    background_color: "#0a0806",
    theme_color: "#0a0806",
    lang: "fa",
    dir: "rtl",
    icons: [
      {
        src: "/brand.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
