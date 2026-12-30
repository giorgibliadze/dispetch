import PDFDocument from "pdfkit";
import { resolve } from "node:path";

/** Everything printed on one invoice; texts arrive already translated. */
export type InvoiceLayout = {
  labels: Record<
    | "title"
    | "from"
    | "billTo"
    | "number"
    | "issuedAt"
    | "booking"
    | "payment"
    | "timeline"
    | "orderPlaced"
    | "driverAssigned"
    | "serviceCompleted"
    | "description"
    | "route"
    | "serviceDate"
    | "amount"
    | "subtotal"
    | "totalDue"
    | "note"
    | "thanks"
    | "questions"
    | "registrationNumber"
    | "vehicle"
    | "page",
    string
  >;
  number: string;
  issuedAt: string;
  reference: string;
  payment: { label: string; paid: boolean } | null;
  seller: {
    name: string;
    address: string;
    registrationNumber: string | null;
    phone: string;
    email: string;
  };
  customer: { name: string; phone: string; email: string | null };
  /** Dates taken from the booking's own status and assignment changes. */
  timeline: { label: string; date: string | null }[];
  service: string;
  vehicle: string | null;
  /** Pickup and destination, drawn with the site's round and square pins. */
  route: { from: string; to: string | null };
  serviceDate: string;
  amount: string;
  tax: string | null;
  note: string;
};

const ink = {
  navy: "#0e1b2f",
  header: "#1c2d43",
  orange: "#d75a13",
  accent: "#ff9c42",
  text: "#17253b",
  muted: "#64748b",
  line: "#e1e6ee",
  soft: "#f6f8fb",
  peach: "#fff3e8",
  good: "#247743",
  goodBg: "#e4f6e9",
  warn: "#9b650a",
  warnBg: "#fff1ce",
};
const GEORGIAN = /[\u10A0-\u10FF\u1C90-\u1CBF\u2D00-\u2D2F]/u;
const SCRIPT_RUNS =
  /[\u10A0-\u10FF\u1C90-\u1CBF\u2D00-\u2D2F]+|[^\u10A0-\u10FF\u1C90-\u1CBF\u2D00-\u2D2F]+/gu;
const fontDir = "assets/invoice-fonts/";

type Doc = PDFKit.PDFDocument;
type Style = { size: number; bold?: boolean; color?: string };

function fontFor(run: string, bold?: boolean) {
  return (GEORGIAN.test(run) ? "Georgian" : "Latin") + (bold ? "Bold" : "");
}
/** Upper case for Latin/Cyrillic labels only: Georgian would turn into Mtavruli. */
function caps(text: string) {
  return GEORGIAN.test(text) ? text : text.toLocaleUpperCase();
}
function runs(text: string) {
  return text.match(SCRIPT_RUNS) ?? [""];
}
function measure(doc: Doc, text: string, style: Style) {
  doc.fontSize(style.size);
  return runs(text).reduce(
    (sum, run) => sum + doc.font(fontFor(run, style.bold)).widthOfString(run),
    0,
  );
}
/**
 * One line of mixed Georgian/Latin text at an exact position. Each script uses its
 * own Noto face; text that does not fit is shrunk (down to 6.5pt) instead of wrapped.
 */
