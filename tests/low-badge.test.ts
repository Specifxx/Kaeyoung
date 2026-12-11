// "Lowest in N days" badge (lib/low-badge.ts; 2026-12-11). Pure rules over the recorded history.
import assert from "node:assert/strict";
import { test } from "node:test";
import { lowBadge, lowBadgeText, MIN_DAYS, MIN_DROP, RECENT_DAYS, WINDOW_DAYS } from "../src/lib/low-badge";

const T = 20_000; // today's day number

test("a drop to the lowest price in the window gets the badge, capped at 90 days", () => {
  const b = lowBadge([[T - 200, 9000], [T - 40, 8500], [T - 3, 7900]], T, 7900);
  assert.deepEqual(b, { days: WINDOW_DAYS });
  assert.equal(lowBadgeText(b!), "Lowest price in 90 days");
});

test("a shorter tracked span names its own length", () => {
  assert.deepEqual(lowBadge([[T - 36, 9000], [T - 2, 8000]], T, 8000), { days: 36 });
});

test("fewer than MIN_DAYS tracked: no badge", () => {
  assert.equal(lowBadge([[T - (MIN_DAYS - 1), 9000], [T - 1, 8000]], T, 8000), null);
});

test("a price that never moved is not news", () => {
  assert.equal(lowBadge([[T - 120, 8000]], T, 8000), null);
});

test("a price above the window's low gets no badge", () => {
  assert.equal(lowBadge([[T - 120, 9000], [T - 50, 7500], [T - 5, 8000]], T, 8000), null);
});

test("equal to the window's low after a rise counts (the price came back down)", () => {
  assert.deepEqual(lowBadge([[T - 120, 8000], [T - 30, 9000], [T - 2, 8000]], T, 8000), { days: 90 });
});

test("a low older than the window does not count against today", () => {
  // 7000 ended 100 days ago, so the 90-day window opens at 9000.
  assert.deepEqual(lowBadge([[T - 200, 7000], [T - 100, 9000], [T - 4, 8500]], T, 8500), { days: 90 });
});

test("history that disagrees with today's offers says nothing", () => {
  assert.equal(lowBadge([[T - 120, 9000], [T - 2, 8000]], T, 7900), null);
  assert.equal(lowBadge(undefined, T, 8000), null);
  assert.equal(lowBadge([[T - 120, 9000], [T - 2, 8000]], T, null), null);
});

test("a drop under MIN_DROP is a wobble, not a badge", () => {
  assert.equal(MIN_DROP, 0.05);
  assert.equal(lowBadge([[T - 120, 10000], [T - 2, 9600]], T, 9600), null);
  assert.deepEqual(lowBadge([[T - 120, 10000], [T - 2, 9500]], T, 9500), { days: 90 });
});

test("a drop that happened long ago and never moved since is not a fresh low", () => {
  assert.equal(lowBadge([[T - 36, 6460], [T - (RECENT_DAYS + 4), 5698]], T, 5698), null);
  assert.deepEqual(lowBadge([[T - 36, 6460], [T - RECENT_DAYS, 5698]], T, 5698), { days: 36 });
});
