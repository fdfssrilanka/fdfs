import Link from "next/link";
import LogoMark from "./LogoMark";

/**
 * fdfs.lk logo: FDFS.LK in blue and yellow (see LogoMark), on its own with no extra wordmark beside it, since the logo already spells the name.
 */
export default function Logo({ className = "", markClassName = "h-8 md:h-10" }: { className?: string; markClassName?: string }) {
  return (
    <Link href="/" aria-label="fdfs.lk home" className={`inline-flex items-center ${className}`}>
      <LogoMark className={`${markClassName} w-auto shrink-0`} />
    </Link>
  );
}
