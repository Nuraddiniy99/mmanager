import React, { useState as state, useEffect, useRef } from "react";
import { X, Plus, Trash2, ChevronDown, Download, Upload } from "lucide-react";
import { codes, fmt, factor, valid } from "./cash";
import { save } from "./exports";
const fields = {
  desc: "Keterangan",
  person: "Nama / pihak",
  category: "Kategori",
  method: "Pembayaran",
};
export function Sheet({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close}>
      <div className="line">
        <h2>{title}</h2>
        <button aria-label="Tutup" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function Combo({ k, options, initial }) {
  const [v, set] = state(initial || ""),
    [open, toggle] = state(false);
  return (
    <div
      className="combo"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) toggle(false);
      }}
    >
      <label>
        {fields[k]}
        <input
          autoComplete="off"
          name={k}
          value={v}
          maxLength={130}
          required={k === "desc"}
          placeholder="Pilih atau ketik"
          onChange={(e) => {
            set(e.target.value);
            toggle(true);
          }}
        />
      </label>
      <button
        aria-label={"Pilih " + fields[k]}
        type="button"
        onClick={() => toggle(!open)}
      >
        <ChevronDown />
      </button>
      {open && (
        <aside>
          {options
            .filter(
              (x) =>
                x === v ||
                (!options.some((y) => y === v) &&
                  x.toLowerCase().includes(v.toLowerCase())) ||
                options.includes(v),
            )
            .map((x) => (
              <button
                type="button"
                key={x}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  set(x);
                  toggle(false);
                }}
              >
                {x}
              </button>
            ))}
          <small>Ketik langsung untuk isian lain.</small>
        </aside>
      )}
    </div>
  );
}
export function Entry({ d, t, commit, close, today, remove }) {
  const [mode, M] = state(t.target ? 2 : t.amount < 0 ? 1 : 0),
    [cur, C] = state(t.cur || "EGP"),
    [target, T] = state(t.target || codes.find((x) => x !== cur)),
    [guest, G] = state(!!t.guest),
    [error, E] = state(""),
    [a, A] = state(t.amount ? String(Math.abs(t.amount) / factor(cur)) : ""),
    [rate, R] = state(t.guest ? t.rate : d.rate);
  const share = mode === 0 && cur === "USD" && guest;
  function num(x, c) {
    return (c === "IDR" ? /^\d+$/ : /^\d+([.,]\d{1,2})?$/).test(x)
      ? Math.round(Number(x.replace(",", ".")) * factor(c))
      : 0;
  }
  function submit(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const item = {
      id: t.id || crypto.randomUUID(),
      date: f.date,
      cur,
      amount: num(a, cur) * (mode === 0 ? 1 : -1),
      guest: share,
      rate: share ? +rate : 0,
      ...(mode === 2 ? { target, received: num(f.received, target) } : {}),
    };
    for (const k in fields) item[k] = f[k].trim();
    if (!item.desc || !item.amount || (mode === 2 && !item.received))
      return E(
        "Isi keterangan dan nominal positif tanpa pemisah ribuan. IDR harus bulat.",
      );
    if (!commit(item))
      E(
        "Tidak tersimpan. Periksa batas nominal, kapasitas atau muat ulang tab.",
      );
  }
  return (
    <Sheet close={close} title={t.id ? "Edit transaksi" : "Transaksi baru"}>
      <form onSubmit={submit}>
        <div className="tabs">
          {["Masuk", "Keluar", "Tukar"].map((v, i) => (
            <button
              key={v}
              type="button"
              className={mode === i ? "on" : ""}
              onClick={() => M(i)}
            >
              {v}
            </button>
          ))}
        </div>
        <label>
          Tanggal
          <input
            name="date"
            type="date"
            required
            min="1900-01-01"
            max="9999-12-31"
            defaultValue={t.date || today}
          />
        </label>
        <div className="pair">
          <label>
            Mata uang
            <select
              name="cur"
              value={cur}
              onChange={(e) => {
                if (e.target.value === target) T(cur);
                C(e.target.value);
              }}
            >
              {codes.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            {mode === 2 ? "Dikeluarkan" : "Nominal"}
            <input
              name="amount"
              inputMode="decimal"
              placeholder="0"
              required
              value={a}
              onChange={(e) => A(e.target.value)}
            />
          </label>
        </div>
        <small>{fmt(num(a, cur), cur)} · Tanpa pemisah ribuan</small>
        {mode === 2 && (
          <div className="pair">
            <label>
              Tujuan
              <select value={target} onChange={(e) => T(e.target.value)}>
                {codes
                  .filter((x) => x !== cur)
                  .map((x) => (
                    <option key={x}>{x}</option>
                  ))}
              </select>
            </label>
            <label>
              Diterima
              <input
                name="received"
                inputMode="decimal"
                required
                defaultValue={t.received ? t.received / factor(target) : ""}
              />
            </label>
          </div>
        )}
        {mode === 0 && cur === "USD" && (
          <>
            <label className="flex">
              <input
                name="guest"
                type="checkbox"
                checked={guest}
                onChange={(e) => G(e.target.checked)}
              />
              Pemasukan tamu USD
            </label>
            {guest && (
              <label>
                Upah (%) · {fmt(Math.round((num(a, cur) * rate) / 100), cur)}
                <input
                  required
                  type="number"
                  min="0"
                  max="100"
                  value={rate}
                  onChange={(e) => R(e.target.value)}
                />
              </label>
            )}
          </>
        )}
        {Object.keys(fields).map((k) => (
          <Combo key={k} k={k} options={d.lists[k]} initial={t[k]} />
        ))}
        {error && <b className="red">{error}</b>}
        <div className="line">
          {t.id && (
            <button type="button" className="red" onClick={remove}>
              <Trash2 />
              Hapus
            </button>
          )}
          <button className="primary grow">Simpan transaksi</button>
        </div>
      </form>
    </Sheet>
  );
}
export function Settings({ d, update, ask, notify, today }) {
  const [k, K] = state("desc"),
    [v, V] = state("");
  const options = d.lists[k];
  const list = (x) => update({ lists: { ...d.lists, [k]: x } });
  async function upload(e) {
    const f = e.target.files[0];
    if (!f) return;
    e.target.value = "";
    try {
      if (f.size > 5000000) throw Error();
      const pic = await createImageBitmap(f);
      const c = document.createElement("canvas");
      c.width = c.height = 192;
      const scale = 192 / Math.max(pic.width, pic.height);
      c.getContext("2d").drawImage(
        pic,
        (192 - pic.width * scale) / 2,
        (192 - pic.height * scale) / 2,
        pic.width * scale,
        pic.height * scale,
      );
      update({ logo: c.toDataURL() });
    } catch {
      notify("Pilih gambar PNG/JPG hingga 5 MB.");
    }
  }
  return (
    <div className="grid">
      <section>
        <h2>Identitas</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = e.target.elements;
            update({
              name: f.app.value.trim(),
              business: f.biz.value.trim(),
              rate: +f.rate.value,
            });
          }}
        >
          <div className="flex">
            <img src={d.logo || "./icon.png"} />
            <label className="btn">
              Ganti logo
              <input
                hidden
                type="file"
                accept="image/png,image/jpeg"
                onChange={upload}
              />
            </label>
            {d.logo && (
              <button type="button" onClick={() => update({ logo: "" })}>
                Reset
              </button>
            )}
          </div>
          <label>
            Nama aplikasi
            <input name="app" required maxLength="26" defaultValue={d.name} />
          </label>
          <label>
            Nama usaha
            <input
              name="biz"
              required
              maxLength="40"
              defaultValue={d.business}
            />
          </label>
          <label>
            Upah pengurus baru (%)
            <input
              type="number"
              min="0"
              max="100"
              required
              name="rate"
              defaultValue={d.rate}
            />
          </label>
          <small>
            Hanya untuk transaksi baru yang ditandai sebagai pemasukan tamu USD.
            Riwayat tidak berubah.
          </small>
          <button className="primary">Simpan pengaturan</button>
        </form>
      </section>
      <section>
        <h2>Daftar pilihan</h2>
        <p>Perubahan tidak menghapus catatan lama.</p>
        <select
          aria-label="Kelompok pilihan"
          value={k}
          onChange={(e) => K(e.target.value)}
        >
          {Object.keys(fields).map((x) => (
            <option key={x} value={x}>
              {fields[x]}
            </option>
          ))}
        </select>
        <form
          className="flex"
          onSubmit={(e) => {
            e.preventDefault();
            if (v.trim() && !options.includes(v.trim())) {
              list([v.trim(), ...options]);
              V("");
            }
          }}
        >
          <input
            maxLength="130"
            placeholder="Pilihan baru"
            value={v}
            onChange={(e) => V(e.target.value)}
          />
          <button aria-label="Tambah pilihan">
            <Plus />
          </button>
        </form>
        <div className="options">
          {options.map((x) => (
            <div className="line" key={x}>
              {x}
              <button
                aria-label={"Hapus " + x}
                onClick={() => list(options.filter((y) => y !== x))}
              >
                <X />
              </button>
            </div>
          ))}
        </div>
      </section>
      <section className="wide">
        <h2>Data perangkat</h2>
        <p>
          Data hanya ada di browser atau aplikasi ini. Cadangkan sebelum
          menghapus data situs, memperbarui APK uji, atau berpindah perangkat.
        </p>
        <div className="flex">
          <button
            onClick={() =>
              save(
                new Blob([JSON.stringify(d)], { type: "application/json" }),
                "KasStay-" + today + ".json",
              ).catch(() => notify("Cadangan tidak dibagikan"))
            }
          >
            <Download />
            Cadangkan
          </button>
          <label className="btn">
            <Upload />
            Pulihkan
            <input
              hidden
              type="file"
              accept=".json"
              onChange={async (e) => {
                const f = e.target.files[0];
                if (!f) return;
                e.target.value = "";
                try {
                  const next = JSON.parse(await f.text());
                  if (!valid(next)) throw Error();
                  ask(
                    `Ganti semua data dengan ${next.data.length} transaksi dari cadangan?`,
                    () => {
                      if (update(next)) location.reload();
                    },
                    "Pulihkan",
                  );
                } catch {
                  notify("Cadangan tidak valid");
                }
              }}
            />
          </label>
        </div>
      </section>
    </div>
  );
}
