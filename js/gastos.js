// Gastos, reparto y pagos entre amigos. Todo en céntimos.
import * as D from "./datos.js";
import * as L from "./logica.js";
import { html, icono, hoja, cierra, campo, opciones, fichas, marcadas, aviso, haz, $ } from "./ui.js";
const { S } = D;
const mio = (g) => D.soyOrganizador() || g.by === D.yo();
const de = (m) => (m === "general" ? "General" : L.COMIDAS[m].n);
export function vista() {
  const P = S.P, u = D.yo(), gastos = L.valores(P.expenses).sort((a, b) => b.createdAt - a.createdAt), hechos = L.valores(P.payments).sort((a, b) => b.at - a.at);
  const saldos = L.saldos(P), plan = L.pagos(saldos), total = gastos.reduce((t, g) => t + g.cents, 0), n = (x) => (x === u ? "Tú" : L.nombre(P, x)), mi = saldos[u] || 0;
  const pago = (p, id) => { const puede = D.soyOrganizador() || p.from === u || p.to === u; return html`<li class="${id ? "ok" : ""}"><label class="marca-c"><input type="checkbox" data-c="pagado" data-id="${id}" data-from="${p.from}" data-to="${p.to}" data-cents="${p.cents}" ${id ? html`checked` : ""} ${puede ? "" : html`disabled`}><span><b>${n(p.from)}</b> → <b>${n(p.to)}</b><small>${id ? "Pagado" : puede ? "Marca la casilla cuando esté pagado" : "Pendiente"}</small></span></label><b class="importe">${L.euros(p.cents)}</b></li>`; };
  return html`<h1 class="vista-t">Los gastos</h1>
  <section class="papel"><div class="cuentas"><p>Total de los días<b>${L.euros(total)}</b></p><p>${mi > 0 ? "Te deben" : mi < 0 ? "Debes" : "Tu saldo"}<b>${L.euros(Math.abs(mi))}</b></p></div><button class="b grande" data-a="gasto">${icono("mas")} Añadir gasto</button></section>
  <section class="papel"><h2>Quién paga a quién</h2>${plan.length ? html`<p class="nota">${plan.length === 1 ? "Con 1 pago" : `Con ${plan.length} pagos`} quedan todas las cuentas a cero. Haced el pago por vuestra cuenta (Bizum, efectivo…): aquí solo se apunta.</p><ul class="compra">${plan.map((p) => pago(p))}</ul>` : html`<p class="${gastos.length ? "bien" : "vacio"}">${gastos.length ? "Todo saldado." : "Cuando haya gastos, aquí saldrá quién debe a quién."}</p>`}
  ${hechos.length ? html`<h3>Pagos hechos</h3><ul class="compra">${hechos.map((p) => pago(p, p.id))}</ul>` : ""}</section>
  <section class="papel"><h2>Apuntados</h2>${gastos.length ? gastos.map((g) => { const r = L.reparto(P, g), pt = L.partes(P, g); return html`<div class="renglon"><div><b>${g.concept}</b><small>${de(g.meal)} · pagó ${L.nombre(P, g.payer)}</small><small>${r.length === 1 ? "Para" : `Entre ${r.length}:`} ${r.map((x) => `${L.nombre(P, x)} ${L.euros(pt[x])}`).join(", ")}</small></div><div class="der"><b class="importe">${L.euros(g.cents)}</b>${mio(g) ? html`<button class="b sec chico" data-a="gasto" data-id="${g.id}" aria-label="Editar ${g.concept}">Editar</button>` : ""}</div></div>`; }) : html`<p class="vacio">Todavía no hay gastos.</p>`}</section>`;
}
function formulario(id) {
  const P = S.P, g = id ? P.expenses[id] : { meal: L.proxima(P, D.ahora()) || "general", payer: D.yo() };
  const gente = L.valores(P.members).map((x) => [x.id, x.name]); for (const u of new Set([g.payer, ...Object.keys(g.split || {})])) if (!P.members[u]) gente.push([u, L.nombre(P, u)]);
  hoja(id ? "Editar gasto" : "Añadir gasto", html`<form>${campo("Concepto", html`<input name="concept" maxlength="80" value="${g.concept}" placeholder="Marisco, cava…" required>`)}
  <div class="dos">${campo("Importe (€)", html`<input name="imp" inputmode="decimal" value="${g.cents ? (g.cents / 100).toFixed(2).replace(".", ",") : ""}" placeholder="0,00" required>`)}${campo("Lo pagó", html`<select name="payer">${opciones(gente, g.payer)}</select>`)}</div>
  ${campo("Corresponde a", html`<select name="meal">${opciones([...L.activas(P).map((m) => [m, L.COMIDAS[m].n]), ["general", "General (todos los días)"]], g.meal)}</select>`)}
  <fieldset><legend>Se reparte entre</legend><label class="inter"><input type="checkbox" name="auto" ${g.split ? "" : html`checked`}><span id="auto-t"></span></label><div id="a-mano" hidden>${fichas("split", gente, g.split)}</div></fieldset>
  <button type="submit" class="b grande">${id ? "Guardar" : "Añadir"}</button>${id ? html`<button type="button" class="b sec rojo grande" style="margin-top:.7rem" data-a="gasto-borrar" data-id="${id}">Borrar gasto</button>` : ""}</form>`, (f) => {
    const concept = f.concept.value.trim(), cents = L.centimos(f.imp.value); if (!concept) return false;
    if (!cents || cents > 1e7) { aviso("Escribe un importe como 12,50.", "mal"); return false; }
    const split = f.auto.checked ? null : marcadas(f, "split"); if (!f.auto.checked && !split) { aviso("Marca al menos a una persona.", "mal"); return false; }
    const v = { concept, cents, meal: f.meal.value, payer: f.payer.value, split };
    haz(D.cambia(id ? Object.fromEntries(Object.entries(v).map(([k, x]) => [`expenses/${id}/${k}`, x])) : { [`expenses/${D.nuevoId()}`]: { ...v, by: D.yo(), createdAt: D.marca() } }), "Gasto guardado");
  });
  const f = $("#hoja form"), mira = () => {
    const l = L.reparto(P, { meal: f.meal.value, payer: f.payer.value });
    $("#auto-t").textContent = `${f.meal.value === "general" ? "Todos los que van a alguna comida" : "Los asistentes de esa comida"} (${l.length}): ${l.map((u) => L.nombre(P, u)).join(", ")}. Si alguien se apunta o se borra, se recalcula.`;
    if (f.auto.checked) for (const i of f.querySelectorAll("[name=split]")) i.checked = l.includes(i.value);
    $("#a-mano").hidden = f.auto.checked;
  };
  f.addEventListener("input", mira); mira();
}
export const acciones = { gasto: ({ id }) => formulario(id), "gasto-borrar": ({ id }) => { cierra(); return haz(D.cambia({ [`expenses/${id}`]: null }), "Gasto borrado"); } };
export const cambios = {
  pagado(i) {
    const { id, from, to, cents } = i.dataset;
    if (id) return haz(D.cambia({ [`payments/${id}`]: null }), "Pago desmarcado");
    // Identificador previsible: si los dos lo marcan a la vez, solo se apunta una vez.
    let n = 0; while (S.P.payments?.[`${from}_${to}_${n}`]) n++;
    haz(D.cambia({ [`payments/${from}_${to}_${n}`]: { from, to, cents: +cents, at: D.marca() } }), "Pago apuntado");
  },
};
