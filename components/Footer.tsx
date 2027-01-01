import Link from "next/link";
import { getCities, getGenrePages, getNowShowing } from "@/lib/data";
import { getChains } from "@/lib/chains";
import { t } from "@/lib/i18n";
import Logo from "./Logo";

function Col({ title, links, className = "", wide = false }: { title: string; links: { label: string; href: string }[]; className?: string; wide?: boolean }) {
  return (
    <div className={className}>
      <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-ink">{title}</h3>
      <ul className={wide ? "columns-2 gap-x-6 sm:columns-3 lg:columns-1" : ""}>
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="inline-flex min-h-9 items-center text-sm text-link hover:underline">{l.label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Footer() {
  const cities = getCities();
  return (
    <footer className="mt-12 border-t border-line bg-[#161324]">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-8 px-4 py-10 sm:grid-cols-3 lg:grid-cols-6">
        <div className="col-span-2 sm:col-span-3 lg:col-span-1">
          <Logo />
          <p className="mt-3 text-sm text-muted">{getNowShowing().length} movies now showing across Sri Lanka.</p>
        </div>
        <Col title="Movies" links={[{ label: "Show times today", href: "/showtimes/today" }, { label: "Show times tomorrow", href: "/showtimes/tomorrow" }, { label: t("row.nowShowing"), href: "/movies" }, { label: t("row.comingSoon"), href: "/coming-soon" }, { label: "New releases by month", href: "/new-releases" }, ...getGenrePages().slice(0, 4).map((g) => ({ label: `${g.name} movies`, href: `/genres/${g.slug}` }))]} />
        <Col title="Theatres" links={[{ label: "All theatres", href: "/theatres" }, { label: "Film halls by city and town", href: "/film-halls" }, ...getChains().map((c) => ({ label: c.name, href: `/cinemas/${c.slug}` })), { label: "Cinema contact numbers", href: "/cinema-contact-numbers" }]} />
        <Col title="Cities" wide className="col-span-2 sm:col-span-3 lg:col-span-1" links={cities.map((c) => ({ label: c.label, href: `/film-halls/${c.slug}` }))} />
        <Col title="Languages" links={["Tamil", "Sinhala", "English", "Hindi"].map((l) => ({ label: l, href: `/language/${l.toLowerCase()}` }))} />
        <Col title="More" links={[{ label: "Cinema ticket prices", href: "/ticket-prices" }, { label: "Book movie tickets", href: "/book-movie-tickets" }, { label: "Current showtimes list (CSV)", href: "/showtimes.csv" }, { label: "IMAX cinemas", href: "/imax" }, { label: "Cinema experiences", href: "/experiences" }, { label: "Special offers", href: "/offers" }, { label: "Advertise with us", href: "/advertise" }, { label: "About fdfs.lk", href: "/about" }]} />
      </div>
      <div className="border-t border-line py-4 text-center text-xs text-muted">
        <p className="px-4">{t("footer.disclaimer")}</p>
        <p className="mt-2 flex flex-wrap justify-center gap-x-5 gap-y-1 px-4">
          <Link href="/terms" className="inline-flex min-h-8 items-center hover:text-ink">Terms of use</Link>
          <Link href="/privacy" className="inline-flex min-h-8 items-center hover:text-ink">Privacy policy</Link>
          <Link href="/cookies" className="inline-flex min-h-8 items-center hover:text-ink">Cookie policy</Link>
        </p>
        <p className="mt-1">© {new Date().getFullYear()} fdfs.lk</p>
      </div>
    </footer>
  );
}
