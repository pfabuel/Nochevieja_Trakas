// Prueba las reglas contra el simulador (firebase emulators:start). node --test tests/reglas.test.mjs
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { reglas } from "../herramientas/generar-reglas.mjs";
const H = "http://127.0.0.1:9000", ORG = "xSWsLW28P6SKQyfpy6RFM4jl4F43", C = "AbCdEfGhIjKlMnOpQrStUvWxYz12", P = `parties/${C}`;
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString("base64url");
const tok = (uid) => { const t = Math.floor(Date.now() / 1000); return `${b64({ alg: "none", typ: "JWT" })}.${b64({ iss: "https://securetoken.google.com/nochevieja-trakas", aud: "nochevieja-trakas", sub: uid, user_id: uid, iat: t - 5, auth_time: t - 5, exp: t + 3600, firebase: { sign_in_provider: "anonymous", identities: {} } })}.`; };
let NS;
async function pide(uid, metodo, ruta, cuerpo) {
  const a = uid === "ADMIN" ? "" : uid ? `&auth=${tok(uid)}` : "";
  const r = await fetch(`${H}/${ruta}.json?ns=${NS}${a}`, { method: metodo, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo), headers: uid === "ADMIN" ? { Authorization: "Bearer owner" } : {} });
  if (![200, 401, 403, 400].includes(r.status)) throw new Error(r.status + " " + await r.text());
  return { ok: r.status === 200, v: await r.json().catch(() => null) };
}
const si = async (...a) => { const r = await pide(...a); assert.ok(r.ok, "debía permitirse: " + JSON.stringify(a) + JSON.stringify(r.v)); return r.v; };
const no = async (...a) => { const r = await pide(...a); assert.ok(!r.ok, "debía rechazarse: " + JSON.stringify(a)); };
const ponReglas = async (ns, r) => { NS = ns; const x = await fetch(`${H}/.settings/rules.json?ns=${ns}`, { method: "PUT", headers: { Authorization: "Bearer owner" }, body: JSON.stringify(r) }); assert.equal(x.status, 200, await x.text()); };
const plato = (uid, mas = {}) => ({ meal: "m2", section: "entrantes", name: "Croquetas", servings: 6, proposer: uid, status: "propuesto", createdAt: 1, ...mas });
const fiesta = () => ({ meta: { owner: ORG, title: "Trakas", createdAt: 1 }, meals: Object.fromEntries([1, 2, 3, 4, 5].map((i) => ["m" + i, { active: true, closed: false, time: "14:30" }])), members: { [ORG]: { name: "Orga", joinedAt: 1, attending: { m2: true, m4: true } } } });

