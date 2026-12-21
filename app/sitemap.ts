import type { MetadataRoute } from "next";

const siteUrl = "https://christmasdevchallenge.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: siteUrl,
      lastModified: new Date("2026-12-21"),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${siteUrl}/auth`,
      lastModified: new Date("2026-12-21"),
      changeFrequency: "weekly",
      priority: 0.8,
    },
  ];
}
