/**
 * Allowlist SVG sanitizer for uploaded icons. It never passes markup through: the document
 * is tokenized and re-serialized from allowed elements and attributes only (safe presentation
 * properties in a style attribute become attributes). Scripts, style sheets,
 * event handlers, links, external references, entities, CDATA and foreign content are rejected
 * or dropped. Also reports whether the icon is monochrome (safe to recolor).
 */
const ELEMENTS = new Set([
  "svg",
  "g",
  "path",
  "circle",
  "ellipse",
  "rect",
  "line",
  "polyline",
  "polygon",
  "defs",
  "lineargradient",
  "radialgradient",
  "stop",
  "clippath",
  "mask",
  "title",
  "desc",
]);
const ATTRIBUTES = new Set([
  "id",
  "viewbox",
  "width",
  "height",
  "x",
  "y",
  "x1",
  "y1",
  "x2",
  "y2",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "fx",
  "fy",
  "d",
  "points",
  "fill",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-miterlimit",
  "stroke-dasharray",
  "stroke-dashoffset",
  "stroke-opacity",
  "fill-opacity",
  "fill-rule",
  "clip-rule",
  "opacity",
  "transform",
  "offset",
  "stop-color",
  "stop-opacity",
  "gradientunits",
  "gradienttransform",
  "spreadmethod",
  "clip-path",
  "clippathunits",
  "mask",
  "maskunits",
  "preserveaspectratio",
  "vector-effect",
  "shape-rendering",
  "version",
]);
/** Canonical casing for the camelCase SVG attributes and elements kept above. */
const CASE: Record<string, string> = {
  viewbox: "viewBox",
  gradientunits: "gradientUnits",
  gradienttransform: "gradientTransform",
  spreadmethod: "spreadMethod",
  clippathunits: "clipPathUnits",
  maskunits: "maskUnits",
  preserveaspectratio: "preserveAspectRatio",
  lineargradient: "linearGradient",
  radialgradient: "radialGradient",
  clippath: "clipPath",
};
/** Presentation properties that may be lifted out of a style attribute. */
const STYLE_PROPERTIES = new Set([
  "fill",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-miterlimit",
  "stroke-dasharray",
  "stroke-dashoffset",
  "stroke-opacity",
  "fill-opacity",
  "fill-rule",
  "clip-rule",
  "opacity",
  "stop-color",
  "stop-opacity",
]);
const COLOR_ATTRIBUTES = new Set(["fill", "stroke", "stop-color"]);
const NEUTRAL = new Set(["none", "currentcolor", "transparent", "inherit"]);
const MAX_ELEMENTS = 4000;

export class UnsafeSvgError extends Error {}

