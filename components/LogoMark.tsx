/**
 * The fdfs.lk mark: two torn cinema tickets, FD (first day, yellow) and FS (first show, cream, tilted).
 * Standalone files: public/logo/fdfs-mark.svg (this one), fdfs-tickets.svg (with the FIRST DAY / FIRST SHOW captions),
 * fdfs-icon.svg (the square favicon version) and fdfs-tile.svg (the yellow FDFS tile, unused).
 */
export default function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="8 11 950 382" className={className} role="img" aria-hidden>
      <g><path fill="#FFD60A" d="M42 30L465 30L440 58.75L465 87.5L440 116.25L465 145L440 173.75L465 202.5L440 231.25L465 260L440 288.75L465 317.5L440 346.25L465 375H42Q10 375 10 343V62Q10 30 42 30Z"/><path fill="#0C0C0E" fillRule="evenodd" d="M87.5 78H212.5V118H133.5V138H190.5V176H133.5V238H87.5ZM240.5 78H320.5A70 80 0 0 1 320.5 238H240.5ZM286.5 118V198H320.5A24 40 0 0 0 320.5 118Z"/><g transform="rotate(4.5 720 202)"><path fill="#F5F2EB" d="M503 30H913Q945 30 945 62V343Q945 375 913 375H503L478 346.25L503 317.5L478 288.75L503 260L478 231.25L503 202.5L478 173.75L503 145L478 116.25L503 87.5L478 58.75L503 30Z"/><path fill="#0C0C0E" d="M585 78H710V118H631V138H688V176H631V238H585Z"/><path fill="none" stroke="#0C0C0E" strokeWidth="40" d="M868 128C868 110 850 98 813 98C776 98 758 112 758 134C758 164 868 150 868 182C868 204 850 218 813 218C776 218 758 204 758 186"/></g></g>
    </svg>
  );
}
