import Link from "next/link";
import LogoMark from "./LogoMark";

/** fdfs.lk logo: the yellow FDFS ticket tile on its own (it already spells the name, so no wordmark beside it). */
export default function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" aria-label="fdfs.lk home" className={`inline-flex items-center ${className}`}>
      <LogoMark className="h-10 w-10 shrink-0" />
    </Link>
  );
}
