import { codes, factor, value, fee } from "./cash";
import { Capacitor } from "@capacitor/core";
export async function save(blob, name) {
  if (Capacitor.isNativePlatform()) {
    const { Filesystem, Directory } = await import("@capacitor/filesystem");
    const { Share } = await import("@capacitor/share");
    const data = await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result.split(",")[1]);
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
    const { uri } = await Filesystem.writeFile({
      path: name,
      data,
      directory: Directory.Cache,
    });
    return Share.share({ files: [uri] });
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
export const headers = ["No", "Tanggal", "Keterangan", ...codes, ...codes];
export function table(list, r) {
  const vals = (k) => codes.map((c) => r[c][k] / factor(c));
  return [
    ["", "", "Saldo awal bersih", ...vals("open")],
    ...list.map((t, i) => [
      i + 1,
      t.date.split("-").reverse().join("/"),
      [
        t.desc,
        t.person,
        t.category,
        t.method,
        t.rate ? `Upah ${t.rate}%` : null,
      ]
        .filter(Boolean)
        .join(" · "),
      ...[1, -1].flatMap((sign) =>
        codes.map((c) =>
          sign * value(t, c) > 0 ? (sign * value(t, c)) / factor(c) : null,
        ),
      ),
    ]),
    ["", "", "TOTAL ARUS", ...vals("income"), ...vals("cost")],
    ["", "", "Saldo sebelum bagi hasil", ...vals("end")],
    ["", "", "Upah pengurus", ...vals("fee")],
    ["", "", "Saldo bersih homestay", ...vals("net")],
  ];
}
export async function download(kind, d, list, r) {
  const rows = table(list, r),
    period = r.USD.from + "  /  " + r.USD.to,
    title = d.business + "  |  " + d.name,
    name = "KasStay-" + r.USD.from + "_" + r.USD.to + "." + kind;
  if (kind === "xlsx") {
    const { default: Excel } = await import("exceljs");
    const book = new Excel.Workbook();
    book.creator = "MASIKI";
    const s = book.addWorksheet("Kas", {
      views: [{ state: "frozen", ySplit: 4 }],
      pageSetup: {
        orientation: "landscape",
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
        printTitlesRow: "1:4",
      },
    });
    [6, 16, 50, 19, 21, 18, 19, 21, 18, 17].forEach(
      (width, i) => (s.getColumn(i + 1).width = width),
    );
    s.addRows([
      [title],
      [period + "    |    by MASIKI"],
      ["", "", "", "DEBIT", "", "", "CREDIT", "", "", "Upah USD"],
      [...headers, "Per baris"],
      ...rows,
    ]);
    ["A1:J1", "A2:J2", "D3:F3", "G3:I3"].forEach((m) => s.mergeCells(m));
    const total = 6 + list.length;
    list.forEach((t, i) => (s.getCell("J" + (i + 6)).value = fee(t) / 100));
    function formula(col, n, formula) {
      const cell = s.getCell(col + n);
      cell.value = { formula, result: cell.value || 0 };
    }
    if (list.length) {
      for (const col of "DEFGHI")
        formula(col, total, `SUM(${col}6:${col}${total - 1})`);
      formula("F", total + 2, `SUM(J6:J${total - 1})`);
    }
    Array.from("DEF").forEach((col, i) => {
      formula(col, total + 1, `${col}5+${col}${total}-${"GHI"[i]}${total}`);
      formula(col, total + 3, `${col}${total + 1}-${col}${total + 2}`);
    });
    s.eachRow((row, n) => {
      row.height =
        n === 1
          ? 32
          : n > 5 && n < total
            ? 20 + 16 * Math.floor(String(row.getCell(3).value).length / 35)
            : 23;
      for (let i = 1; i <= 10; i++) {
        const c = row.getCell(i),
          dark = n <= 4 || n === total + 3;
        c.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: {
            argb:
              "FF" +
              (dark
                ? n >= 3 && n <= 4 && i >= 7
                  ? "864458"
                  : "12585B"
                : n >= total
                  ? "CFF3E9"
                  : n % 2
                    ? "EFF6F6"
                    : "FFFFFF"),
          },
        };
        c.font = {
          name: "Calibri",
          size: n === 1 ? 16 : 11,
          bold: dark || n >= total,
          color: { argb: dark ? "FFFFFFFF" : "FF153543" },
        };
        c.alignment = {
          vertical: "middle",
          wrapText: true,
          horizontal: n < 3 || i === 3 ? "left" : n < 5 ? "center" : "right",
        };
        if (i >= 4 && n >= 5)
          c.numFmt = [5, 8].includes(i) ? "#,##0" : "#,##0.00";
      }
    });
    return save(
      new Blob([await book.xlsx.writeBuffer()], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
      name,
    );
  }
  const { jsPDF } = await import("jspdf"),
    { autoTable } = await import("jspdf-autotable");
  const doc = new jsPDF("l", "mm", "a4");
  doc
    .setTextColor("#12464b")
    .setFontSize(16)
    .text(title.slice(0, 68), d.logo ? 29 : 12, 16);
  if (d.logo) doc.addImage(d.logo, "PNG", 12, 6, 13, 13);
  doc.setFontSize(10).text("Laporan kas   /   " + period, 12, 24);
  autoTable(doc, {
    startY: 30,
    margin: { left: 12, right: 12, bottom: 15 },
    head: [
      [
        "",
        "",
        "",
        { content: "DEBIT", colSpan: 3 },
        { content: "CREDIT", colSpan: 3 },
      ],
      headers,
    ],
    body: rows.map((row) =>
      row.map((v, i) =>
        i >= 3 && v != null ? v.toLocaleString("id-ID") : (v ?? ""),
      ),
    ),
    styles: { fontSize: 8, cellPadding: 2.2, halign: "right" },
    columnStyles: {
      0: { cellWidth: 10 },
      1: { cellWidth: 24 },
      2: { halign: "left", cellWidth: 68 },
      ...Object.fromEntries(
        [3, 4, 5, 6, 7, 8].map((i) => [i, { cellWidth: 28.5 }]),
      ),
    },
    rowPageBreak: "avoid",
    headStyles: { fillColor: "#135358" },
    didParseCell: (x) => {
      if (x.section === "head" && x.column.index >= 6)
        x.cell.styles.fillColor = "#87495a";
      if (x.section === "body" && x.row.index >= rows.length - 4)
        Object.assign(x.cell.styles, {
          fillColor: "#d5f4ea",
          fontStyle: "bold",
        });
    },
    didDrawPage: (x) =>
      doc.setFontSize(8).text("by MASIKI    /    " + x.pageNumber, 12, 204),
  });
  return save(doc.output("blob"), name);
}