function line(
  doc: Doc,
  text: string,
  x: number,
  y: number,
  width: number,
  style: Style,
  align: "left" | "right" | "center" = "left",
) {
  let size = style.size;
  while (size > 6.5 && measure(doc, text, { ...style, size }) > width)
    size -= 0.5;
  const w = measure(doc, text, { ...style, size });
  let cx =
    align === "right"
      ? x + width - w
      : align === "center"
        ? x + (width - w) / 2
        : x;
  doc.fillColor(style.color ?? ink.text).fontSize(size);
  for (const run of runs(text)) {
    doc.font(fontFor(run, style.bold));
    doc.text(run, cx, y, { lineBreak: false });
    cx += doc.widthOfString(run);
  }
}
/** Wrapped paragraph of mixed text; returns the y below it. */
function paragraph(
  doc: Doc,
  text: string,
  x: number,
  y: number,
  width: number,
  style: Style,
) {
  doc.fillColor(style.color ?? ink.text).fontSize(style.size);
  let bottom = y;
  text.split(/\r?\n/).forEach((row, index) => {
    const parts = runs(row || " ");
    parts.forEach((run, i) => {
      doc.font(fontFor(run, style.bold));
      const options = {
        width,
        continued: i < parts.length - 1,
        lineGap: 2,
      };
      if (i === 0) doc.text(run, x, index === 0 ? y : doc.y, options);
      else doc.text(run, options);
    });
    bottom = doc.y;
  });
  return bottom;
}
function paragraphHeight(doc: Doc, text: string, width: number, style: Style) {
  // Height of the widest-script rendering is close enough for layout decisions.
  doc.fontSize(style.size).font(fontFor(text, style.bold));
  return doc.heightOfString(text || " ", { width, lineGap: 2 });
}

