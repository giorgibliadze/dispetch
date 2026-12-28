import type ExcelJS from "exceljs";

/**
 * GATDISPECH look for every Excel export: navy title band, branded header row,
 * filter buttons, light zebra rows and status colours taken from the site's tags.
 * Works for both in-memory workbooks and the streaming WorkbookWriter (rows are
 * committed in order; filters and conditional formats are written at sheet commit).
 */
const color = {
  navy: "FF0E1B2F",
  header: "FF1C2D43",
  accent: "FFFF9C42",
  orange: "FFD75A13",
  text: "FF17253B",
  subtle: "FFA9B6CA",
  line: "FFE1E6EE",
  zebra: "FFF6F8FB",
};
const tones = {
  good: { fill: "FFE4F6E9", font: "FF247743" },
  warn: { fill: "FFFFF1CE", font: "FF9B650A" },
  bad: { fill: "FFFCE8EA", font: "FFA33C45" },
  info: { fill: "FFE7EFFF", font: "FF295CBD" },
};
/** Excel compares text case-insensitively, so "active" matches ACTIVE too. */
const statusTone: Record<string, keyof typeof tones> = {
  COMPLETED: "good",
  PAID: "good",
  APPROVED: "good",
  ACTIVE: "good",
  REVENUE: "good",
  IN_PROGRESS: "info",
  PENDING: "warn",
  UNPAID: "warn",
  INACTIVE: "warn",
  CANCELLED: "bad",
  REJECTED: "bad",
  SUSPENDED: "bad",
  DELETED: "bad",
};

export type XlsxKind =
  | "text"
  | "id"
  | "date"
  | "datetime"
  | "money"
  | "count"
  | "status"
  | "flag"
  | "center";
export type XlsxColumn = { header: string; kind?: XlsxKind; width?: number };

/** Title band rows 1–2, header row 3, data from row 4. */
export const XLSX_HEADER_ROW = 3;
export const XLSX_MAX_ROWS = 1048576;

const numFmt: Partial<Record<XlsxKind, string>> = {
  date: "yyyy-mm-dd",
  datetime: "yyyy-mm-dd hh:mm",
  money: "#,##0.00",
  count: "#,##0",
};
const widths: Record<XlsxKind, number> = {
  text: 22,
  id: 18,
  date: 13,
  datetime: 17,
  money: 13,
  count: 11,
  status: 15,
  flag: 11,
  center: 11,
};
function horizontal(kind: XlsxKind) {
  return kind === "money" || kind === "count"
    ? "right"
    : kind === "text" || kind === "id"
      ? "left"
      : "center";
}
const FONT = { name: "Calibri", family: 2 } as const;
function solid(argb: string): ExcelJS.Fill {
  return { type: "pattern", pattern: "solid", fgColor: { argb } };
}
function columnLetter(index: number) {
  let n = index,
    s = "";
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}
function exportedAt() {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tbilisi",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date());
}

/** A new worksheet with the branded title band (rows 1–2) and column formats. */
export function brandedSheet(
  workbook: ExcelJS.Workbook,
  name: string,
  title: string,
  columns: XlsxColumn[],
  note?: string,
) {
  const sheet = workbook.addWorksheet(name, {
    views: [{ state: "frozen", ySplit: XLSX_HEADER_ROW, showGridLines: false }],
    properties: { tabColor: { argb: color.orange } },
    pageSetup: {
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      printTitlesRow: `1:${XLSX_HEADER_ROW}`,
    },
  });
  sheet.columns = columns.map(({ kind = "text", width }) => ({
    width: width ?? widths[kind],
    style: {
      font: { ...FONT, size: 10, color: { argb: color.text } },
      alignment: {
        vertical: "middle",
        horizontal: horizontal(kind),
        ...(kind === "text" ? { wrapText: false } : {}),
      },
      ...(numFmt[kind] ? { numFmt: numFmt[kind] } : {}),
    },
  }));
  const last = columns.length;
  const band = (
    row: ExcelJS.Row,
    height: number,
    value: ExcelJS.CellValue,
    font: Partial<ExcelJS.Font>,
  ) => {
    row.height = height;
    for (let c = 1; c <= last; c++) {
      const cell = row.getCell(c);
      cell.fill = solid(color.navy);
      cell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
      cell.font = font;
    }
    row.getCell(1).value = value;
    if (last > 1) sheet.mergeCells(row.number, 1, row.number, last);
    row.commit();
  };
  band(
    sheet.getRow(1),
    32,
    {
      richText: [
        {
          text: "GATDISPECH",
          font: { ...FONT, bold: true, size: 15, color: { argb: "FFFFFFFF" } },
        },
        {
          text: ".GE",
          font: {
            ...FONT,
            bold: true,
            size: 15,
            color: { argb: color.accent },
          },
        },
        {
          text: "   " + title,
          font: { ...FONT, size: 13, color: { argb: "FFFFFFFF" } },
        },
      ],
    },
    { ...FONT, size: 13, color: { argb: "FFFFFFFF" } },
  );
  band(
    sheet.getRow(2),
    20,
    ["Exported " + exportedAt() + " (Tbilisi)", note]
      .filter(Boolean)
      .join("  ·  "),
    { ...FONT, size: 9, color: { argb: color.subtle } },
  );
  return sheet;
}

