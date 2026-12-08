/**
 * Tells Bing and other IndexNow search engines which fdfs.lk pages changed, so new showtimes, prices and pages are picked up in
 * hours instead of weeks. Bing's index also feeds ChatGPT search and Copilot. Run after a deploy:  npx tsx scripts/indexnow.ts
 * The key file at /${KEY}.txt proves we own the site. Only public page addresses from our own sitemap are sent.
 */
const KEY = "9b9aa096421af4cff0449fdd6c5bfc68";
const HOST = "fdfs.lk";

async function main() {
  const sitemap = await (await fetch(`https://${HOST}/sitemap.xml`)).text();
  const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).slice(0, 10_000);
  if (!urlList.length) throw new Error("sitemap had no URLs");

  const res = await fetch("https://api.indexnow.org/IndexNow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList }),
  });
  console.log(`IndexNow: submitted ${urlList.length} URLs, response ${res.status} ${res.statusText}`);
  if (res.status >= 400) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
