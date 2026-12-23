import Link from "next/link";

interface Props {
  title: string;
  href?: string;
  linkLabel?: string;
  id?: string;
  children: React.ReactNode;
}

/** Section heading plus every poster in wrapped rows: no sliding, no arrows. Same heading as Carousel, so the two sit together on the home page. */
export default function PosterRows({ title, href, linkLabel = "See all", id, children }: Props) {
  return (
    <section id={id} className="mx-auto w-full max-w-7xl px-4 py-6">
      <h2 className="text-base font-extrabold uppercase tracking-wide sm:text-lg">{title}</h2>
      {href && (
        <Link href={href} className="mb-3 mt-0.5 inline-block text-xs font-bold uppercase tracking-wide text-link hover:underline">
          {linkLabel}
        </Link>
      )}
      <div className={`grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 ${href ? "" : "mt-3"}`}>{children}</div>
    </section>
  );
}
