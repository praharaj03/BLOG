import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/sign-in", "/sign-up", "/account", "/sso-callback", "/request"],
    },
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
