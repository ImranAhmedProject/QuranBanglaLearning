import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/profile", "/admin", "/en/profile", "/ar/profile", "/en/admin", "/ar/admin"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
