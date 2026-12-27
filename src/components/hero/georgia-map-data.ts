// Generated data for the homepage map of Georgia. Do not edit by hand.
// Outline: Natural Earth 1:10m Admin-0 "Georgia" (public domain, naturalearthdata.com), covering the
// country's full internationally recognised territory including Abkhazia and the Tskhinvali region.
// City positions: GeoNames (CC BY 4.0, geonames.org). Projection: equirectangular, longitude scaled by
// cos(42.3°), 190 units per degree, origin 39.9°E / 43.65°N. Outline simplified (Douglas-Peucker, 0.4 units).
import type { Locale } from "@/lib/platform-i18n";
export type MapLabel = {
  anchor: "start" | "middle" | "end";
  dx: number;
  dy: number;
};
export type MapCity = {
  id: string;
  name: Record<Locale, string>;
  x: number;
  y: number;
  /** 0 capital, 1 major city, 2 other city */
  tier: 0 | 1 | 2;
  /** Label placement on the full map. */
  label: MapLabel;
  /** Label placement on the compact phone map; null keeps the marker only. */
  mobile: MapLabel | null;
};
export const mapViewBox = "0 0 970 510";
export const georgiaOutline =
  "M232.0 236.3L224.9 191.8L222.4 184.3L218.9 177.9L214.2 172.9L208.5 169.6L197.8 167.6L193.2 164.3L186.3 161.1L183.4 160.7L177.2 163.2L175.7 162.3L169.3 152.6L166.1 141.0L160.2 130.8L157.8 125.4L154.4 125.5L148.8 128.0L145.3 126.8L141.1 120.4L138.6 118.9L138.6 117.9L134.3 111.5L124.1 107.5L110.0 105.6L103.5 105.9L97.2 107.2L95.5 106.6L87.2 99.3L81.3 98.0L70.0 92.7L64.8 92.1L61.1 96.7L59.7 95.2L56.4 87.7L51.8 82.4L52.4 76.4L50.2 70.8L44.8 62.9L40.5 60.9L32.8 58.6L28.3 54.1L26.3 53.1L19.8 52.1L12.1 49.6L12.8 46.3L22.4 21.8L24.3 18.8L27.6 16.6L37.1 14.1L46.8 14.1L81.5 26.8L87.1 27.5L91.5 26.4L100.6 21.7L105.7 21.1L109.8 23.2L118.1 29.4L132.5 34.3L137.0 36.9L156.2 52.2L160.6 53.2L175.2 51.3L180.0 52.3L184.5 54.6L188.9 58.1L193.8 60.2L203.8 58.3L208.1 59.9L212.6 68.2L214.7 69.7L222.0 72.0L225.7 74.1L232.0 80.5L235.7 82.6L240.9 83.0L251.2 81.7L256.3 82.2L265.4 84.8L269.9 85.3L279.7 84.2L283.8 84.4L296.7 88.9L301.2 89.2L305.7 88.3L317.6 81.7L321.2 80.7L344.9 78.7L354.5 80.0L362.5 85.3L370.3 92.1L378.9 96.9L381.6 97.5L383.6 96.7L387.3 93.1L389.8 92.0L394.2 91.9L400.7 89.9L406.3 90.0L411.7 91.4L423.7 100.3L435.7 104.8L435.7 107.3L434.2 113.5L435.5 115.5L442.4 120.3L457.5 134.4L463.0 137.4L508.4 150.0L518.0 154.7L526.2 163.7L528.8 165.3L541.9 168.5L548.2 171.7L549.7 177.2L546.5 181.8L541.6 185.3L537.6 189.2L537.2 194.8L541.2 199.7L547.5 201.4L554.4 202.0L560.1 203.4L567.7 208.6L570.3 208.2L572.4 206.3L577.8 199.4L583.9 196.6L597.4 196.0L603.9 194.0L608.5 189.3L611.1 183.9L614.4 180.0L626.9 179.8L632.6 177.9L643.5 172.1L647.6 170.9L654.6 170.4L660.6 171.2L666.5 173.0L671.7 176.0L678.0 182.2L679.7 184.8L683.1 195.8L684.9 197.7L686.1 196.3L688.4 185.9L693.3 174.0L696.9 169.2L703.1 170.4L720.9 182.6L723.5 183.2L726.1 182.7L731.3 180.4L734.0 180.1L738.5 181.8L742.6 185.3L756.4 202.1L762.1 212.8L766.7 214.7L772.7 213.9L784.1 210.5L792.1 210.6L803.9 212.7L814.9 217.1L820.6 223.9L820.2 228.5L804.0 270.8L805.4 275.3L815.3 280.7L830.8 291.6L840.6 294.1L842.5 296.0L846.5 306.0L848.0 308.1L849.9 309.1L852.5 309.3L856.6 307.1L861.0 310.3L865.4 309.6L866.8 310.6L867.8 314.7L871.2 316.3L875.5 316.4L886.2 314.2L888.8 314.7L892.4 317.7L898.6 325.2L902.6 327.0L910.9 327.7L914.4 329.6L917.8 334.3L909.4 350.4L901.3 359.7L899.1 360.8L896.2 361.1L889.6 359.6L886.5 360.0L883.8 362.9L882.5 369.4L882.5 379.0L884.3 387.6L888.1 390.8L889.3 389.7L891.0 386.6L892.9 386.5L896.4 393.6L897.7 402.4L898.9 406.5L901.4 409.7L908.7 414.9L913.2 416.3L919.8 422.6L933.5 428.5L940.4 432.6L942.6 437.9L944.8 437.1L949.6 442.6L954.0 449.5L954.9 452.2L953.3 452.3L952.0 453.8L951.3 459.8L947.8 464.0L946.4 469.1L944.5 481.7L941.8 485.6L939.0 486.1L933.6 485.1L930.6 487.0L927.0 495.0L924.0 495.1L921.5 493.5L917.5 488.1L915.2 486.0L906.9 483.3L903.9 481.5L895.7 473.8L889.4 466.4L886.8 465.5L876.3 465.5L873.1 466.3L865.9 471.0L863.1 472.1L859.7 472.4L852.9 471.5L832.0 463.8L822.3 457.7L816.4 452.6L813.1 447.2L816.2 443.2L821.4 441.0L821.3 439.8L818.0 438.4L808.8 436.6L788.6 428.5L782.0 421.8L779.9 421.4L772.5 423.1L770.3 422.6L760.9 417.7L756.3 417.4L751.8 419.0L710.4 453.6L705.1 453.8L691.5 451.6L688.8 454.4L689.9 457.1L695.2 459.7L696.7 461.8L695.3 463.8L691.6 464.3L671.0 463.9L665.1 461.5L662.3 461.1L659.3 462.5L655.7 468.0L653.7 469.9L650.8 469.0L648.8 464.2L647.3 464.2L643.5 468.2L640.1 469.2L636.9 469.0L633.9 467.8L626.4 463.2L624.6 463.0L623.0 463.5L619.5 466.7L616.2 467.2L613.6 466.2L606.8 461.4L603.0 459.8L601.5 459.8L599.8 461.0L598.7 465.9L596.5 468.1L593.7 469.7L590.7 470.2L584.8 468.5L582.0 468.8L576.3 471.4L570.0 473.0L557.0 473.3L550.9 475.9L544.4 481.7L541.6 482.9L538.2 483.2L515.3 479.9L509.3 480.2L501.7 483.3L498.9 483.6L497.5 483.2L499.1 478.3L497.1 473.8L493.3 470.2L489.5 467.9L485.1 466.7L481.0 467.0L468.1 470.7L466.0 469.2L462.7 460.8L459.8 457.5L454.0 457.5L450.1 456.2L457.7 452.3L461.7 447.7L461.5 446.7L457.4 446.1L453.1 444.0L446.3 438.0L435.9 430.8L433.9 428.5L429.7 420.5L425.3 416.3L420.0 414.2L417.1 408.5L415.2 409.7L411.7 413.7L409.1 412.8L406.4 409.9L402.8 407.7L407.9 402.0L408.5 400.3L409.3 396.5L410.3 394.8L407.7 393.4L388.0 391.7L380.9 392.3L377.4 393.5L374.5 395.7L373.1 398.9L371.8 406.7L370.4 409.7L367.3 413.0L363.1 419.5L360.2 421.5L356.6 421.6L332.0 411.9L321.7 412.0L317.4 408.5L315.2 408.5L310.8 409.7L306.8 408.5L304.9 408.8L297.9 411.3L287.8 407.4L282.1 409.7L280.2 411.2L275.8 417.7L268.8 423.4L267.1 422.6L261.5 417.3L253.9 415.5L253.3 414.3L253.3 410.6L248.7 412.2L244.5 412.5L227.8 405.8L237.0 389.0L241.1 383.3L249.6 377.7L252.0 372.0L258.5 361.0L259.1 355.6L262.3 350.7L263.3 347.4L263.3 331.2L260.8 312.3L250.8 294.7L247.9 291.8L245.8 273.2L238.4 247.1L236.8 244.6L233.0 240.8Z";
