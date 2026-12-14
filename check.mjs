import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({ viewport: { width: 360, height: 800 } });
  p.setDefaultTimeout(5000);
  p.on("pageerror", console.error);
  await p.goto(process.argv[2] || "http://localhost:4173");
  const click = (s) => p.getByText(s, { exact: true }).first().click();
  await click("Pengaturan");
  await p.locator("[name=app]").fill("Uji Kas");
  await click("Simpan pengaturan");
  await p.getByPlaceholder("Pilihan baru").fill("Cek kamar");
  await p.getByLabel("Tambah pilihan").click();
  await p.getByLabel("Ganti tema").click();
  await click("Ringkasan");
  await click("Catat transaksi");
  await click("Tukar");
  await p.locator("[name=cur]").selectOption("USD");
  await p.locator("[name=amount]").fill("100");
  await p.locator("dialog select").last().selectOption("EGP");
  await p.locator("[name=received]").fill("5100");
  await p.getByLabel("Pilih Keterangan").click();
  await click("Cek kamar");
  await click("Simpan transaksi");
  await click("Cek kamar");
  await p.locator("[name=received]").fill("5200");
  await click("Simpan transaksi");
  await p.getByText("+EGP 5.200").waitFor();
  await click("Pengaturan");
  const wait = p.waitForEvent("download");
  await click("Cadangkan");
  const dl = await wait;
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  await click("Pengaturan");
  await p
    .locator('[accept=".json"]')
    .setInputFiles({
      name: "copy.json",
      mimeType: "application/json",
      buffer: await (
        await import("node:fs/promises")
      ).readFile(await dl.path()),
    });
  await p.locator("dialog").getByText("Pulihkan").click();
  await p.waitForLoadState();
  p.on("requestfailed", (r) => console.log(r.url(), r.failure()));
  await p.getByText("+EGP 5.200").waitFor();
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  console.log(
    await p.evaluate(async () => [
      navigator.serviceWorker.controller?.scriptURL,
      await caches.keys(),
      !!(await caches.match("./index.html")),
    ]),
  );
  await p.context().setOffline(true);
  await p.reload();
  await p.getByText("+EGP 5.200").waitFor();
  assert.equal(await p.title(), "Uji Kas by MASIKI");
  assert(
    await p.evaluate(() =>
      document.documentElement.classList.contains("light"),
    ),
  );
  await click("Laporan");
  const file = p.waitForEvent("download");
  await click("PDF");
  await file;
  console.log(
    "Offline, tukar, edit, pilihan, identitas, tema, cadangan dan pemulihan OK",
  );
} finally {
  await b.close();
}
