import test from "node:test";
test("rekonsiliasi debit, kredit, upah tiga mata uang", () => {
  const rows = [
    ["USD", 43000],
    ["USD", 40000, 40],
    ["USD", -20000],
    ["IDR", 2063353],
    ["IDR", -2063353],
    ["EGP", 1144300],
    ["EGP", -1127000],
  ].map(([cur, amount, rate = 0]) => ({
    cur,
    amount,
    rate,
    date: "2026-01-01",
  }));
  const r = api.report(rows, "2026-01-01", "2026-01-31");
  assert.deepEqual(
    [r.EGP.net, r.IDR.net, r.USD.end, r.USD.fee, r.USD.net],
    [17300, 0, 63000, 16000, 47000],
  );
});
import assert from "node:assert/strict";
import * as api from "./cash.js";
test("USD tamu, tukar, upah dan saldo neto bawaan", () => {
  const a = api.report(
    [
      { date: "2026-01-01", cur: "USD", amount: 40000, rate: 40 },
      {
        date: "2026-02-01",
        cur: "USD",
        amount: -10000,
        target: "EGP",
        received: 510000,
      },
    ],
    "2026-02-01",
    "2026-02-28",
  );
  assert.deepEqual(
    [a.USD.open, a.USD.end, a.USD.net, a.EGP.net, a.IDR.end],
    [24000, 14000, 14000, 510000, 0],
  );
});
import { ledger } from "./cash.js";
test("saldo lintas bulan dan batas akhir", () => {
  const r = ledger(
    [
      { date: "2026-02-28", amount: 90 },
      { date: "2026-03-01", amount: -40 },
      { date: "2026-03-31", amount: 30 },
      { date: "2026-04-01", amount: 1 },
    ],
    "2026-03-01",
    "2026-03-31",
  );
  assert.deepEqual(
    [r.open, r.income, r.cost, r.end, r.rows.length],
    [90, 30, 40, 80, 2],
  );
});
