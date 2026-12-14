import { chromium } from "playwright";
import assert from "node:assert/strict";
import Excel from "exceljs";
import fs from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 375, height: 812 } });
  p.setDefaultTimeout(4000);
  const errors = [];
  p.on("pageerror", (e) => {
    console.error(e);
    errors.push(e);
  });
  await p.goto(process.argv[2] || "http://localhost:4173");
  const click = (s) => p.getByText(s, { exact: true }).first().click();
  const check = async () =>
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  await check();
  await click("Catat transaksi");
  await p.locator("[name=cur]").selectOption("USD");
  await p.locator("[name=amount]").fill("400");
  await p.locator("[name=desc]").fill("Sewa uji");
  await p.locator("[name=guest]").check();
  await click("Simpan transaksi");
  await click("Laporan");
  await p.reload();
  await click("Laporan");
  await p.getByText("Sewa uji", { exact: false }).first().waitFor();
  await check();
  for (const ext of ["Excel", "PDF"]) {
    const wait = p.waitForEvent("download", { timeout: 12000 });
    await click(ext);
    const f = await (await wait).path();
    if (ext === "Excel") {
      const b = new Excel.Workbook();
      await b.xlsx.readFile(f);
      assert.equal(b.worksheets[0].getCell("F10").result, 240);
    } else
      assert.equal((await fs.readFile(f)).subarray(0, 4).toString(), "%PDF");
    console.log(ext, "OK");
  }
  await p.setViewportSize({ width: 1366, height: 900 });
  await click("Transaksi");
  await click("Sewa uji");
  await click("Hapus");
  await click("Ya, hapus");
  await p.getByText("Belum ada transaksi").waitFor();
  await check();
  assert.equal(errors.length, 0);
  console.log("CRUD, saldo, muat ulang, lebar layar OK");
} finally {
  await browser.close();
}
