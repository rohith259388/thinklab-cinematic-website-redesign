// Written by scripts/build-about-wall.mjs: change the list there.
export type Tile = {
  name: string;
  /** The project's page, where there is one. */
  slug: string;
  ratio: number;
  /** Its place in the picture: left, bottom, right, top. */
  uv: [number, number, number, number];
};

/** Clients' websites and covers. */
export const SCREENS: Tile[] = [
  { name: "ELEVEX Rentals", slug: "elevex-rentals", ratio: 1.6, uv: [0.00476, 0.75847, 0.21429, 0.99153] },
  { name: "Clarins", slug: "clarins-australia-seo-ads", ratio: 1.6, uv: [0.22381, 0.75847, 0.43333, 0.99153] },
  { name: "Impact Grad", slug: "impactgrad", ratio: 1.6, uv: [0.44286, 0.75847, 0.65238, 0.99153] },
  { name: "S & B Legal", slug: "s-b-legal-australia", ratio: 1.6, uv: [0.6619, 0.75847, 0.87143, 0.99153] },
  { name: "ELEVEX Rentals", slug: "elevex-rentals", ratio: 0.5, uv: [0.88095, 0.75847, 0.94643, 0.99153] },
  { name: "All Aces", slug: "all-aces-australia", ratio: 1.6, uv: [0.00476, 0.50847, 0.21429, 0.74153] },
  { name: "ELEVEX Rentals", slug: "elevex-rentals", ratio: 1.6, uv: [0.22381, 0.50847, 0.43333, 0.74153] },
  { name: "Impact Grad", slug: "impactgrad", ratio: 0.5, uv: [0.44286, 0.50847, 0.50833, 0.74153] },
  { name: "Amigo AI", slug: "amigo-ai", ratio: 1.6, uv: [0.51786, 0.50847, 0.72738, 0.74153] },
  { name: "ELEVEX Rentals", slug: "elevex-rentals", ratio: 1.33409, uv: [0.7369, 0.50847, 0.91161, 0.74153] },
  { name: "Impact Grad", slug: "impactgrad", ratio: 1.6, uv: [0.00476, 0.25847, 0.21429, 0.49153] },
  { name: "ELEVEX Rentals", slug: "elevex-rentals", ratio: 1.6, uv: [0.22381, 0.25847, 0.43333, 0.49153] },
];

/** Clients' brand marks. */
export const BRANDS: Tile[] = [
  { name: "Sandhatri Group", slug: "sandhatri-amaraone", ratio: 1, uv: [0.44286, 0.25847, 0.57381, 0.49153] },
  { name: "Ray White", slug: "ray-white", ratio: 1, uv: [0.58333, 0.25847, 0.71429, 0.49153] },
  { name: "Forge Arc", slug: "forge-arc-shopify-website-development", ratio: 1, uv: [0.72381, 0.25847, 0.85476, 0.49153] },
  { name: "Geeta Home Appliances", slug: "geeta-home-appliances", ratio: 1, uv: [0.86429, 0.25847, 0.99524, 0.49153] },
  { name: "Udyaan Projects", slug: "udyaan-projects", ratio: 1, uv: [0.00476, 0.00847, 0.13571, 0.24153] },
  { name: "Bliss Valley", slug: "bliss-valley", ratio: 1, uv: [0.14524, 0.00847, 0.27619, 0.24153] },
  { name: "UrbanFit Gym", slug: "urbanfit-gym", ratio: 1, uv: [0.28571, 0.00847, 0.41667, 0.24153] },
  { name: "Reform Studios", slug: "reform-studios", ratio: 1, uv: [0.42619, 0.00847, 0.55714, 0.24153] },
  { name: "Avocado & Brownies", slug: "avocado-brownies", ratio: 1, uv: [0.56667, 0.00847, 0.69762, 0.24153] },
];
