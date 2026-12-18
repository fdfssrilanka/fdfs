import Link from "next/link";
import LogoMark from "./LogoMark";

/**
 * fdfs.lk logo: the torn film strip (FDFS | .LK), on its own with no extra wordmark beside it, since the logo already spells the name.
 * Header and footer use the compact version without the FIRST DAY / FIRST SHOW caption (see LogoMark).
 */
export default function Logo({ className = "", markClassName = "h-11 md:h-14" }: { className?: string; markClassName?: string }) {
  return (
    <Link href="/" aria-label="fdfs.lk home" className={`inline-flex items-center ${className}`}>
      <LogoMark className={`${markClassName} w-auto shrink-0`} />
    </Link>
  );
}
