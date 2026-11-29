// Photography, in the order they appear on /photography.
// Files live in src/assets/photos/ (Astro resizes and compresses them at build time).
// `focus` is where to keep the crop centred when a wide photo fills a vertical slot
// on the homepage grid (CSS object-position).
import type { ImageMetadata } from "astro";

const files = import.meta.glob<{ default: ImageMetadata }>("../assets/photos/*.{jpg,jpeg}", { eager: true });
const img = (name: string) => {
  const hit = Object.entries(files).find(([path]) => path.endsWith(`/${name}`));
  if (!hit) throw new Error(`Photo not found: ${name}`);
  return hit[1].default;
};

export type Photo = { src: ImageMetadata; alt: string; focus?: string; caption?: string };

export const photos: Record<string, Photo> = {
  surfer: { src: img("01-dsc06801-2.jpg"), alt: "Black and white photo of a surfer paddling through whitewater", focus: "28% 40%", caption: "Huntington Beach, California" },
  sunsetSwimmer: { src: img("02-dsc07396.jpg"), alt: "A swimmer silhouetted in golden sunset light on the water", focus: "50% 50%", caption: "Sandy's Beach, O'ahu" },
  smoothie: { src: img("03-hero.jpeg"), alt: "Overhead shot of an açaí bowl with a coconut snowman on top", caption: "Shoot for Sambazon Açaí" },
  volley: { src: img("04-dsc04649.jpg"), alt: "Volley spiked seltzer multipack and cans on an orange background", focus: "21% 50%", caption: "Shoot for Volley" },
  lacrosse: { src: img("05-dsc02454.jpg"), alt: "Lacrosse player in a number 13 helmet against a clear blue sky", focus: "16% 50%", caption: "Shoot for LMU Lacrosse" },
  emeraldSky: { src: img("06-image-1085.jpeg"), alt: "Emerald Sky chocolate cookie box on draped lavender satin", focus: "50% 50%", caption: "Shoot for Emerald Sky" },
  loneSwimmer: { src: img("07-dsc07356.jpg"), alt: "A lone swimmer standing in the ocean at dusk", focus: "50% 50%", caption: "Sandy's Beach, O'ahu" },
  agave: { src: img("08-dsc06355.jpeg"), alt: "Green product pouch tucked between agave leaves", focus: "48% 50%", caption: "Shoot for Emerald Sky" },
  deer: { src: img("09-dsc07816.jpg"), alt: "Black and white close-up of a young deer in profile", focus: "80% 50%", caption: "Nara, Japan" },
  yerbaMate: { src: img("10-image-1087.jpeg"), alt: "Yerba mate can with fresh mint in the foreground", caption: "Shoot for Yerba Mate" },
  taxi: { src: img("12-dsc08238.jpg"), alt: "Black and white photo of a taxi turning past a crosswalk, motion-blurred pedestrians around it", focus: "45% 50%", caption: "Fukuoka, Japan" },
  roof: { src: img("11-dsc07850.jpg"), alt: "Black and white detail of a temple roof edge against a pale sky", caption: "Okayama, Japan" },
};

// /photography: everything, in this order
export const allPhotos: Photo[] = [
  photos.surfer, photos.volley, photos.lacrosse, photos.sunsetSwimmer, photos.smoothie, photos.emeraldSky,
  photos.roof, photos.loneSwimmer, photos.agave, photos.deer, photos.yerbaMate, photos.taxi,
];

// Homepage grid, on 4 equal columns:
//   top row:    wide (2 cols) | wide (2 cols)
//   bottom row: tall (1 col) | wide (2 cols) | tall (1 col)
// Every wide photo is the same size (16:9). The tall slots are whatever is left
// at that row height, which works out to roughly 8:9, so they crop to the centre
// of the photo (adjust with `focus`).
export const homeGrid: { photo: Photo; span: 1 | 2 }[][] = [
  [
    { photo: photos.surfer, span: 2 },
    { photo: photos.deer, span: 2 },
  ],
  [
    { photo: photos.loneSwimmer, span: 1 },
    { photo: photos.smoothie, span: 2 },
    { photo: photos.taxi, span: 1 },
  ],
];
