import Link from "next/link";
import LogoMark from "./LogoMark";

/**
 * fdfs.lk logo: the two-ticket FD / FS mark with its FIRST DAY / FIRST SHOW captions, on its own (no wordmark beside it).
 * The captions are small by nature, so the mark is as tall as the header allows and the footer shows it larger.
 */
export default function Logo({ className = "", markClassName = "h-11 md:h-14" }: { className?: string; markClassName?: string }) {
  return (
    <Link href="/" aria-label="fdfs.lk home" className={`inline-flex items-center ${className}`}>
      <LogoMark className={`${markClassName} w-auto shrink-0`} />
    </Link>
  );
}
