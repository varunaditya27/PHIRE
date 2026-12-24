import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PHIRE",
    short_name: "PHIRE",
    description: "Your health record on one timeline. Every answer with its source.",
    start_url: "/",
    display: "standalone",
    background_color: "#2b1839",
    theme_color: "#2b1839",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
