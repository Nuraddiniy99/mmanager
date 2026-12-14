export function ledger(all, from, to, initial = 0) {
  let open = initial || 0,
    income = 0,
    cost = 0;
  const rows = [];
  for (const t of [...all].sort((a, b) => a.date.localeCompare(b.date))) {
    if (t.date > to) break;
    if (t.date < from) {
      open += t.amount;
      continue;
    }
    if (t.amount > 0) income += t.amount;
    else cost -= t.amount;
    rows.push({ ...t, balance: open + income - cost });
  }
  return { open, income, cost, end: open + income - cost, rows, from, to };
}
export const codes = ["EGP", "IDR", "USD"];
export const fee = (t) =>
  t.cur === "USD" && t.amount > 0
    ? Math.round((t.amount * (t.rate || 0)) / 100)
    : 0;
export const factor = (c) => (c === "IDR" ? 1 : 100);
export const fmt = (n, c) =>
  c +
  " " +
  (n / factor(c)).toLocaleString("id-ID", { maximumFractionDigits: 2 });
export const value = (t, c) =>
  t.cur === c ? t.amount : t.target === c ? t.received : 0;
export function report(data, from, to) {
  const result = {};
  for (const c of codes) {
    const items = data
      .filter((t) => value(t, c))
      .map((t) => ({ ...t, amount: value(t, c) }));
    const r = ledger(
      items,
      from,
      to,
      -items.filter((t) => t.date < from).reduce((v, t) => v + fee(t), 0),
    );
    r.fee = r.rows.reduce((v, t) => v + fee(t), 0);
    r.net = r.end - r.fee;
    result[c] = r;
  }
  return result;
}
export function valid(d) {
  const text = (x) => typeof x === "string" && x.length <= 200;
  const money = (x) => Number.isSafeInteger(x) && x > 0 && x <= 1e12;
  const rate = (x) => Number.isInteger(x) && x >= 0 && x <= 100;
  return (
    d.version === 1 &&
    text(d.name) &&
    d.name.trim() &&
    text(d.business) &&
    rate(d.rate) &&
    typeof d.light === "boolean" &&
    typeof d.logo === "string" &&
    (!d.logo || /^data:image\/png;base64,[a-zA-Z0-9+/=]+$/.test(d.logo)) &&
    ["desc", "person", "category", "method"].every(
      (k) => Array.isArray(d.lists[k]) && d.lists[k].every(text),
    ) &&
    Array.isArray(d.data) &&
    new Set(d.data.map((t) => t.id)).size === d.data.length &&
    d.data.every(
      (t) =>
        text(t.id) &&
        text(t.desc) &&
        t.desc.trim() &&
        text(t.person) &&
        text(t.category) &&
        text(t.method) &&
        text(t.date) &&
        /^\d{4}-\d{2}-\d{2}$/.test(t.date) &&
        new Date(t.date).toISOString().startsWith(t.date) &&
        codes.includes(t.cur) &&
        money(Math.abs(t.amount)) &&
        typeof t.amount === "number" &&
        rate(t.rate) &&
        (!t.target ||
          (codes.includes(t.target) &&
            t.target !== t.cur &&
            t.amount < 0 &&
            money(t.received))),
    ) &&
    d.data.reduce(
      (s, t) => s + Math.abs(t.amount) + (t.target ? t.received : 0),
      0,
    ) < 1e15
  );
}