before(async () => {
  await ponReglas("reglas-" + Date.now(), reglas());
  await si("ADMIN", "PUT", "", null);
  await no("ana", "PUT", P, { ...fiesta(), meta: { owner: "ana", title: "x", createdAt: 1 }, members: { ana: { name: "Ana", joinedAt: 1 } } });
  await no(ORG, "PUT", "parties/corto", fiesta());
  await si(ORG, "PUT", P, fiesta());
  for (const u of ["ana", "blas"]) await si(u, "PUT", `${P}/members/${u}`, { name: u, joinedAt: 1, attending: { m2: true } });
});
test("nadie lista fiestas ni lee la raíz", async () => {
  for (const u of [null, "ana", "fuera", ORG]) for (const r of ["", "parties", "secrets", "resolutions", "owners", "aiUse"]) await no(u, "GET", r);
  await no(null, "GET", P + "/meta");
});
test("quien no es miembro solo ve lo justo para apuntarse", async () => {
  await si("fuera", "GET", P + "/meta"); await si("fuera", "GET", P + "/meals");
  for (const r of ["", "/dishes", "/members", "/expenses", "/members/ana"]) await no("fuera", "GET", P + r);
  await no("fuera", "PUT", P + "/dishes/d", plato("fuera"));
  await si("ana", "GET", P);
});
test("perfil: solo el propio; el organizador, todos", async () => {
  await no("ana", "PUT", P + "/members/blas/name", "x"); await no("ana", "PUT", P + "/members/blas", null);
  await no("ana", "PUT", P + "/members/ana/admin", true); await no("ana", "PUT", P + "/meta/owner", "ana");
  await no("ana", "PUT", P + "/meals/m1/closed", true); await si(ORG, "PUT", P + "/meals/m1/place", "Casa");
  await si(ORG, "PUT", P + "/members/blas/attending/m4", true); await no(ORG, "PUT", P + "/members/" + ORG, null);
  await no("ana", "PUT", P + "/members/ana/allergies/marcianos", true);
});
test("platos: cada uno lo suyo", async () => {
  await si("ana", "PUT", P + "/dishes/d1", plato("ana"));
  await no("ana", "PUT", P + "/dishes/d2", plato("blas"));
  await no("blas", "PATCH", P + "/dishes/d1", { name: "Hackeo" }); await no("blas", "PUT", P + "/dishes/d1", null);
  await no("blas", "PUT", P + "/dishes/d1", plato("blas")); await no("ana", "PUT", P + "/dishes/d1/proposer", "blas");
  await si("ana", "PATCH", P + "/dishes/d1", { name: "Croquetas de jamón" }); await si(ORG, "PATCH", P + "/dishes/d1", { servings: 8 });
  await no("ana", "PUT", P + "/dishes/d3", plato("ana", { section: "uvas" })); await si("ana", "PUT", P + "/dishes/d3", plato("ana", { section: "uvas", meal: "m4" }));
  await no("ana", "PUT", P + "/dishes/d4", plato("ana", { raro: 1 }));
});
test("me lo pido y estado", async () => {
  await no("blas", "PUT", P + "/dishes/d1/bringer", "ana"); await si("blas", "PUT", P + "/dishes/d1/bringer", "blas");
  await no("blas", "PUT", P + "/dishes/d1/status", "confirmado"); await si("ana", "PUT", P + "/dishes/d1/status", "confirmado");
  await si("blas", "PUT", P + "/dishes/d1/status", "listo"); await no("blas", "PUT", P + "/dishes/d1/status", "propuesto");
  await si("ana", "PUT", P + "/members/ana/diet", "vegano");
  await si("blas", "PUT", P + "/dishes/d1/bringer", null); await si("ana", "PUT", P + "/dishes/d1/bringer", "ana");
  await no("blas", "PUT", P + "/dishes/d1/bringer", "blas"); await no("blas", "PUT", P + "/dishes/d1/bringer", null);
  await no("blas", "PUT", P + "/dishes/nada/bringer", "blas");
});
test("votos: uno por persona y propio", async () => {
  await si("blas", "PUT", P + "/votes/d1/blas", true); await no("blas", "PUT", P + "/votes/d1/ana", true);
  await no("blas", "PUT", P + "/votes/d1/blas", 5); await no("blas", "PUT", P + "/votes/nada/blas", true); await no("blas", "PUT", P + "/votes/d1", null);
});
test("menú cerrado", async () => {
  await si(ORG, "PUT", P + "/meals/m2/closed", true);
  await no("ana", "PUT", P + "/dishes/d9", plato("ana")); await no("ana", "PATCH", P + "/dishes/d1", { name: "x" }); await no("ana", "PUT", P + "/dishes/d1", null);
  await no("ana", "PATCH", P + "/dishes/d1", { meal: "m1" }); await no("ana", "PATCH", P + "/dishes/d3", { meal: "m2", section: "entrantes" });
  await no("ana", "PUT", P + "/votes/d1/ana", true); await si(ORG, "PATCH", P + "/dishes/d1", { notes: "ok" });
  await si(ORG, "PUT", P + "/meals/m2/closed", false);
});
test("compra", async () => {
  await si("ana", "PUT", P + "/shopping/s1", { name: "Harina", qty: 200, unit: "g", meal: "m2", by: "ana", createdAt: 1 });
  await no("blas", "PATCH", P + "/shopping/s1", { name: "x" }); await no("blas", "PUT", P + "/shopping/s1", null); await no("blas", "PUT", P + "/shopping/s1/bought", true);
  await si("blas", "PUT", P + "/shopping/s1/qty", 300); await no("blas", "PUT", P + "/shopping/s1/qty", 100); await no("blas", "PUT", P + "/shopping/s1/qty", null); await no("fuera", "PUT", P + "/shopping/s1/qty", 900);
  await si("blas", "PATCH", P + "/shopping/s1", { buyer: "blas", bought: true });
  await no("blas", "PUT", P + "/shopping/s1/qty", 999);
  await no("ana", "PUT", P + "/shopping/s1/buyer", "nadie"); await no("ana", "PUT", P + "/shopping/s1/due", "2027-02-02");
  await si("ana", "PUT", P + "/shopAdded/d1", "ana"); await no("blas", "PUT", P + "/shopAdded/d1", "blas");
});
test("gastos y pagos", async () => {
  const g = { concept: "Cava", cents: 1001, meal: "m2", payer: "blas", by: "ana", createdAt: 1 };
  await si("ana", "PUT", P + "/expenses/e1", g); await no("blas", "PATCH", P + "/expenses/e1", { cents: 1 }); await no("ana", "PATCH", P + "/expenses/e1", { cents: 10.5 });
  await no("ana", "PATCH", P + "/expenses/e1", { cents: -5 }); await no("ana", "PATCH", P + "/expenses/e1", { payer: "nadie" }); await si(ORG, "PATCH", P + "/expenses/e1", { split: { ana: true, blas: true } });
  await no("ana", "PUT", P + "/payments/p0", { from: "blas", to: ORG, cents: 5, at: 1 });
  await si("ana", "PUT", P + "/payments/p1", { from: "ana", to: "blas", cents: 5, at: 1 }); await no("ana", "PATCH", P + "/payments/p1", { cents: 6 }); await si("blas", "PUT", P + "/payments/p1", null);
});
test("horario", async () => {
  await no("blas", "PUT", P + "/timing/d1", { ovenAt: "2026-12-30T20:00", ovenMin: 30 }); await si("ana", "PUT", P + "/timing/d1", { ovenAt: "2026-12-30T20:00", ovenMin: 30 });
  await no("ana", "PUT", P + "/timing/d1/ovenAt", "mañana");
});
test("premios: nunca el propio", async () => {
  await no("ana", "PUT", P + "/awards/m2/ana", "d1"); await si("blas", "PUT", P + "/awards/m2/blas", "d1"); await no("blas", "PUT", P + "/awards/m2/ana", "d1");
  await no("blas", "PUT", P + "/awards/m4/blas", "d1"); await si("blas", "PUT", P + "/awards/best/blas", "d1"); await no("blas", "PUT", P + "/awards/best/blas", "d3");
});
test("propósitos: secretos hasta medianoche", async () => {
  await si("ana", "PATCH", "", { [`resolutions/${C}/ana`]: "Correr", [`${P}/resolutionsDone/ana`]: true });
  await si("ana", "GET", `resolutions/${C}/ana`);
  for (const u of ["blas", ORG, "fuera"]) { await no(u, "GET", `resolutions/${C}/ana`); await no(u, "GET", `resolutions/${C}`); await no(u, "PUT", `resolutions/${C}/ana`, "x"); }
});
test("clave de Gemini y límite de IA", async () => {
  const S = `secrets/${C}/gemini`;
  await no("ana", "PUT", S, "clave-de-mentira-para-probar"); await si(ORG, "PUT", S, "clave-de-mentira-para-probar");
  await no("ana", "GET", S); await si(ORG, "PUT", P + "/ai", { enabled: true, model: "gemini-3.8-flash" });
  await si("ana", "GET", S); await no("fuera", "GET", S); await no(null, "GET", S); await no("ana", "PUT", S, null); await no("ana", "PUT", P + "/ai/enabled", false);
  await no("ana", "GET", `secrets/${C}`);
  const U = `aiUse/${C}/ana/2026-12-30`;
  await no("ana", "PUT", U, 2); for (let i = 1; i <= 10; i++) await si("ana", "PUT", U, i);
  await no("ana", "PUT", U, 11); await no("ana", "PUT", U, 1); await no("ana", "PUT", U, null); await no("blas", "PUT", U, 11);
});
test("expulsar", async () => {
  await si("blas", "PUT", P + "/dishes/b1", plato("blas"));
  await no("ana", "PUT", P + "/banned/blas", { name: "x", at: 1 });
  await si(ORG, "PATCH", P, { "members/blas": null, "banned/blas": { name: "blas", at: 1 } });
  for (const r of [P, `secrets/${C}/gemini`]) await no("blas", "GET", r);
  await no("blas", "PATCH", P + "/dishes/b1", { name: "x" }); await no("blas", "PUT", P + "/members/blas", { name: "vuelvo", joinedAt: 1 });
  await si(ORG, "PUT", P + "/dishes/b1", null);
  await si(ORG, "PUT", P + "/meta/joinOpen", false); await no("nuevo", "PUT", P + "/members/nuevo", { name: "Nuevo", joinedAt: 1 }); await si("ana", "PUT", P + "/members/ana/name", "Ana B");
  await si(ORG, "PUT", P + "/meta/joinOpen", true);
});
test("borrar plato con sus votos; borrar fiesta", async () => {
  await si("ana", "PATCH", P, { "dishes/d1": null, "votes/d1": null, "timing/d1": null });
  await no("ana", "PUT", P, null);
  await si(ORG, "PATCH", "", { [P]: null, [`secrets/${C}/gemini`]: null, [`aiUse/${C}`]: null, [`resolutions/${C}`]: null });
});
test("propósitos: visibles para miembros tras medianoche", async () => {
  await ponReglas("despues-" + Date.now(), reglas({ revelar: Date.now() - 1000 }));
  await si(ORG, "PUT", P, fiesta()); await si("ana", "PUT", P + "/members/ana", { name: "Ana", joinedAt: 1 });
  await si("ana", "PUT", `resolutions/${C}/ana`, "Leer más"); await si(ORG, "GET", `resolutions/${C}`); await no("fuera", "GET", `resolutions/${C}`);
  await no("ana", "PUT", `resolutions/${C}/ana`, "Cambio");
});