export async function renderInvoicePdf(data: InvoiceLayout) {
  const doc = new PDFDocument({
    size: "A4",
    margin: 0,
    bufferPages: true,
    info: {
      Title: `${data.labels.title} ${data.number}`,
      Author: data.seller.name,
      Subject: data.reference,
    },
  });
  doc.registerFont("Latin", resolve(fontDir + "NotoSans-Regular.ttf"));
  doc.registerFont("LatinBold", resolve(fontDir + "NotoSans-Bold.ttf"));
  doc.registerFont(
    "Georgian",
    resolve(fontDir + "NotoSansGeorgian-Regular.ttf"),
  );
  doc.registerFont(
    "GeorgianBold",
    resolve(fontDir + "NotoSansGeorgian-Bold.ttf"),
  );
  const chunks: Buffer[] = [],
    done = new Promise<Buffer>((res, rej) => {
      doc.on("data", (b) => chunks.push(b));
      doc.on("end", () => res(Buffer.concat(chunks)));
      doc.on("error", rej);
    });
  const W = doc.page.width,
    H = doc.page.height,
    M = 44,
    inner = W - M * 2,
    L = data.labels;

  // Header band: brand on the left, document title and number on the right.
  doc.rect(0, 0, W, 112).fill(ink.navy);
  doc.rect(0, 112, W, 4).fill(ink.orange);
  doc.roundedRect(M, 34, 40, 40, 8).lineWidth(2).stroke(ink.accent);
  line(
    doc,
    "GD",
    M,
    44,
    40,
    { size: 15, bold: true, color: ink.accent },
    "center",
  );
  line(doc, "GATDISPECH", M + 52, 36, 200, {
    size: 19,
    bold: true,
    color: "#ffffff",
  });
  line(
    doc,
    ".GE",
    M + 52 + measure(doc, "GATDISPECH", { size: 19, bold: true }),
    36,
    60,
    { size: 19, bold: true, color: ink.accent },
  );
  line(doc, data.seller.name, M + 52, 62, 220, { size: 9, color: "#a9b6ca" });
  line(
    doc,
    caps(L.title),
    W - M - 240,
    30,
    240,
    { size: 24, bold: true, color: "#ffffff" },
    "right",
  );
  line(
    doc,
    data.number,
    W - M - 240,
    66,
    240,
    { size: 11, bold: true, color: ink.accent },
    "right",
  );

  // Seller and customer.
  let y = 144;
  const col = (inner - 24) / 2;
  const block = (x: number, title: string, name: string, rows: string[]) => {
    line(doc, caps(title), x, y, col, {
      size: 8,
      bold: true,
      color: ink.orange,
    });
    line(doc, name, x, y + 15, col, { size: 12, bold: true });
    let ry = y + 34;
    for (const row of rows.filter(Boolean)) {
      ry = paragraph(doc, row, x, ry, col, { size: 9, color: ink.muted }) + 1;
    }
    return ry;
  };
  const sellerBottom = block(M, L.from, data.seller.name, [
    data.seller.address,
    data.seller.registrationNumber
      ? `${L.registrationNumber}: ${data.seller.registrationNumber}`
      : "",
    `${data.seller.phone} · ${data.seller.email}`,
  ]);
  const customerBottom = block(M + col + 24, L.billTo, data.customer.name, [
    data.customer.phone,
    data.customer.email ?? "",
  ]);
  y = Math.max(sellerBottom, customerBottom) + 18;

  // Invoice facts strip.
  const facts: [string, string, { paid: boolean } | null][] = [
    [L.number, data.number, null],
    [L.issuedAt, data.issuedAt, null],
    [L.booking, data.reference, null],
    ...(data.payment
      ? [
          [L.payment, data.payment.label, data.payment] as [
            string,
            string,
            { paid: boolean },
          ],
        ]
      : []),
  ];
  doc.roundedRect(M, y, inner, 52, 8).fill(ink.soft);
  const factW = inner / facts.length;
  facts.forEach(([label, value, pill], i) => {
    const fx = M + factW * i + 14;
    if (i)
      doc
        .moveTo(M + factW * i, y + 12)
        .lineTo(M + factW * i, y + 40)
        .lineWidth(0.7)
        .stroke(ink.line);
    line(doc, label, fx, y + 11, factW - 24, { size: 8, color: ink.muted });
    if (pill) {
      const w = Math.min(
        factW - 28,
        measure(doc, value, { size: 9, bold: true }) + 16,
      );
      doc
        .roundedRect(fx, y + 25, w, 17, 8.5)
        .fill(pill.paid ? ink.goodBg : ink.warnBg);
      line(
        doc,
        value,
        fx,
        y + 28,
        w,
        { size: 9, bold: true, color: pill.paid ? ink.good : ink.warn },
        "center",
      );
    } else line(doc, value, fx, y + 26, factW - 24, { size: 10.5, bold: true });
  });
  y += 74;

  // Timeline built from the booking's status changes.
  const steps = data.timeline.filter((s) => s.date);
  if (steps.length) {
    line(doc, caps(L.timeline), M, y, inner, {
      size: 8,
      bold: true,
      color: ink.orange,
    });
    y += 22;
    const stepW = inner / steps.length;
    if (steps.length > 1)
      doc
        .moveTo(M + 6, y + 5)
        .lineTo(M + stepW * (steps.length - 1) + 6, y + 5)
        .lineWidth(2)
        .stroke(ink.line);
    steps.forEach((step, i) => {
      const sx = M + stepW * i;
      const last = i === steps.length - 1;
      doc.circle(sx + 6, y + 5, 6).fill("#ffffff");
      doc.circle(sx + 6, y + 5, 4.5).fill(last ? ink.orange : ink.navy);
      line(doc, step.label, sx, y + 17, stepW - 14, { size: 9, bold: true });
      line(doc, step.date!, sx, y + 31, stepW - 14, {
        size: 8.5,
        color: ink.muted,
      });
    });
    y += 64;
  }

  // Service table.
  const cols = [
    { label: L.description, w: inner * 0.34, align: "left" as const },
    { label: L.route, w: inner * 0.28, align: "left" as const },
    { label: L.serviceDate, w: inner * 0.2, align: "left" as const },
    { label: L.amount, w: inner * 0.18, align: "right" as const },
  ];
  doc.roundedRect(M, y, inner, 28, 6).fill(ink.header);
  doc.rect(M, y + 22, inner, 6).fill(ink.header);
  let cx = M;
  for (const c of cols) {
    line(
      doc,
      c.label,
      cx + 12,
      y + 9,
      c.w - 24,
      { size: 8.5, bold: true, color: "#ffffff" },
      c.align,
    );
    cx += c.w;
  }
  doc.rect(M, y + 28, inner, 2).fill(ink.accent);
  y += 30;
  const rowTop = y + 12;
  line(doc, data.service, M + 12, rowTop, cols[0].w - 24, {
    size: 10.5,
    bold: true,
  });
  if (data.vehicle)
    line(
      doc,
      `${L.vehicle}: ${data.vehicle}`,
      M + 12,
      rowTop + 16,
      cols[0].w - 24,
      { size: 8.5, color: ink.muted },
    );
  const rx = M + cols[0].w + 12,
    rw = cols[1].w - 40;
  doc
    .circle(rx + 4, rowTop + 7, 3.2)
    .lineWidth(1.4)
    .stroke(ink.orange);
  line(doc, data.route.from, rx + 14, rowTop, rw, { size: 9.5 });
  if (data.route.to) {
    doc
      .moveTo(rx + 4, rowTop + 11)
      .lineTo(rx + 4, rowTop + 19)
      .lineWidth(0.8)
      .stroke("#aebbd1");
    doc.rect(rx + 1, rowTop + 19.5, 6, 6).fill(ink.orange);
    line(doc, data.route.to, rx + 14, rowTop + 16, rw, { size: 9.5 });
  }
  line(
    doc,
    data.serviceDate,
    M + cols[0].w + cols[1].w + 12,
    rowTop,
    cols[2].w - 24,
    { size: 9.5 },
  );
  line(
    doc,
    data.amount,
    W - M - cols[3].w + 12,
    rowTop,
    cols[3].w - 24,
    { size: 10.5, bold: true },
    "right",
  );
  y = rowTop + (data.vehicle || data.route.to ? 32 : 18) + 14;
  doc
    .moveTo(M, y)
    .lineTo(W - M, y)
    .lineWidth(0.8)
    .stroke(ink.line);

  // Totals.
  y += 16;
  const tw = 230,
    tx = W - M - tw;
  line(doc, L.subtotal, tx + 14, y, 110, { size: 9.5, color: ink.muted });
  line(doc, data.amount, tx + 110, y, tw - 124, { size: 9.5 }, "right");
  y += 18;
  if (data.tax) {
    line(doc, data.tax, tx + 14, y, tw - 28, { size: 8.5, color: ink.muted });
    y += 18;
  }
  doc.roundedRect(tx, y, tw, 40, 8).fill(ink.navy);
  line(doc, L.totalDue, tx + 14, y + 14, 110, {
    size: 10,
    bold: true,
    color: "#ffffff",
  });
  line(
    doc,
    data.amount,
    tx + 110,
    y + 11,
    tw - 124,
    { size: 15, bold: true, color: ink.accent },
    "right",
  );
  y += 62;

  // Additional details written by the owner.
  if (data.note.trim()) {
    const text = data.note.trim(),
      h = paragraphHeight(doc, text, inner - 32, { size: 9.5 }) + 44;
    if (y + h > H - 110) {
      doc.addPage({ size: "A4", margin: 0 });
      y = 48;
    }
    doc.roundedRect(M, y, inner, h, 8).fill(ink.peach);
    doc.rect(M, y, 4, h).fill(ink.orange);
    line(doc, caps(L.note), M + 18, y + 14, inner - 32, {
      size: 8,
      bold: true,
      color: ink.orange,
    });
    paragraph(doc, text, M + 18, y + 30, inner - 36, { size: 9.5 });
  }

  // Footer on every page.
  const pages = doc.bufferedPageRange();
  for (let i = pages.start; i < pages.start + pages.count; i++) {
    doc.switchToPage(i);
    const fy = H - 74;
    doc
      .moveTo(M, fy)
      .lineTo(W - M, fy)
      .lineWidth(1.5)
      .stroke(ink.orange);
    line(doc, L.thanks, M, fy + 14, inner * 0.62, { size: 10, bold: true });
    line(
      doc,
      `${data.number} · ${L.page} ${i - pages.start + 1}/${pages.count}`,
      M + inner * 0.64,
      fy + 16,
      inner * 0.36,
      { size: 8, color: ink.muted },
      "right",
    );
    line(
      doc,
      `${L.questions} ${data.seller.phone} · ${data.seller.email}`,
      M,
      fy + 32,
      inner,
      { size: 8.5, color: ink.muted },
    );
  }
  doc.end();
  return done;
}
