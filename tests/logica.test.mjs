import { test } from "node:test";
import assert from "node:assert/strict";
import * as L from "../js/logica.js";
const meals = Object.fromEntries(L.IDS.map((m) => [m, { active: true, closed: false, time: L.COMIDAS[m].hora }]));
const P = () => ({ meals, members: { a: { name: "Ana", attending: { m1: true, m2: true }, allergies: { gluten: true }, other: "kiwi, fresas", dislikes: "aceitunas" }, b: { name: "Blas", attending: { m2: true }, diet: "vegano" }, c: { name: "Caro", attending: { m1: true } } }, dishes: {} });
test("ingredientes", () => {
  const i = L.ingrediente;
  assert.deepEqual(i("200 g de harina"), { name: "harina", qty: 200, unit: "g" }); assert.deepEqual(i("1,5 kg patatas"), { name: "patatas", qty: 1500, unit: "g" });
  assert.deepEqual(i("- 2 huevos"), { name: "huevos", qty: 2, unit: "ud" }); assert.deepEqual(i("sal"), { name: "sal", qty: null, unit: "" });
  assert.deepEqual(i("1/2 l leche"), { name: "leche", qty: 500, unit: "ml" }); assert.deepEqual(i("200g gambas"), { name: "gambas", qty: 200, unit: "g" });
  assert.deepEqual(i("3 limones"), { name: "limones", qty: 3, unit: "ud" }); assert.deepEqual(i("1 ½ l caldo"), { name: "caldo", qty: 1500, unit: "ml" });
  for (const [x, y] of [["limón", "limones"], ["tomate", "tomates"], ["Nuez", "nueces"], ["pan", "panes"], ["carne", "carnes"]]) assert.equal(L.claveProducto(x), L.claveProducto(y), x);
  assert.equal(L.cantidad(1500, "g"), "1,5 kg"); assert.equal(L.cantidad(1, "latas"), "1 lata");
});
test("unir en la compra solo misma unidad, comida y sin comprar", () => {
  const p = P(); p.shopping = { s1: { name: "Huevo", qty: 2, unit: "ud", meal: "m2" }, s2: { name: "harina", qty: 1, unit: "paquetes", meal: "m2" }, s3: { name: "leche", qty: 1, unit: "ml", meal: "m1" }, s4: { name: "sal", meal: "m2" }, s5: { name: "ajo", qty: 1, unit: "ud", meal: "m2", bought: true } };
  const r = L.unirIngredientes(p, { meal: "m2", ingredients: "3 huevos\n1 huevo\n200 g harina\n1 l leche\nsal\n1 ajo" });
  assert.deepEqual(r.sumar, [{ id: "s1", qty: 4 }, { id: "s4", qty: null }]); assert.deepEqual(r.crear.map((x) => x.name), ["harina", "leche", "ajo"]);
});
test("alergias solo de quien va a esa comida", () => {
  const p = P(), d = { name: "Tarta", meal: "m2", allergenState: "some", allergens: { gluten: true }, ingredients: "2 kiwis" };
  assert.deepEqual(L.avisosPlato(p, d).choques.map((x) => x.quien + x.que), ["AnaGluten", "Anakiwi"]);
  p.members.a.attending = {}; assert.equal(L.avisosPlato(p, d).choques.length, 0);
  const q = P(), e = { name: "Croquetas con aceitunas", meal: "m1" }, w = L.avisosPlato(q, e);
  assert.ok(w.sinIndicar); assert.equal(w.posibles[0].que, "Gluten"); assert.equal(w.gustos[0].que, "aceitunas"); assert.equal(w.dietaDesconocida, false);
  assert.equal(L.avisosPlato(q, { name: "x", meal: "m2", diet: "vegetariano" }).dieta[0].quien, "Blas");
  assert.deepEqual(L.pistasAlergenos("pantalla de panceta"), []);
});
test("céntimos", () => { for (const [s, c] of [["12,50", 1250], ["12.5", 1250], ["1.234,56", 123456], ["0,1", 10], ["7 €", 700], ["-3", null], ["1,234", null], ["x", null]]) assert.equal(L.centimos(s), c, s); });
test("reparto y saldos cuadran; usa los asistentes de cada comida", () => {
  const p = P(); p.expenses = { e1: { cents: 1001, meal: "m2", payer: "c" }, e2: { cents: 1000, meal: "general", payer: "a" }, e3: { cents: 500, meal: "m1", payer: "b", split: { b: true, c: true } } };
  assert.deepEqual(L.reparto(p, p.expenses.e1), ["a", "b"]); assert.deepEqual(L.reparto(p, p.expenses.e2), ["a", "b", "c"]);
  for (const g of L.valores(p.expenses)) assert.equal(Object.values(L.partes(p, g)).reduce((x, y) => x + y), g.cents);
  const s = L.saldos(p); assert.equal(Object.values(s).reduce((x, y) => x + y), 0);
  const q = L.pagos(s); assert.ok(q.length <= 2); p.payments = Object.fromEntries(q.map((x, i) => [i, x])); assert.deepEqual(L.pagos(L.saldos(p)), []);
});
test("mínimo de pagos: exacto frente a fuerza bruta", () => {
  assert.equal(L.pagos({ a: -5, b: 5, c: -3, d: 3, e: -8, f: 4, g: 4 }).length, 4);
  assert.equal(L.pagos({ a: -6, b: -4, c: 5, d: 5, e: -5, f: 5 }).length, 4);
  const min = (v) => { v = v.filter(Boolean); if (!v.length) return 0; let m = 99; for (let i = 1; i < v.length; i++) if (v[0] * v[i] < 0) { const w = [...v]; w[i] += w[0]; w[0] = 0; m = Math.min(m, 1 + min(w)); } return m; };
  for (let k = 0; k < 150; k++) {
    const v = Array.from({ length: 5 }, () => Math.floor(Math.random() * 13) - 6); v.push(-v.reduce((a, b) => a + b));
    const s = Object.fromEntries(v.map((c, i) => ["p" + i, c])), q = L.pagos(s); assert.equal(q.length, min(v), JSON.stringify(v));
    for (const x of q) { s[x.from] += x.cents; s[x.to] -= x.cents; } assert.ok(Object.values(s).every((c) => c === 0));
  }
  const g = {}; let t = 0; for (let i = 0; i < 15; i++) { g["u" + i] = i * 7 - 40; t += g["u" + i]; } g.z = -t; const t0 = Date.now(); L.pagos(g); assert.ok(Date.now() - t0 < 1500);
});
test("próxima comida y horno", () => {
  const p = P(); assert.equal(L.proxima(p, Date.parse("2026-12-29T10:00Z")), "m1"); assert.equal(L.proxima(p, Date.parse("2026-12-31T22:00Z")), "m4"); assert.equal(L.proxima(p, Date.parse("2027-01-03T22:00Z")), null);
  p.dishes = { x: { meal: "m2", name: "x" }, y: { meal: "m2", name: "y" }, z: { meal: "m3", name: "z" } };
  p.timing = { x: { ovenAt: "2026-12-30T20:00", ovenMin: 60 }, y: { ovenAt: "2026-12-30T20:30", ovenMin: 60 }, z: { ovenAt: "2026-12-30T21:30", ovenMin: 10 } };
  assert.equal(L.choquesHorno(p).length, 1); assert.equal(L.sumaMin("2026-12-31T23:30", 60), "2027-01-01T00:30");
});
test("premios: descarta votos al propio plato y de expulsados", () => {
  const p = P(); p.dishes = { x: { meal: "m2", name: "x", status: "listo", proposer: "a" }, y: { meal: "m2", name: "y", status: "listo", proposer: "b" } };
  p.awards = { m2: { a: "x", b: "x", c: "y", z: "y" } }; const g = L.ganadores(p, "m2"); assert.equal(g.primeros[0].id, "x"); assert.equal(g.total, 1);
});
test("qué falta", () => {
  const p = P(); p.dishes = { x: { meal: "m2", name: "Pavo", section: "principales", servings: 1, status: "confirmado", proposer: "a" } };
  const r = L.resumen(p, "m2"); assert.equal(r.n, 2); assert.equal(r.vacias.length, 4); assert.ok(r.falta.some((x) => x.includes("Pavo"))); assert.ok(r.falta.some((x) => x.startsWith("Principales: 1")));
  assert.equal(L.seccionesDe("m4").length, 7);
});
