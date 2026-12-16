import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

const PRIVATE = ["/admin", "/owner", "/login", "/account", "/api/"];

// AI search and assistant crawlers, named so the intent is explicit: the site wants to be read and cited.
// A named group replaces the "*" group for that bot, so the private paths are repeated here.
const AI_CRAWLERS = [
  "GPTBot", "OAI-SearchBot", "ChatGPT-User", // OpenAI (ChatGPT)
  "ClaudeBot", "Claude-SearchBot", "Claude-User", "anthropic-ai", // Anthropic (Claude)
  "PerplexityBot", "Perplexity-User", // Perplexity
  "Google-Extended", "GoogleOther", // Google (Gemini)
  "Applebot", "Applebot-Extended", // Apple
  "Bingbot", "DuckAssistBot", "MistralAI-User", "cohere-ai", "meta-externalagent", "Amazonbot", "YouBot", "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      { userAgent: AI_CRAWLERS, allow: "/", disallow: PRIVATE },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
