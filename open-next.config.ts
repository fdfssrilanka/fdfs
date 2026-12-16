import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// The pages are prerendered at build time and rebuilt on every deploy, so serve them from the static assets instead of
// rendering again on each request. Without this, large pages (theatres, movies) run out of CPU on Cloudflare (error 1102).
export default defineCloudflareConfig({ incrementalCache: staticAssetsIncrementalCache });
