import type { Metadata } from "next";
import Image from "next/image";
import { Mail, MapPin, MousePointerClick, Smartphone } from "lucide-react";
import { getCities, getFeatured, getNowShowing, getTheatres } from "@/lib/data";
import { ADVERTISE_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Advertise on fdfs.lk – Reach Sri Lankan Moviegoers | fdfs.lk",
  description: "Put your banner where people in Sri Lanka check movie showtimes before they book. A top banner on every page and a side box on every film and cinema page.",
  alternates: { canonical: "/advertise" },
};

const SPACES = [
  {
    n: 1,
    name: "Top banner",
    week: "2,500",
    month: "7,500",
    rows: [
      ["Where", "At the very top of every page"],
      ["Seen on", "Phones, tablets and computers"],
      ["Size", "728 × 90 on computers, 320 × 50 on phones"],
    ],
  },
  {
    n: 2,
    name: "Side box",
    week: "1,000",
    month: "3,000",
    rows: [
      ["Where", "Beside every film page and cinema page. It stays in view as the page scrolls."],
      ["Seen on", "Computers and large tablets (screens 1024 px wide and up)"],
      ["Size", "300 × 250"],
    ],
  },
];

const AUDIENCE = [
  { icon: Smartphone, big: "9 in 10", text: "visitors are on a phone" },
  { icon: MapPin, big: "9 in 10", text: "visitors are in Sri Lanka" },
  { icon: MousePointerClick, big: "1 in 7", text: "taps through to a cinema's booking page" },
];

const WHO = ["Cinemas and film distributors", "Restaurants and cafés", "Malls and shopping centres", "Banks and card offers", "Phone and data providers", "Events and concerts"];

const STEPS = [
  { title: "Tell us what to promote", text: "Email us your brand, the space you want and the dates." },
  { title: "We confirm and quote", text: "We check the space is free and confirm the dates and price." },
  { title: "Send your image", text: "Send it at the exact size, with the page it should open. It goes live on the agreed date." },
];

const RULES = [
  "Images only: JPG, PNG, WebP or GIF, at the exact size above. Double-size files look sharper on phones.",
  "Every ad opens a page you choose, and is labelled “Advertisement”.",
  "We can turn down ads that are misleading or not suitable for a general audience.",
];

/** A page outline with the two ad spaces marked, so an advertiser sees where each one sits. */
function Wireframe() {
  const mark = "flex items-center justify-center rounded border-2 border-dashed border-accent bg-accent/15 text-center text-[11px] font-bold leading-tight text-accent sm:text-sm";
  return (
    <figure className="mx-auto w-full max-w-2xl">
      <div className="rounded-xl border border-line bg-surface p-3 sm:p-4">
        <div className={`${mark} h-9 sm:h-12`}>1 · Top banner</div>
        <div className="mt-3 h-6 rounded bg-line/60" />
        <div className="mt-3 grid grid-cols-[1fr_9rem] gap-3 sm:grid-cols-[1fr_12rem]">
          <div className="space-y-2">
            <div className="h-24 rounded bg-line/50 sm:h-32" />
            <div className="h-3 w-4/5 rounded bg-line/50" />
            <div className="h-3 w-3/5 rounded bg-line/50" />
            <div className="h-3 w-2/3 rounded bg-line/50" />
          </div>
          <div className={`${mark} aspect-[6/5]`}>2 · Side box</div>
        </div>
      </div>
      <figcaption className="mt-2 text-center text-xs text-muted">A film or cinema page on a computer. On phones, only the top banner shows.</figcaption>
    </figure>
  );
}

