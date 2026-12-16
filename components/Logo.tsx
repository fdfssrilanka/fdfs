import Link from "next/link";
import LogoMark from "./LogoMark";

/** fdfs.lk logo: the two-ticket FD / FS mark on its own, with no wordmark beside it. */
export default function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" aria-label="fdfs.lk home" className={`inline-flex items-center ${className}`}>
      <LogoMark className="h-10 w-auto shrink-0" />
    </Link>
  );
}
