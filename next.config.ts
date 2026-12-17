import { readFileSync } from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

/** Films a cinema renamed: the old page name redirects to the page that stayed. Kept in data/retired-movies.json by scripts/lib/retire.ts on every data refresh. */
const renamedFilms = () => {
  try {
    const retired: { slug: string; successor?: string }[] = JSON.parse(readFileSync(path.join(process.cwd(), "data", "retired-movies.json"), "utf8"));
    return retired.filter((r) => r.successor).map((r) => ({ source: `/movies/${r.slug}`, destination: `/movies/${r.successor}`, permanent: false }));
  } catch {
    return [];
  }
};

const nextConfig: NextConfig = {
  // Set by `next upgrade --agent=security`: keeps the build reminding us if Next.js ever falls behind a security release.
  experimental: { agentUpgrade: "security" },
  // Postgres driver for visitor accounts: its Cloudflare Workers socket files are not picked up by the file tracer, so the Worker build fails without them.
  outputFileTracingIncludes: { "/**": ["./node_modules/pg-cloudflare/**/*"] },
  // Images are already downloaded at the sizes we use, so no image optimizer runs on Cloudflare Workers. The custom loader only picks
  // the small poster copy for narrow slots; the size lists are short so each srcset stays short (200 and 320 are the two poster files; nothing is wider than 320 except banners, which have one file).
  images: { loader: "custom", loaderFile: "./lib/image-loader.ts", imageSizes: [200, 320], deviceSizes: [640] },
  // Cinemas that were once listed twice under two spellings: the old address goes to the page that stayed.
  redirects: async () => {
    const fixed = [
      ["ruoo-cinema-katunayake", "roo-katunayake"],
      ["ck-cinema-kirindiwela", "c-k-kirindiwela"],
      ["sk-cinema-matara", "s-k-matara"],
      ["tarzen-cinema-kegalle", "tarzan-kegalle"],
      // Second screen of the Savoy building; eapmovies.com now lists the building as one hall.
      ["savoy-2-wellawatte", "savoy-3d-dolby-atmos-wellawatte"],
    ]
      .map(([from, to]) => ({ source: `/theatres/${from}`, destination: `/theatres/${to}`, permanent: true }))
      // Halls EAP stopped listing when its site relaunched (November 2026); they remain as directory entries.
      .concat([
        // Addresses people search for, pointed at the page that covers them.
        { source: "/now-showing", destination: "/movies", permanent: true },
        { source: "/showtimes", destination: "/showtimes/today", permanent: false },
        { source: "/sinhala-movies", destination: "/language/sinhala", permanent: true },
        { source: "/tamil-movies", destination: "/language/tamil", permanent: true },
        { source: "/english-movies", destination: "/language/english", permanent: true },
        { source: "/hindi-movies", destination: "/language/hindi", permanent: true },
        { source: "/book-movie-tickets-online", destination: "/book-movie-tickets", permanent: true },
        { source: "/cinemas-near-me", destination: "/theatres", permanent: true },
        // The city and town pages moved to /film-halls (the word people search). "Jaela" is the cinema sites' spelling; the page is Ja-Ela.
        { source: "/cities/jaela", destination: "/film-halls/ja-ela", permanent: true },
        { source: "/film-halls/jaela", destination: "/film-halls/ja-ela", permanent: true },
        { source: "/cities/:slug", destination: "/film-halls/:slug", permanent: true },
        { source: "/areas/:slug", destination: "/film-halls/:slug", permanent: true },
        { source: "/cities", destination: "/film-halls", permanent: true },
        { source: "/areas", destination: "/film-halls", permanent: true },
        // Experience addresses from the keyword plan.
        { source: "/experiences/imax", destination: "/imax", permanent: true },
        { source: "/experiences/3d", destination: "/experiences/3d-cinemas", permanent: true },
        { source: "/theatres/savoy-premiere-roxy-cinema-wellawatte", destination: "/theatres/savoy-premier", permanent: true },
        { source: "/theatres/samantha-2d-dematagoda", destination: "/theatres/samantha-dematagoda", permanent: true },
        // Movies whose cinema changed the page name for the same film.
        { source: "/movies/the-hunger-games-sunrise-on-the-reaping", destination: "/movies/the-hunger-games-sunrise-on-the-reaping-1", permanent: false },
        { source: "/movies/jailer-2-tamil", destination: "/movies/jailer-2", permanent: false },
        { source: "/movies/agnijaya-sinhala", destination: "/movies/agini-jaya-2d-sinhala-eap", permanent: false },
      ]);
    const have = new Set(fixed.map((r) => r.source));
    return [...fixed, ...renamedFilms().filter((r) => !have.has(r.source))];
  },
  // Lets a phone on the same Wi-Fi load the dev server (dev only).
  allowedDevOrigins: ["192.168.4.36", "*.local"],
};

export default nextConfig;

import("@opennextjs/cloudflare").then((m) => m.initOpenNextCloudflareForDev());
