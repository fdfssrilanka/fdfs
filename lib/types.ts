export type Language = "Tamil" | "Sinhala" | "English" | "Hindi" | "Other";
export type Format = "2D" | "3D" | "IMAX" | "Gold Class" | "Dolby Atmos" | "Director's Lounge" | "Balcony";

export interface Movie {
  id: string;
  slug: string;
  title: string;
  language: Language | string;
  genres: string[];
  runtimeMin: number | null;
  certificate: string;
  releaseDate: string;
  status: "now_showing" | "coming_soon";
  featured: boolean;
  synopsis: string;
  cast: string[];
  director: string;
  posterUrl: string;
  backdropUrl: string;
  trailerUrl: string;
}

/**
 * A film that left our listings. Its page stays up with a note instead of turning into a 404, because search engines and AI
 * assistants keep sending people to the address for weeks. Kept by scripts/lib/retire.ts, stored in data/retired-movies.json.
 */
export interface RetiredMovie {
  slug: string;
  title: string;
  language: string;
  genres: string[];
  runtimeMin: number | null;
  certificate: string;
  releaseDate: string;
  synopsis: string;
  cast: string[];
  director: string;
  /** Local poster path, or "" when the file is gone. */
  posterUrl: string;
  /** Last day (YYYY-MM-DD, Sri Lanka) the film was in the listings. */
  lastListed: string;
  /** Slug of the film now listed under another page name (a cinema renamed it); the old address redirects there. */
  successor?: string;
}

export interface Cinema {
  id: string;
  name: string;
  website: string;
  bookingSite: string;
}

export interface Theatre {
  id: string;
  cinemaId: string;
  slug: string;
  name: string;
  city: string;
  address: string;
  mapsUrl: string;
  formats: string[];
  experiences: string[];
  phone: string;
  /** Town or suburb the theatre is in, when different from its city/region (used for town pages). */
  town?: string;
  /** e.g. "3 screens · A/C · 2K digital" */
  details?: string;
  /** Short spec chips shown on the theatre page and card, e.g. ["2K Projection", "Dolby 7.1", "3D", "AC"]. */
  specs?: string[];
  /** "nfc": listed in the National Film Corporation directory only; no online showtimes. */
  source?: "nfc";
  /** True when a second independent directory lists the same cinema with a matching phone number or name and town. */
  confirmed?: boolean;
  /** Where tickets for this theatre can be booked online, when it has an online booking page. */
  bookingUrl?: string;
  /** Lowest listed ticket price in LKR across the sessions seen, with the priciest session's lowest price, and the date the prices were read (from the BookMyShow snapshot). */
  priceFrom?: number;
  priceTo?: number;
  priceAsOf?: string;
}

export interface Showtime {
  movieId: string;
  theatreId: string;
  date: string;
  time: string;
  format: string;
  bookingUrl: string;
  /** Lowest ticket price in LKR, when the booking site publishes it. */
  price?: number;
}

/** Movie playing at a chain whose showtimes we cannot read: a link to its own booking page instead. */
export interface Listing {
  movieId: string;
  cinemaId: string;
  bookingUrl: string;
}

/** A promotion a cinema publishes on its own site (cinema-wide unless movieId is set). */
export interface Offer {
  id: string;
  cinemaId: string;
  title: string;
  description: string;
  imageUrl: string;
  url: string;
  /** Last valid day (YYYY-MM-DD), empty if the cinema gives none. */
  validTo: string;
  movieId?: string;
}
