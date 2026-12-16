/**
 * The fdfs.lk mark: two torn cinema tickets, "FD" (first day, cream) over "FS" (first show, gold).
 * Drawn for a dark background: the dark line between the tickets is the same colour as the page.
 * The standalone file is public/logo/fdfs-mark.svg.
 */
export default function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 144" className={className} role="img" aria-hidden>
      <g><g transform="rotate(-3.5 60 107)"><path fill="#FFB020" d="M10 75L15 70L20 75L25 70L30 75L35 70L40 75L45 70L50 75L55 70L60 75L65 70L70 75L75 70L80 75L85 70L90 75L95 70L100 75L105 70L110 75V131Q110 140 101 140H19Q10 140 10 131Z"/><path fill="#121212" d="M25 82H55V93H36V101H51V112H36V124H25Z"/><path fill="none" stroke="#121212" strokeWidth="11" d="M88.66 92.35A11.5 7.75 0 1 0 78 103A11.5 7.75 0 1 1 67.34 113.65"/></g><path fill="#F5F2EB" stroke="#121212" strokeWidth="3" strokeLinejoin="round" d="M10 13Q10 4 19 4H101Q110 4 110 13V66L110 66L105 71L100 66L95 71L90 66L85 71L80 66L75 71L70 66L65 71L60 66L55 71L50 66L45 71L40 66L35 71L30 66L25 71L20 66L15 71L10 66Z"/><path fill="#121212" fillRule="evenodd" d="M25 10H55V21H36V29H51V40H36V52H25ZM59 10H75C89 10 95 20 95 31C95 42 89 52 75 52H59ZM70 21V41H75C81 41 84 37 84 31C84 25 81 21 75 21Z"/></g>
    </svg>
  );
}