export const mapCities: MapCity[] = [
  {
    id: "tbilisi",
    name: { ka: "თბილისი", en: "Tbilisi", ru: "Тбилиси" },
    x: 693.4,
    y: 372.1,
    tier: 0,
    label: { anchor: "start", dx: 13, dy: 6 },
    mobile: { anchor: "start", dx: 16, dy: 10 },
  },
  {
    id: "batumi",
    name: { ka: "ბათუმი", en: "Batumi", ru: "Батуми" },
    x: 243.2,
    y: 381.8,
    tier: 1,
    label: { anchor: "end", dx: -11, dy: 6 },
    mobile: { anchor: "end", dx: -14, dy: 10 },
  },
  {
    id: "kutaisi",
    name: { ka: "ქუთაისი", en: "Kutaisi", ru: "Кутаиси" },
    x: 392.7,
    y: 262.6,
    tier: 1,
    label: { anchor: "middle", dx: 0, dy: -12 },
    mobile: { anchor: "middle", dx: -16, dy: -18 },
  },
  {
    id: "zugdidi",
    name: { ka: "ზუგდიდი", en: "Zugdidi", ru: "Зугдиди" },
    x: 276.6,
    y: 216.9,
    tier: 1,
    label: { anchor: "end", dx: -10, dy: -2 },
    mobile: { anchor: "end", dx: -14, dy: 0 },
  },
  {
    id: "telavi",
    name: { ka: "თელავი", en: "Telavi", ru: "Телави" },
    x: 782.8,
    y: 328.8,
    tier: 1,
    label: { anchor: "start", dx: 10, dy: 5 },
    mobile: { anchor: "middle", dx: 0, dy: -16 },
  },
  {
    id: "akhaltsikhe",
    name: { ka: "ახალციხე", en: "Akhaltsikhe", ru: "Ахалцихе" },
    x: 433.7,
    y: 382.0,
    tier: 1,
    label: { anchor: "middle", dx: 0, dy: 29 },
    mobile: { anchor: "middle", dx: 0, dy: 42 },
  },
  {
    id: "sokhumi",
    name: { ka: "სოხუმი", en: "Sokhumi", ru: "Сухуми" },
    x: 153.1,
    y: 122.2,
    tier: 1,
    label: { anchor: "end", dx: -11, dy: 5 },
    mobile: { anchor: "end", dx: -14, dy: 9 },
  },
  {
    id: "tskhinvali",
    name: { ka: "ცხინვალი", en: "Tskhinvali", ru: "Цхинвали" },
    x: 571.8,
    y: 270.2,
    tier: 1,
    label: { anchor: "middle", dx: 0, dy: -12 },
    mobile: { anchor: "middle", dx: 0, dy: -16 },
  },
  {
    id: "rustavi",
    name: { ka: "რუსთავი", en: "Rustavi", ru: "Рустави" },
    x: 713.7,
    y: 396.6,
    tier: 2,
    label: { anchor: "start", dx: 10, dy: 9 },
    mobile: null,
  },
  {
    id: "gori",
    name: { ka: "გორი", en: "Gori", ru: "Гори" },
    x: 592.0,
    y: 316.3,
    tier: 2,
    label: { anchor: "middle", dx: 0, dy: 22 },
    mobile: { anchor: "middle", dx: 0, dy: 40 },
  },
  {
    id: "poti",
    name: { ka: "ფოთი", en: "Poti", ru: "Поти" },
    x: 249.3,
    y: 286.4,
    tier: 2,
    label: { anchor: "end", dx: -10, dy: 6 },
    mobile: null,
  },
  {
    id: "ozurgeti",
    name: { ka: "ოზურგეთი", en: "Ozurgeti", ru: "Озургети" },
    x: 295.9,
    y: 328.1,
    tier: 2,
    label: { anchor: "end", dx: -10, dy: 6 },
    mobile: null,
  },
  {
    id: "khashuri",
    name: { ka: "ხაშური", en: "Khashuri", ru: "Хашури" },
    x: 519.8,
    y: 314.0,
    tier: 2,
    label: { anchor: "middle", dx: 0, dy: -11 },
    mobile: null,
  },
  {
    id: "samtredia",
    name: { ka: "სამტრედია", en: "Samtredia", ru: "Самтредиа" },
    x: 342.2,
    y: 284.3,
    tier: 2,
    label: { anchor: "end", dx: -2, dy: 25 },
    mobile: null,
  },
  {
    id: "senaki",
    name: { ka: "სენაკი", en: "Senaki", ru: "Сенаки" },
    x: 304.0,
    y: 262.1,
    tier: 2,
    label: { anchor: "middle", dx: -4, dy: -11 },
    mobile: null,
  },
  {
    id: "marneuli",
    name: { ka: "მარნეული", en: "Marneuli", ru: "Марнеули" },
    x: 688.4,
    y: 410.9,
    tier: 2,
    label: { anchor: "end", dx: -10, dy: 9 },
    mobile: null,
  },
  {
    id: "zestaponi",
    name: { ka: "ზესტაფონი", en: "Zestaponi", ru: "Зестафони" },
    x: 440.3,
    y: 293.1,
    tier: 2,
    label: { anchor: "middle", dx: -8, dy: 25 },
    mobile: null,
  },
  {
    id: "borjomi",
    name: { ka: "ბორჯომი", en: "Borjomi", ru: "Боржоми" },
    x: 491.4,
    y: 342.6,
    tier: 2,
    label: { anchor: "middle", dx: 0, dy: 25 },
    mobile: null,
  },
  {
    id: "ambrolauri",
    name: { ka: "ამბროლაური", en: "Ambrolauri", ru: "Амбролаури" },
    x: 456.7,
    y: 214.1,
    tier: 2,
    label: { anchor: "middle", dx: 0, dy: -11 },
    mobile: null,
  },
  {
    id: "mtskheta",
    name: { ka: "მცხეთა", en: "Mtskheta", ru: "Мцхета" },
    x: 677.2,
    y: 342.9,
    tier: 2,
    label: { anchor: "middle", dx: -6, dy: -11 },
    mobile: null,
  },
];
/** Decorative corridors between cities. They illustrate coverage, not specific scheduled services. */
export const mapRoutes = [
  "M243.2 381.8C259.7 365.6 317.3 304.2 342.2 284.3C367.1 264.4 376.3 261.1 392.7 262.6C409.1 264.1 419.1 284.5 440.3 293.1C461.5 301.7 494.5 310.1 519.8 314.0C545.1 317.9 565.8 311.5 592.0 316.3C618.2 321.1 660.3 333.6 677.2 342.9C694.1 352.2 690.7 367.2 693.4 372.1",
  "M276.6 216.9C281.2 224.4 293.1 250.9 304.0 262.1C314.9 273.3 335.8 280.6 342.2 284.3",
  "M249.3 286.4Q281.0 284.1 304.0 262.1",
  "M342.2 284.3Q311.2 297.9 295.9 328.1",
  "M519.8 314.0C515.1 318.8 505.8 331.3 491.4 342.6C477.0 353.9 443.3 375.4 433.7 382.0",
  "M392.7 262.6Q433.4 249.9 456.7 214.1",
  "M693.4 372.1Q745.9 366.5 782.8 328.8",
  "M693.4 372.1Q699.1 388.0 713.7 396.6",
  "M693.4 372.1Q683.9 390.6 688.4 410.9",
];

/** Cities shown as served on the homepage map: every city except Sokhumi and Tskhinvali. */
const unservedMapCities = new Set(["sokhumi", "tskhinvali"]);
export const servedMapCities = mapCities
  .filter((city) => !unservedMapCities.has(city.id))
  .map((city) => city.id);