export default function Advertise() {
  const hero = getFeatured().find((m) => m.backdropUrl);
  const mail = ADVERTISE_EMAIL ? `mailto:${ADVERTISE_EMAIL}?subject=${encodeURIComponent("Advertising on fdfs.lk")}` : "";

  return (
    <div>
      <section className="relative isolate overflow-hidden border-b border-line">
        {hero && <Image src={hero.backdropUrl} alt="" fill priority sizes="100vw" className="-z-10 object-cover object-right opacity-60" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-bg via-bg/85 to-bg/30 max-sm:to-bg/70" />
        <div className="mx-auto max-w-5xl px-4 py-14 sm:py-24">
          <h1 className="max-w-3xl font-display text-6xl uppercase leading-[0.9] sm:text-8xl">Be seen <br />before they <span className="text-link">book.</span></h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink/90">
            People use fdfs.lk to find what&apos;s on across {getTheatres().length} Sri Lankan cinemas in {getCities().length} cities and districts. They&apos;re choosing a film and a showtime, so your banner reaches them just before they buy a ticket.
          </p>
          {mail && (
            <div className="mt-8">
              <a href={mail} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-link2 px-6 text-sm font-bold text-white hover:brightness-110">
                <Mail className="size-4" aria-hidden /> Email us about advertising
              </a>
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4">
        <section aria-labelledby="spaces" className="py-14">
          <h2 id="spaces" className="font-display text-4xl uppercase sm:text-5xl">Two places for your banner</h2>
          <p className="mt-3 max-w-2xl text-muted">Both are clearly marked “Advertisement”, and both sit where people are already looking for showtimes.</p>
          <div className="mt-8">
            <Wireframe />
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {SPACES.map((s) => (
              <div key={s.n} className="flex flex-col rounded-2xl border border-line bg-surface p-5 sm:p-6">
                <h3 className="flex items-center gap-3 text-lg font-bold">
                  <span className="flex size-8 items-center justify-center rounded-full bg-accent font-display text-xl text-accent-ink">{s.n}</span>
                  {s.name}
                </h3>
                <dl className="mb-5 mt-4 space-y-3 text-sm">
                  {s.rows.map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-xs font-bold uppercase tracking-wider text-muted">{k}</dt>
                      <dd className="mt-0.5">{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-auto flex flex-wrap items-baseline gap-x-6 gap-y-1 border-t border-line pt-4">
                  <p><span className="font-display text-3xl">Rs. {s.week}</span> <span className="text-sm text-muted">a week</span></p>
                  <p><span className="font-display text-3xl">Rs. {s.month}</span> <span className="text-sm text-muted">a month</span></p>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm text-muted">Launch prices in Sri Lankan rupees. They may rise as the audience grows.</p>
        </section>

        <section aria-labelledby="audience" className="border-t border-line py-14">
          <h2 id="audience" className="font-display text-4xl uppercase sm:text-5xl">Who sees it</h2>
          <p className="mt-3 max-w-2xl text-muted">Most visits go to film pages and cinema pages, and the side box sits on both.</p>
          <dl className="mt-8 grid gap-6 sm:grid-cols-3">
            {AUDIENCE.map((a) => (
              <div key={a.text}>
                <a.icon className="size-7 text-link" aria-hidden strokeWidth={1.75} />
                <dd className="mt-3 font-display text-5xl leading-none text-link">{a.big}</dd>
                <dt className="mt-1 text-sm text-muted">{a.text}</dt>
              </div>
            ))}
          </dl>
          <p className="mt-6 text-xs text-muted">Source: fdfs.lk visitor analytics, 8–25 December 2026. Now showing: {getNowShowing().length} movies.</p>
        </section>

        <section aria-labelledby="who" className="border-t border-line py-14">
          <h2 id="who" className="font-display text-4xl uppercase sm:text-5xl">Who advertises</h2>
          <p className="mt-3 max-w-2xl text-muted">Anyone who wants moviegoers to notice them.</p>
          <ul className="mt-6 flex flex-wrap gap-2">
            {WHO.map((w) => (
              <li key={w} className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold">{w}</li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="how" className="border-t border-line py-14">
          <h2 id="how" className="font-display text-4xl uppercase sm:text-5xl">How it works</h2>
          <ol className="mt-8 space-y-0">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative flex gap-5 pb-10 last:pb-0">
                {i < STEPS.length - 1 && <span aria-hidden className="absolute left-[1.35rem] top-14 h-[calc(100%-3.5rem)] w-px bg-line" />}
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-link2 font-display text-2xl text-white">{i + 1}</span>
                <div className="pt-1">
                  <h3 className="text-lg font-bold">{s.title}</h3>
                  <p className="mt-1 max-w-xl text-muted">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <h3 className="mt-12 text-sm font-bold uppercase tracking-wider">Ad rules</h3>
          <ul className="mt-3 max-w-2xl list-disc space-y-2 pl-5 text-sm text-muted">
            {RULES.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </section>

        {mail && (
          <section aria-labelledby="contact" className="border-t border-line py-14">
            <h2 id="contact" className="font-display text-4xl uppercase sm:text-5xl">Ready to start?</h2>
            <p className="mt-3 max-w-2xl text-muted">
              Write to <a href={mail} className="text-link underline underline-offset-2">{ADVERTISE_EMAIL}</a> with your brand, the space you want and your dates. Prices are listed above.
            </p>
            <a href={mail} className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-link2 px-6 text-sm font-bold text-white hover:brightness-110">
              <Mail className="size-4" aria-hidden /> Email us
            </a>
          </section>
        )}
      </div>
    </div>
  );
}
