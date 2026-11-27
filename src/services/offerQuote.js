/**
 * Re-quote a bank offer when the customer changes loan amount or tenure on a result card.
 * Uses only the numbers the engine already put in `result.adjust`, so the card can never
 * offer more than the bank's policy allows (FOIR, multiplier, cap) for the chosen tenure.
 *
 * ROI depends on the amount (slabs), and for some lenders a bigger slab has a HIGHER rate.
 * So the allowed amounts are worked out slab by slab: an amount is allowed only if its EMI at
 * its own slab's rate fits the FOIR room.
 */
import { emiFor, principalFor } from '../banks/shared/policyHelpers.js';

/** The engine's ROI-by-amount table for a tenure (lenders whose ROI also depends on tenure have one per tenure). */
const tableFor = (adjust, tenureMonths) => {
  const byTenure = adjust?.roiTables;
  if (Array.isArray(byTenure) && byTenure.length && tenureMonths) {
    const hit = byTenure.find(x => tenureMonths >= x.fromTenure && tenureMonths <= x.toTenure);
    if (hit) return hit.table;
  }
  return adjust?.roiTable || [];
};

/** ROI for a loan amount (and tenure), from the engine's ROI-by-amount table. */
export const rateForAmount = (adjust, amount, tenureMonths) => {
  const table = tableFor(adjust, tenureMonths);
  if (!table.length) return { rate: null, slab: '' };
  // Slabs are sampled every ₹5,000: an amount belongs to the last slab that starts at or below it.
  let row = table[0];
  for (const r of table) if (amount >= r.from) row = r;
  return { rate: row.rate, slab: row.slab };
};

/** Multiplier for a tenure when the lender's multiplier changes with tenure: { multiplier, amount } or null. */
export const multiplierFor = (adjust, tenureMonths) => {
  const list = adjust?.multiplierByTenure;
  if (!Array.isArray(list) || !list.length) return null;
  return list.find(x => tenureMonths >= x.fromTenure && tenureMonths <= x.toTenure) || null;
};

/** Amount ranges allowed for a tenure: [{ from, to, rate, slab }], lowest first. */
export const allowedRanges = (adjust, tenureMonths) => {
  if (!adjust) return [];
  const byTenure = multiplierFor(adjust, tenureMonths);
  const multLimit = byTenure ? (byTenure.amount ?? Infinity) : (adjust.multiplierAmount ?? Infinity);
  const limit = Math.min(adjust.maxLoan, multLimit, adjust.cap ?? Infinity);
  const table = tableFor(adjust, tenureMonths);
  // Extend each slab up to the start of the next one (the table is sampled every ₹5,000).
  return table.map((row, i) => {
    const slabEnd = i < table.length - 1 ? table[i + 1].from - 1 : row.to;
    const fits = principalFor(adjust.emiRoom, row.rate, tenureMonths);
    const to = Math.floor(Math.min(slabEnd, limit, fits));
    const from = i === 0 ? Math.min(adjust.minLoan || row.from, row.from) : row.from;
    return { from, to, rate: row.rate, slab: row.slab };
  }).filter(r => r.to >= r.from);
};

/** Highest amount allowed for a tenure. */
export const maxAmountForTenure = (adjust, tenureMonths) => {
  const ranges = allowedRanges(adjust, tenureMonths);
  return ranges.length ? Math.max(...ranges.map(r => r.to)) : 0;
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Nearest allowed amount at or below the requested one (or the lowest allowed amount). */
const clampToRanges = (ranges, amount) => {
  if (!ranges.length) return 0;
  const inside = ranges.find(r => amount >= r.from && amount <= r.to);
  if (inside) return amount;
  const below = ranges.filter(r => r.to < amount);
  if (below.length) return Math.max(...below.map(r => r.to));
  return ranges[0].from;
};

/**
 * Quote for the customer's chosen amount and tenure (both clamped to the bank's locks).
 * Returns { amount, tenureMonths, rate, slab, emi, minAmount, maxAmount, minTenure, maxTenure }.
 */
export const quoteOffer = (adjust, amount, tenureMonths) => {
  const minTenure = adjust.minTenureMonths;
  const maxTenure = adjust.maxTenureMonths;
  const t = clamp(Math.round(Number(tenureMonths) || maxTenure), minTenure, maxTenure);
  const ranges = allowedRanges(adjust, t);
  const maxAmount = ranges.length ? Math.max(...ranges.map(r => r.to)) : 0;
  const minAmount = ranges.length ? ranges[0].from : 0;
  const wanted = Math.round(Number(amount) || maxAmount);
  const a = clampToRanges(ranges, clamp(wanted, minAmount, maxAmount));
  const { rate, slab } = rateForAmount(adjust, a, t);
  const multiplier = multiplierFor(adjust, t)?.multiplier ?? null;
  return { amount: a, tenureMonths: t, rate, slab, emi: emiFor(a, rate, t), minAmount, maxAmount, minTenure, maxTenure, multiplier };
};
