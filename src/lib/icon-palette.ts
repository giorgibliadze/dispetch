/** Brand colours offered for recolouring monochrome vehicle-category icons. */
export const iconPalette = {
  orange: "#ff9c42",
  ember: "#d75a13",
  navy: "#0e1b2f",
  steel: "#4f5f78",
  white: "#ffffff",
} as const;
export type IconColor = keyof typeof iconPalette;
export const iconColors = Object.keys(iconPalette) as IconColor[];
