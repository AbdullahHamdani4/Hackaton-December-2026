// Decorative editorial photography (Unsplash licence). Used for mood only —
// never presented as photos of a specific listed business.
const u = (id: string, w = 1600) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

export const photos = {
  hero: { src: u("1589302168068-964664d93dc0", 1400), alt: "Plate of biryani with fried onions" },
  plates: { src: u("1563379091339-03b21ab4a4f8"), alt: "Two plates of rice dishes on a dark table" },
  catering: { src: u("1555244162-803834f70033"), alt: "Buffet table with silver chafing dishes" },
  bakery: { src: u("1568254183919-78a4f43a2877"), alt: "Breads on a bakery display shelf" },
  rescue: { src: u("1593113616828-6f22bca04804"), alt: "Volunteers packing food into bags" },
};