function safeValue(name: string, raw: string) {
  const value = raw.replace(/&(amp|lt|gt|quot|apos);/g, (_, e: string) =>
    e === "amp"
      ? "&"
      : e === "lt"
        ? "<"
        : e === "gt"
          ? ">"
          : e === "quot"
            ? '"'
            : "'",
  );
  if (/&/.test(value) || /[<>]/.test(value)) return null;
  const compact = value.replace(/[\s\u0000-\u001f]+/g, "").toLowerCase();
  if (
    /(javascript|vbscript|data):/.test(compact) ||
    compact.includes("expression(")
  )
    return null;
  // Only same-document references such as url(#gradient).
  const urls = compact.match(/url\(([^)]*)\)/g) ?? [];
  if (urls.some((u) => !/^url\(['"]?#[\w.-]+['"]?\)$/.test(u))) return null;
  if (name === "id" && !/^[A-Za-z][\w.-]{0,63}$/.test(value)) return null;
  return value.length <= 20000 ? value : null;
}
const escape = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

export function sanitizeSvg(input: string) {
  let source = input.replace(/^\uFEFF/, "").trim();
  source = source.replace(/^<\?xml[^?]*\?>/, "").trim();
  source = source.replace(/<!--[\s\S]*?-->/g, "");
  if (/<!|<\?|\]\]>/.test(source))
    throw new UnsafeSvgError(
      "Declarations, entities and CDATA are not allowed",
    );
  const tag =
    /<(\/?)([A-Za-z][\w:.-]*)((?:\s+[^\s=/>]+(?:\s*=\s*(?:"[^"]*"|'[^']*'))?)*)\s*(\/?)>/y;
  const attribute = /\s+([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?/g;
  const stack: string[] = [];
  const colors = new Set<string>();
  let out = "",
    index = 0,
    count = 0,
    roots = 0,
    gradients = false,
    hasViewBox = false,
    skip = 0,
    size: { width?: string; height?: string } = {};
  while (index < source.length) {
    const next = source.indexOf("<", index);
    const text = source.slice(index, next === -1 ? source.length : next);
    if (text.trim() && !skip) {
      const parent = stack[stack.length - 1];
      if (parent !== "title" && parent !== "desc")
        throw new UnsafeSvgError("Unexpected text content");
      out += escape(text.replace(/&(amp|lt|gt|quot|apos);/g, " "));
    }
    if (next === -1) break;
    tag.lastIndex = next;
    const match = tag.exec(source);
    if (!match) throw new UnsafeSvgError("Malformed markup");
    index = tag.lastIndex;
    const [, closing, rawName, attrs, selfClosing] = match;
    const name = rawName.toLowerCase();
    // Editor metadata (Inkscape, Illustrator, sodipodi) is dropped with its content.
    if (skip || name === "metadata" || name.includes(":")) {
      if (closing) skip--;
      else if (!selfClosing) skip++;
      if (skip < 0) throw new UnsafeSvgError("Unbalanced markup");
      continue;
    }
    if (!ELEMENTS.has(name)) throw new UnsafeSvgError(`Element <${rawName}>`);
    const output = CASE[name] ?? name;
    if (closing) {
      if (stack.pop() !== name) throw new UnsafeSvgError("Unbalanced markup");
      out += `</${output}>`;
      continue;
    }
    if (++count > MAX_ELEMENTS) throw new UnsafeSvgError("Too complex");
    if (!stack.length) {
      if (name !== "svg" || ++roots > 1)
        throw new UnsafeSvgError("Root must be one <svg>");
    } else if (name === "svg") throw new UnsafeSvgError("Nested <svg>");
    if (name.endsWith("gradient")) gradients = true;
    let kept = "";
    const values = new Map<string, string>();
    let inline: string | null = null;
    for (const [, rawAttr, dq, sq] of attrs.matchAll(attribute)) {
      const attr = rawAttr.toLowerCase();
      if (attr === "style") inline = dq ?? sq ?? "";
      if (attr === "xmlns" || attr.startsWith("xmlns:")) continue;
      if (!ATTRIBUTES.has(attr)) continue; // drops on*, style, href, class, ...
      const value = safeValue(attr, dq ?? sq ?? "");
      if (value === null) throw new UnsafeSvgError(`Attribute ${rawAttr}`);
      values.set(attr, value);
    }
    // Editors often write colours as style="fill:#…"; safe presentation properties are kept
    // as attributes (style wins, as in CSS) and everything else in the style is dropped.
    if (inline !== null)
      for (const declaration of inline.split(";")) {
        const colon = declaration.indexOf(":");
        if (colon < 1) continue;
        const property = declaration.slice(0, colon).trim().toLowerCase(),
          raw = declaration
            .slice(colon + 1)
            .replace(/!important/i, "")
            .trim();
        if (!STYLE_PROPERTIES.has(property) || !raw) continue;
        const value = safeValue(property, raw);
        if (value !== null) values.set(property, value);
      }
    for (const [attr, value] of values) {
      if (COLOR_ATTRIBUTES.has(attr)) {
        const color = value.trim().toLowerCase();
        if (color.startsWith("url(")) gradients = true;
        else if (!NEUTRAL.has(color)) colors.add(color);
      }
      if (name === "svg" && attr === "viewbox") hasViewBox = true;
      if (name === "svg" && (attr === "width" || attr === "height"))
        size = { ...size, [attr]: value };
      kept += ` ${CASE[attr] ?? attr}="${escape(value)}"`;
    }
    if (name === "svg") {
      if (!hasViewBox) {
        const w = Number.parseFloat(size.width ?? ""),
          h = Number.parseFloat(size.height ?? "");
        if (!(w > 0 && h > 0)) throw new UnsafeSvgError("Missing viewBox");
        kept += ` viewBox="0 0 ${w} ${h}"`;
      }
      kept = ' xmlns="http://www.w3.org/2000/svg"' + kept;
    }
    if (selfClosing) out += `<${output}${kept}/>`;
    else {
      stack.push(name);
      out += `<${output}${kept}>`;
    }
  }
  if (stack.length || skip || roots !== 1)
    throw new UnsafeSvgError("Unbalanced markup");
  return { svg: out, monochrome: !gradients && colors.size <= 1 };
}
