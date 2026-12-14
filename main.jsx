import React, { useState as S, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Sun,
  Moon,
  LayoutGrid,
  ArrowLeftRight,
  FileChartColumn,
  Settings2,
  Plus,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  FileSpreadsheet,
  FileText,
  Printer,
  ReceiptText,
} from "lucide-react";
import "@fontsource-variable/manrope/index.css";
import "./style.css";
import { Entry, Sheet, Settings } from "./forms";
import { valid, codes, fmt, report } from "./cash";
import { defaults as generic } from "./defaults";
const defaults =
  import.meta.glob("./KasStay-Privat.json", { eager: true, import: "default" })[
    "./KasStay-Privat.json"
  ] || generic;
import { table, headers, download } from "./exports";
import { Capacitor } from "@capacitor/core";
const key = "kasstay:1:" + new URL(".", location.href).pathname;
const day = (x) =>
  new Date(x - x.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const date = (x) =>
  new Date(x + "T12:00:00").toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
function month(x, n = 0) {
  const dt = new Date(x + "T12:00:00"),
    m = dt.getMonth() + n,
    y = dt.getFullYear();
  return [day(new Date(y, m, 1)), day(new Date(y, m + 1, 0))];
}
const labels = ["Ringkasan", "Transaksi", "Laporan", "Pengaturan"];
function Chart({ r, c }) {
  const [pick, P] = S(null);
  const buckets = Array.from({ length: 6 }, () => [0, 0]);
  const days = (Date.parse(r.to) - Date.parse(r.from)) / 86400000 + 1;
  for (const t of r.rows)
    buckets[
      Math.floor(
        (((Date.parse(t.date) - Date.parse(r.from)) / 86400000) * 6) / days,
      )
    ][t.amount > 0 ? 0 : 1] += Math.abs(t.amount);
  const max = Math.max(1, ...buckets.flat());
  const start = (i) =>
    new Date(Date.parse(r.from) + Math.ceil((i * days) / 6) * 86400000)
      .toISOString()
      .slice(0, 10);
  return (
    <section>
      <div className="line">
        <h2>Arus kas</h2>
        <small>{c}</small>
      </div>
      <div className="bars">
        {buckets.map((b, i) => (
          <button
            aria-label={"Arus mulai " + start(i)}
            className={pick === i ? "chosen" : ""}
            key={i}
            onClick={() => P(i === pick ? null : i)}
          >
            {b.map((x, j) => (
              <i
                key={j}
                style={{ height: Math.max(3, (x / max) * 100) + "%" }}
              />
            ))}
            <small>{start(i).slice(8)}</small>
          </button>
        ))}
      </div>
      <p>
        {pick === null
          ? date(r.from) + " – " + date(r.to)
          : date(start(pick)) +
            " · +" +
            fmt(buckets[pick][0], c) +
            " / −" +
            fmt(buckets[pick][1], c)}
      </p>
    </section>
  );
}
function App({ initial, raw }) {
  const [d, D] = S(initial),
    last = useRef(raw),
    [page, go] = S(0),
    [entry, setEntry] = S(null),
    [confirm, Q] = S(null),
    [range, setRange] = S(month(day(new Date()))),
    [c, C] = S("EGP"),
    [q, search] = S(""),
    [type, F] = S("Semua"),
    [busy, B] = S(false),
    [toast, N] = S(""),
    timer = useRef();
  const today = day(new Date()),
    [from, to] = range;
  useEffect(() => {
    document.documentElement.className = d.light ? "light" : "";
    document.title = d.name + " by MASIKI";
    document.querySelector("link[rel=icon]").href = d.logo || "./icon.png";
  }, [d]);
  function notify(x) {
    N(x);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => N(""), 3200);
  }
  function update(change) {
    const next = { ...d, ...change };
    try {
      if (last.current !== localStorage.getItem(key)) {
        notify("Tab lain menyimpan perubahan. Muat ulang.");
        return false;
      }
      if (!valid(next)) throw Error();
      const json = JSON.stringify(next);
      localStorage.setItem(key, json);
      last.current = json;
    } catch {
      notify("Tidak tersimpan. Periksa isian atau ruang browser.");
      return false;
    }
    D(next);
    notify("Tersimpan di perangkat");
    return true;
  }
  function ask(title, action, label = "Ya, hapus") {
    Q({ title, action, label });
  }
  const reports = report(d.data, from, to),
    r = reports[c],
    list = d.data
      .filter((t) => t.date >= from && t.date <= to)
      .sort((a, b) => a.date.localeCompare(b.date));
  const visible = [...list]
    .reverse()
    .filter(
      (t) =>
        page === 0 ||
        ([t.desc, t.category, t.person, t.method, t.cur, t.target]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()) &&
          (type === "Semua" ||
            type === (t.target ? "Tukar" : t.amount > 0 ? "Masuk" : "Keluar"))),
    )
    .slice(0, page ? undefined : 5);
  const move = (n) => {
    const m = month(from, n);
    if (m[0] >= "1900" && m[1] <= "9999-12-31") setRange(m);
  };
  async function output(k) {
    B(true);
    try {
      await download(k, d, list, reports);
    } catch (e) {
      console.error(e);
      notify("Ekspor tidak selesai. Coba lagi.");
    } finally {
      B(false);
    }
  }
  return (
    <>
      <header>
        <div className="line wrap">
          <div className="flex">
            <img src={d.logo || "./icon.png"} />
            <div>
              <strong>{d.name}</strong>
              <small>by MASIKI</small>
            </div>
          </div>
          <nav>
            {[LayoutGrid, ArrowLeftRight, FileChartColumn, Settings2].map(
              (Icon, i) => (
                <button
                  key={i}
                  className={page === i ? "on" : ""}
                  onClick={() => {
                    go(i);
                    window.scrollTo(0, 0);
                  }}
                >
                  <Icon />
                  {labels[i]}
                </button>
              ),
            )}
          </nav>
          <button
            aria-label="Ganti tema"
            onClick={() => update({ light: !d.light })}
          >
            {d.light ? <Moon /> : <Sun />}
          </button>
        </div>
      </header>
      <main className="wrap" key={page}>
        <div className="line heading">
          <div>
            <small>{d.business}</small>
            <h1>{labels[page]}</h1>
          </div>
          {page < 3 && (
            <div className="flex actions">
              <div className="flex period">
                <button aria-label="Sebelumnya" onClick={() => move(-1)}>
                  <ChevronLeft />
                </button>
                <label>
                  <CalendarDays />
                  {new Date(from + "T12:00").toLocaleDateString("id-ID", {
                    month: "long",
                    year: "numeric",
                  })}
                  <input
                    aria-label="Periode"
                    type="month"
                    min="1900-01"
                    max="9999-12"
                    value={from.slice(0, 7)}
                    onChange={(e) => {
                      if (e.target.value && e.target.validity.valid)
                        setRange(month(e.target.value + "-01"));
                    }}
                  />
                </label>
                <button aria-label="Berikutnya" onClick={() => move(1)}>
                  <ChevronRight />
                </button>
              </div>
              <button className="primary" onClick={() => setEntry({})}>
                <Plus />
                Catat transaksi
              </button>
            </div>
          )}
        </div>
        {page === 0 && (
          <>
            <div className="cards">
              {codes.map((x) => (
                <button
                  key={x}
                  className={"card " + (c === x ? "active" : "")}
                  onClick={() => C(x)}
                >
                  <span className="flex">
                    <Wallet />
                    {x}
                  </span>
                  <strong>{fmt(reports[x].net, x).slice(4)}</strong>
                  <small>Saldo bersih</small>
                </button>
              ))}
            </div>
            <div className="grid">
              <Chart key={c + from} r={r} c={c} />
              <section>
                <div className="line">
                  <h2>Rincian saldo</h2>
                  <b>{c}</b>
                </div>
                {[
                  ["Saldo awal", r.open],
                  ["Pemasukan", r.income],
                  ["Pengeluaran", r.cost],
                  ["Upah pengurus", r.fee],
                  ["Saldo bersih", r.net],
                ].map(([label, n], i) => (
                  <div
                    key={label}
                    className={"line stat " + ["", "green", "red", "", ""][i]}
                  >
                    <span className="flex">
                      {i === 1 ? (
                        <ArrowDownLeft />
                      ) : i === 2 ? (
                        <ArrowUpRight />
                      ) : null}
                      {label}
                    </span>
                    <b>{fmt(n, c)}</b>
                  </div>
                ))}
              </section>
            </div>
          </>
        )}
        {page <= 1 && (
          <section>
            <div className="line">
              <h2>
                {page ? visible.length + " catatan" : "Transaksi terbaru"}
              </h2>
              {!page && (
                <button
                  onClick={() => {
                    search("");
                    F("Semua");
                    go(1);
                  }}
                >
                  Lihat semua
                  <ChevronRight />
                </button>
              )}
            </div>
            {page === 1 && (
              <div className="pair">
                <input
                  type="search"
                  placeholder="Cari nama, catatan, mata uang"
                  value={q}
                  onChange={(e) => search(e.target.value)}
                />
                <select
                  aria-label="Jenis"
                  value={type}
                  onChange={(e) => F(e.target.value)}
                >
                  {["Semua", "Masuk", "Keluar", "Tukar"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </div>
            )}
            {visible.map((t) => (
              <button
                key={t.id}
                className="line row"
                onClick={() => setEntry(t)}
              >
                <div className="flex">
                  {t.target ? (
                    <ArrowLeftRight />
                  ) : t.amount > 0 ? (
                    <ArrowDownLeft className="green" />
                  ) : (
                    <ArrowUpRight className="red" />
                  )}
                  <div>
                    <b>{t.desc}</b>
                    <small>
                      {[date(t.date), t.person, t.category, t.method]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                  </div>
                </div>
                <div className={t.amount > 0 ? "green" : "red"}>
                  {t.amount > 0 ? "+" : "−"}
                  {fmt(Math.abs(t.amount), t.cur)}
                  {t.target && (
                    <small className="green">
                      +{fmt(t.received, t.target)}
                    </small>
                  )}
                </div>
              </button>
            ))}
            {!visible.length && (
              <div className="empty">
                <ReceiptText />
                <h2>
                  {list.length ? "Tidak ada yang cocok" : "Belum ada transaksi"}
                </h2>
                <p>
                  {list.length
                    ? "Coba ubah pencarian atau filter."
                    : "Catat saldo awal atau transaksi pertama untuk bulan ini."}
                </p>
                <button
                  onClick={() =>
                    list.length ? (search(""), F("Semua")) : setEntry({})
                  }
                >
                  {list.length ? "Atur ulang" : "Tambah catatan"}
                </button>
              </div>
            )}
          </section>
        )}
        {page === 2 && (
          <section className="paper">
            <h2>{d.business} · Laporan kas</h2>
            <p>
              {date(from)} – {date(to)} · {list.length} transaksi · by MASIKI
            </p>
            <div className="flex controls">
              <button disabled={busy} onClick={() => output("xlsx")}>
                <FileSpreadsheet />
                Excel
              </button>
              <button disabled={busy} onClick={() => output("pdf")}>
                <FileText />
                PDF
              </button>
              {!Capacitor.isNativePlatform() && (
                <button onClick={() => window.print()}>
                  <Printer />
                  Cetak
                </button>
              )}
              {busy && "Menyiapkan…"}
            </div>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th colSpan="3" />
                    <th colSpan="3">Debit</th>
                    <th colSpan="3">Credit</th>
                  </tr>
                  <tr>
                    {headers.map((x, i) => (
                      <th key={i}>{x}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table(list, reports).map((row, i) => (
                    <tr key={i}>
                      {Array.from({ length: 9 }, (_, j) => (
                        <td key={j}>
                          {typeof row[j] === "number"
                            ? row[j].toLocaleString("id-ID")
                            : row[j]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              Saldo awal sudah dikurangi upah sebelumnya. Tukar uang dicatat di
              kedua mata uang. Upah hanya dihitung pada pemasukan tamu USD yang
              ditandai.
            </p>
          </section>
        )}
        {page === 3 && <Settings {...{ d, update, ask, notify, today }} />}
        <footer>{d.name} by MASIKI · Data lokal</footer>
      </main>
      {entry && (
        <Entry
          d={d}
          t={entry}
          today={today >= from && today <= to ? today : from}
          close={() => setEntry(null)}
          commit={(t) => {
            if (
              !update({
                data: entry.id
                  ? d.data.map((x) => (x.id === t.id ? t : x))
                  : [...d.data, t],
              })
            )
              return false;
            setRange(month(t.date));
            setEntry(null);
            C(t.cur);
            search("");
            F("Semua");
            return true;
          }}
          remove={() =>
            ask("Hapus transaksi ini?", () => {
              if (update({ data: d.data.filter((x) => x.id !== entry.id) }))
                setEntry(null);
            })
          }
        />
      )}
      {confirm && (
        <Sheet title={confirm.title} close={() => Q(null)}>
          <div className="line">
            <button onClick={() => Q(null)}>Batal</button>
            <button
              className="red"
              onClick={() => {
                Q(null);
                confirm.action();
              }}
            >
              {confirm.label}
            </button>
          </div>
        </Sheet>
      )}
      {toast && <output role="status">{toast}</output>}
    </>
  );
}
try {
  const raw = localStorage.getItem(key),
    initial = raw ? JSON.parse(raw) : defaults;
  if (!valid(initial)) throw Error();
  createRoot(document.getElementById("root")).render(
    <App initial={initial} raw={raw} />,
  );
} catch {
  document.getElementById("root").textContent =
    "Penyimpanan tidak tersedia atau data rusak. Jangan hapus data situs. Periksa izin penyimpanan.";
}
if (
  import.meta.env.PROD &&
  !Capacitor.isNativePlatform() &&
  "serviceWorker" in navigator
)
  navigator.serviceWorker.register("./sw.js").catch(console.warn);
