import type { Cinema, Theatre } from "../../lib/types";

export const cinema: Cinema = {
  id: "pvr",
  name: "PVR Cinemas",
  website: "https://www.pvrcinemas.lk/",
  bookingSite: "https://www.pvrcinemas.lk/",
};

/** Theatre only: pvrcinemas.lk renders showtimes client-side, so there is no scraper for its sessions yet. */
export const theatres: Theatre[] = [
  {
    id: "pvr-ogf", cinemaId: "pvr", slug: "pvr-cinemas-one-galle-face", name: "PVR Cinemas - One Galle Face", city: "Colombo",
    address: "One Galle Face Mall, Level 6, 1A Centre Road, Colombo 00200", mapsUrl: "https://www.google.com/maps/search/?api=1&query=PVR+Cinemas+One+Galle+Face+Colombo",
    // 9 screens: PVR Luxe (recliner auditoriums), PlayHouse (children and families), Dolby Atmos with 4K laser projection. No IMAX screen is listed
    // by the cinema or in any session we have seen, so IMAX is not claimed here.
    formats: ["2D", "3D", "Dolby Atmos"], experiences: ["Dolby Atmos", "4K", "Laser", "Luxe", "PlayHouse", "3D"], phone: "",
    details: "9 screens · A/C · 4K laser projection · Dolby Atmos · PVR Luxe recliners · PlayHouse for children and families",
  },
];
