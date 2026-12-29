const test = require("node:test");
const assert = require("node:assert/strict");
const { STANDARD, rundenPunkte, auswerten } = require("../regeln.js");
const r = (summen, cabo, kamikaze = null) => ({ summen, cabo, kamikaze });
const spiel = (runden, regeln = {}) => ({
  spieler: ["A", "B", "C"], runden, regeln: { ...STANDARD, ...regeln },
});

test("Cabo mit niedrigster Summe gibt 0 Punkte", () => {
  assert.deepEqual(rundenPunkte(r([4, 9, 12], 0), STANDARD), [0, 9, 12]);
});
test("Falsches Cabo: Summe plus Strafe, Niedrigster bekommt 0", () => {
  assert.deepEqual(rundenPunkte(r([8, 5, 12], 0), STANDARD), [18, 0, 12]);
});
test("Gleichstand mit Cabo-Rufer: nur der Rufer bekommt 0", () => {
  assert.deepEqual(rundenPunkte(r([5, 5, 12], 1), STANDARD), [5, 0, 12]);
});
test("Gleichstand ohne Cabo-Rufer: beide bekommen 0", () => {
  assert.deepEqual(rundenPunkte(r([5, 5, 12], 2), STANDARD), [0, 0, 22]);
});
test("Kamikaze: 0 Punkte, alle anderen 50", () => {
  assert.deepEqual(rundenPunkte(r([3, 50, 7], 0, 1), STANDARD), [50, 0, 50]);
});
test("Genau 100 wird 50, aber nur einmal pro Spieler", () => {
  const k = r([0, 0, 0], 0, 0);
  const a = auswerten(spiel([k, k, k]));
  assert.deepEqual(a.verlauf.map((v) => v.stand[1]), [50, 50, 100]);
  assert.deepEqual(a.verlauf.map((v) => v.reset[1]), [false, true, false]);
  assert.equal(a.vorbei, false);
});
test("Über 100 ist Schluss, niedrigster Stand gewinnt", () => {
  const a = auswerten(spiel([r([0, 60, 20], 0), r([0, 41, 20], 0)]));
  assert.equal(a.vorbei, true);
  assert.deepEqual(a.fuehrend, [0]);
});
test("Halbieren abgeschaltet: 100 bleibt 100", () => {
  const a = auswerten(spiel([r([0, 100, 20], 0)], { halbieren: false }));
  assert.equal(a.stand[1], 100);
});
