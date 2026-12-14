import http from "node:http";
import fs from "node:fs";
import { execFile } from "node:child_process";
import path from "node:path";
const types = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
  ".html": "text/html",
};
const server = http.createServer((req, res) => {
  const p = new URL(req.url, "http://localhost").pathname;
  const f = "dist" + (p === "/" ? "/index.html" : p);
  if (
    !/^dist\/(assets\/)?[\w.-]+$/.test(f) ||
    !types[path.extname(f)] ||
    !fs.existsSync(f)
  ) {
    res.writeHead(404);
    return res.end();
  }
  res.setHeader("Content-Type", types[path.extname(f)]);
  res.setHeader("Cache-Control", "no-cache");
  fs.createReadStream(f).pipe(res);
});
server.on("error", () =>
  console.error("Port 4188 tidak tersedia. Tutup sesi sebelumnya."),
);
server.listen(4188, "127.0.0.1", () => {
  const url = "http://127.0.0.1:4188/";
  console.log(url, " - Tekan Ctrl+C untuk selesai.");
  if (process.platform === "win32" && !process.argv.includes("--silent"))
    execFile("explorer.exe", [url]);
});
