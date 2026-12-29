// Lista de la compra compartida.
import * as D from "./datos.js";
import * as L from "./logica.js";
import { html, icono, hoja, cierra, campo, opciones, aviso, haz, confirma } from "./ui.js";
const { S } = D;
export const F = { comida: "", quien: "" };
const mio = (s) => D.soyOrganizador() || s.by === D.yo();
const fecha = (d) => ({ "2026-12-29": "29 dic", "2026-12-30": "30 dic", "2026-12-31": "31 dic", "2027-01-01": "1 ene" })[d];
const comidas = () => [...L.activas(S.P).map((m) => [m, L.COMIDAS[m].n]), ["general", "General"]];

export function vista() {
  const P = S.P, todo = L.valores(P.shopping), l = todo.filter((s) => (!F.comida || s.meal === F.comida) && (!F.quien || (F.quien === "yo" ? s.buyer === D.yo() : !s.buyer || !P.members[s.buyer])));
  const orden = (a, b) => (a.due || "z").localeCompare(b.due || "z") || L.norm(a.name).localeCompare(L.norm(b.name));
  const falta = l.filter((s) => !s.bought).sort(orden), hecho = l.filter((s) => s.bought).sort(orden), hoy = D.diaMadrid(), ano = todo.filter((s) => s.meal === "m5" && !s.bought);
  return html`<h1 class="vista-t">La compra</h1>
  ${P.meals.m5?.active !== false ? html`<p class="ojo suelto">${icono("aviso")} <span><b>El 1 de enero es festivo.</b> Deja comprada la comida de Año Nuevo antes: el 31 muchas tiendas cierran a media tarde.${ano.length ? ` ${ano.length === 1 ? "Queda 1 producto" : `Quedan ${ano.length} productos`} por comprar.` : ""}</span></p>` : ""}
  <section class="papel"><div class="dos">${campo("Comida", html`<select data-c="f-comida" id="f-comida">${opciones([["", "Todas"], ...comidas()], F.comida)}</select>`)}${campo("Quién compra", html`<select data-c="f-quien" id="f-quien">${opciones([["", "Todos"], ["yo", "Yo"], ["nadie", "Nadie aún"]], F.quien)}</select>`)}</div>
  <button class="b grande" data-a="producto">${icono("mas")} Añadir producto</button>
  ${falta.length ? html`<ul class="compra">${falta.map((s) => linea(s, hoy))}</ul>` : html`<p class="vacio">${todo.length ? "Nada pendiente con este filtro." : "La lista está vacía. Añade productos aquí, o los ingredientes de un plato confirmado desde su botón de opciones."}</p>`}
  ${hecho.length ? html`<details data-k="hecho" open><summary>Comprado (${hecho.length})</summary><ul class="compra">${hecho.map((s) => linea(s, hoy))}</ul></details>` : ""}</section>`;
}
function linea(s, hoy) {
  const P = S.P, u = D.yo(), b = s.buyer && P.members[s.buyer] ? s.buyer : null, puede = !b || b === u || mio(s), tarde = s.due && !s.bought && s.due <= hoy;
  const riesgo = !s.bought && s.meal === "m5" && (s.due || "") >= "2027-01-01";
  return html`<li class="${s.bought ? "ok" : ""}"><label class="marca-c"><input type="checkbox" data-c="comprado" data-id="${s.id}" ${s.bought ? html`checked` : ""} ${puede ? "" : html`disabled`}><span><b>${s.name}</b>${s.qty != null ? ` · ${L.cantidad(s.qty, s.unit || "")}` : ""}<small>${s.meal === "general" ? "General" : L.COMIDAS[s.meal].n} · ${b ? `${s.bought ? "lo compró" : "lo compra"} ${L.nombre(P, b)}` : "sin comprador"}${s.due ? html` · <span class="${tarde ? "tarde" : ""}">antes del ${fecha(s.due)}${tarde ? (s.due < hoy ? " (pasado)" : " (hoy)") : ""}</span>` : ""}</small>${riesgo ? html`<small class="tarde">Ese día es festivo: cómpralo antes.</small>` : ""}</span></label>
  <span class="fila junto">${!b && !s.bought ? html`<button class="b sec chico" data-a="compro" data-id="${s.id}">Lo compro</button>` : ""}${mio(s) || (b === u && !s.bought) ? html`<button class="b sec chico cuad" data-a="producto-mas" data-id="${s.id}" aria-label="Opciones de ${s.name}">${icono("puntos")}</button>` : ""}</span></li>`;
}
function formulario(id) {
  const s = id ? S.P.shopping[id] : { meal: F.comida || L.proxima(S.P, D.ahora()) || "general" };
  hoja(id ? "Editar producto" : "Añadir producto", html`<form>${campo("Producto", html`<input name="name" maxlength="80" value="${s.name}" required>`)}
  ${campo("Cantidad", html`<input name="qty" value="${s.qty != null ? L.cantidad(s.qty, s.unit || "") : ""}" maxlength="30" placeholder="1,5 kg · 2 l · 6">`, "Un número y, si quieres, la unidad.")}
  ${campo("Para", html`<select name="meal">${opciones(comidas(), s.meal)}</select>`)}
  <div class="dos">${campo("Lo compra", html`<select name="buyer">${opciones([["", "Nadie aún"], ...L.valores(S.P.members).map((x) => [x.id, x.name])], s.buyer && S.P.members[s.buyer] ? s.buyer : "")}</select>`)}${campo("Fecha límite", html`<select name="due">${opciones([["", "Sin fecha"], ["2026-12-29", "29 dic"], ["2026-12-30", "30 dic"], ["2026-12-31", "31 dic"], ["2027-01-01", "1 ene (festivo)"]], s.due)}</select>`)}</div><button type="submit" class="b grande">${id ? "Guardar" : "Añadir"}</button></form>`, (f) => {
    const name = f.name.value.trim(); if (!name) return false;
    let q = { qty: null, unit: "" }; const t = f.qty.value.trim();
    if (t) { const i = L.ingrediente(`${t} x`); if (i.qty == null || i.name !== "x") { const m = t.match(/^([\d.,/ ½¼¾]+)\s*(\p{L}[\p{L} ]*)$/u), n = m && L.numero(m[1]); if (n == null) { aviso("Escribe la cantidad como “2 kg” o “6”.", "mal"); return false; } q = L.unidad(n, m[2].slice(0, 20)); } else q = i; }
    const v = { name, qty: q.qty, unit: q.qty == null ? null : q.unit, meal: f.meal.value, buyer: f.buyer.value || null, due: f.due.value || null };
    if (id) return void haz(D.cambia(Object.fromEntries(Object.entries(v).map(([k, x]) => [`shopping/${id}/${k}`, x]))), "Guardado");
    haz(D.cambia({ [`shopping/${D.nuevoId()}`]: { ...v, by: D.yo(), createdAt: D.marca() } }), "Añadido a la compra");
  });
}
export const cambios = {
  "f-comida": (i) => (F.comida = i.value), "f-quien": (i) => (F.quien = i.value),
  comprado(i) { const id = i.dataset.id, s = S.P.shopping[id], c = { [`shopping/${id}/bought`]: i.checked }; if (i.checked && !(s.buyer && S.P.members[s.buyer])) c[`shopping/${id}/buyer`] = D.yo(); haz(D.cambia(c)); },
};
// En el menú de opciones de un plato confirmado.
export const extraPlato = (d, b) => (L.confirmado(d) && d.ingredients ? b("a-compra", S.P.shopAdded?.[d.id] ? "Volver a añadir a la compra" : "Añadir ingredientes a la compra") : null);
function ponIngredientes(id) {
  const d = { id, ...S.P.dishes[id] }, { sumar, crear } = L.unirIngredientes(S.P, d), c = {}, t = D.marca();
  for (const x of sumar) if (x.qty) c[`shopping/${x.id}/qty`] = D.suma(x.qty);
  for (const x of crear) c[`shopping/${D.nuevoId()}`] = { name: x.name.slice(0, 80), ...(x.qty == null ? {} : { qty: x.qty, unit: x.unit }), meal: d.meal, by: D.yo(), createdAt: t };
  if (!S.P.shopAdded?.[id]) c[`shopAdded/${id}`] = D.yo();
  haz(D.cambia(c), `Compra: ${crear.length} nuevos${sumar.length ? `, ${sumar.length} unidos a lo que ya había` : ""}`);
}
export const acciones = {
  producto: () => formulario(), "producto-editar": ({ id }) => formulario(id),
  compro: ({ id }) => haz(D.cambia({ [`shopping/${id}/buyer`]: D.yo() }), "Lo compras tú"),
  "no-compro": ({ id }) => { cierra(); return haz(D.cambia({ [`shopping/${id}/buyer`]: null }), "Queda sin comprador"); },
  "producto-mas"({ id }) { const s = S.P.shopping[id]; hoja(s.name, html`<div class="lista">${mio(s) ? html`<button class="b sec" data-a="producto-editar" data-id="${id}">Editar</button>` : ""}${s.buyer === D.yo() && !s.bought ? html`<button class="b sec" data-a="no-compro" data-id="${id}">Ya no lo compro</button>` : ""}${mio(s) ? html`<button class="b sec rojo" data-a="producto-borrar" data-id="${id}">Borrar</button>` : ""}</div>`); },
  "producto-borrar": ({ id }) => { cierra(); return haz(D.cambia({ [`shopping/${id}`]: null }), "Borrado"); },
  "a-compra"({ id }) { if (S.P.shopAdded?.[id]) confirma("¿Añadir otra vez?", "Los ingredientes de este plato ya se añadieron. Si sigues, se sumarán de nuevo.", "Añadir otra vez", () => ponIngredientes(id)); else { cierra(); ponIngredientes(id); } },
};