/** Styles the header row (row 3): white on navy with the orange underline. */
function styleHeader(sheet: ExcelJS.Worksheet, columns: XlsxColumn[]) {
  const row = sheet.getRow(XLSX_HEADER_ROW);
  row.height = 26;
  columns.forEach(({ kind = "text" }, index) => {
    const cell = row.getCell(index + 1);
    cell.fill = solid(color.header);
    cell.font = { ...FONT, bold: true, size: 10, color: { argb: "FFFFFFFF" } };
    cell.alignment = {
      vertical: "middle",
      horizontal: horizontal(kind),
      wrapText: true,
    };
    cell.border = {
      bottom: { style: "medium", color: { argb: color.accent } },
    };
  });
  return row;
}

/** Streaming sheets: writes the header row; data rows follow with addRow(...).commit(). */
export function writeHeader(sheet: ExcelJS.Worksheet, columns: XlsxColumn[]) {
  sheet.getRow(XLSX_HEADER_ROW).values = columns.map((c) => c.header);
  styleHeader(sheet, columns).commit();
}

/**
 * Zebra rows, row separators and status colours over the data, plus filter buttons
 * (unless the data is an Excel table, which has its own). Call before committing.
 */
export function finishSheet(
  sheet: ExcelJS.Worksheet,
  columns: XlsxColumn[],
  lastRow: number,
  filters = true,
) {
  const end = columnLetter(columns.length),
    first = XLSX_HEADER_ROW + 1;
  if (filters)
    sheet.autoFilter = {
      from: { row: XLSX_HEADER_ROW, column: 1 },
      to: { row: Math.max(lastRow, XLSX_HEADER_ROW), column: columns.length },
    };
  if (lastRow < first) return;
  let priority = 1;
  columns.forEach(({ kind }, index) => {
    if (kind !== "status") return;
    const col = columnLetter(index + 1);
    sheet.addConditionalFormatting({
      ref: `${col}${first}:${col}${lastRow}`,
      rules: Object.entries(statusTone).map(([value, tone]) => ({
        type: "cellIs",
        operator: "equal",
        formulae: [`"${value}"`],
        priority: priority++,
        style: {
          font: { bold: true, color: { argb: tones[tone].font } },
          fill: {
            type: "pattern",
            pattern: "solid",
            bgColor: { argb: tones[tone].fill },
          },
        },
      })),
    });
  });
  sheet.addConditionalFormatting({
    ref: `A${first}:${end}${lastRow}`,
    rules: [
      {
        type: "expression",
        formulae: ["MOD(ROW(),2)=0"],
        priority: priority++,
        style: {
          fill: {
            type: "pattern",
            pattern: "solid",
            bgColor: { argb: color.zebra },
          },
        },
      },
      {
        type: "expression",
        formulae: ["TRUE"],
        priority: priority++,
        style: {
          border: { bottom: { style: "thin", color: { argb: color.line } } },
        },
      },
    ],
  });
}

/**
 * In-memory export as a real Excel table (filter and sort buttons, structured
 * references) under the branded title band. `totals` adds a SUM row for money columns.
 */
export function tableSheet(
  workbook: ExcelJS.Workbook,
  name: string,
  title: string,
  columns: XlsxColumn[],
  rows: ExcelJS.CellValue[][],
  totals = false,
) {
  const sheet = brandedSheet(
    workbook,
    name,
    title,
    columns,
    rows.length + (rows.length === 1 ? " row" : " rows"),
  );
  if (!rows.length) {
    // Excel rejects a table without data rows: keep the same look with plain filters.
    writeHeader(sheet, columns);
    finishSheet(sheet, columns, XLSX_HEADER_ROW);
    return sheet;
  }
  const withTotals = totals && columns.some((c) => c.kind === "money");
  sheet.addTable({
    name: name.replace(/[^A-Za-z0-9_]/g, "_").replace(/^([^A-Za-z_])/, "_$1"),
    ref: `A${XLSX_HEADER_ROW}`,
    headerRow: true,
    totalsRow: withTotals,
    style: { theme: "TableStyleLight1", showRowStripes: false },
    columns: columns.map((c, index) => ({
      name: c.header,
      filterButton: true,
      ...(withTotals
        ? c.kind === "money"
          ? { totalsRowFunction: "sum" as const }
          : index === 0
            ? { totalsRowLabel: "Total" }
            : {}
        : {}),
    })),
    rows,
  });
  styleHeader(sheet, columns);
  const lastData = XLSX_HEADER_ROW + rows.length;
  if (withTotals) {
    const row = sheet.getRow(lastData + 1);
    row.height = 22;
    columns.forEach(({ kind = "text" }, index) => {
      const cell = row.getCell(index + 1);
      cell.fill = solid("FFFFF3E8");
      cell.font = {
        ...FONT,
        bold: true,
        size: 10,
        color: { argb: color.text },
      };
      cell.border = { top: { style: "medium", color: { argb: color.orange } } };
      if (numFmt[kind]) cell.numFmt = numFmt[kind]!;
    });
    workbook.calcProperties.fullCalcOnLoad = true;
  }
  finishSheet(sheet, columns, lastData, false);
  return sheet;
}
