/**
 * The fdfs.lk mark: a yellow ticket stub that spells FDFS, with a torn edge above a cream strip.
 * The standalone file is public/logo/fdfs-mark.svg; the two-ticket version (FD first day, FS first show) is public/logo/fdfs-tickets.svg.
 */
export default function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-hidden>
      <rect width="100" height="100" rx="16" fill="#FFD60A"/><path fill="#F5F2EB" d="M0 74L4.5 79.5L11 74L17.5 79.5L24 74L30.5 79.5L37 74L43.5 79.5L50 74L56.5 79.5L63 74L69.5 79.5L76 74L82.5 79.5L89 74L95.5 79.5L100 79.5V84Q100 100 84 100H16Q0 100 0 84Z"/><path fill="none" stroke="#0C0C0E" strokeWidth="3.4" strokeLinejoin="round" d="M-2 74L4.5 79.5L11 74L17.5 79.5L24 74L30.5 79.5L37 74L43.5 79.5L50 74L56.5 79.5L63 74L69.5 79.5L76 74L82.5 79.5L89 74L95.5 79.5L102 74"/><path fill="#0C0C0E" fillRule="evenodd" d="M7 14H26V20.5H13.5V33.5H23V40H13.5V62H7ZM29.33 14H38.83Q48.33 14 48.33 24V52Q48.33 62 38.83 62H29.33ZM35.83 20.5H37.83Q41.83 20.5 41.83 24.5V51.5Q41.83 55.5 37.83 55.5H35.83ZM51.66 14H70.66V20.5H58.16V33.5H67.66V40H58.16V62H51.66Z"/><path fill="none" stroke="#0C0C0E" strokeWidth="6.5" d="M89.74 24.5C89.74 19.5 86.99 17.25 83.49 17.25C79.99 17.25 77.24 19.8 77.24 25.5C77.24 36 89.74 39 89.74 50.5C89.74 56 86.99 58.75 83.49 58.75C79.99 58.75 77.24 56.5 77.24 51.5"/>
    </svg>
  );
}
