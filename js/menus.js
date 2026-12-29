// Vista general, menú de cada comida y ficha de los platos.
import * as D from "./datos.js";
import * as L from "./logica.js";
import { html, icono, hoja, cierra, campo, opciones, fichas, marcadas, aviso, haz, confirma, $ } from "./ui.js";
const { S } = D;
const org = () => D.soyOrganizador();
export const abierto = (m) => org() || (S.P.meals[m]?.active !== false && !S.P.meals[m]?.closed);
const puedeEditar = (d) => org() || (d.proposer === D.yo() && abierto(d.meal));
const votos = (id) => Object.keys(S.P.votes?.[id] || {}).filter((u) => S.P.members[u]).length;
const nombres = (l) => [...new Set(l.map((x) => `${x.quien} (${x.que})`))].join(", ");

export function selector(actual, conTodas = true) {
  const pr = L.proxima(S.P, D.ahora());
  return html`<nav class="selector" aria-label="Elegir comida">${conTodas ? html`<button data-a="ir-comida" data-m="todas" class="sel todas" ${actual === "todas" ? html`aria-current="true"` : ""}><b>Todas</b><small>Vista general</small></button>` : ""}
  ${L.activas(S.P).map((m) => { const c = L.COMIDAS[m]; return html`<button data-a="ir-comida" data-m="${m}" class="sel c-${m}" ${actual === m ? html`aria-current="true"` : ""}><b>${c.tipo}</b><small>${c.dia}</small>${m === pr ? html`<i>Próxima</i>` : ""}</button>`; })}</nav>`;
}
export function general() {
  const P = S.P, pr = L.proxima(P, D.ahora());
  return html`<h1 class="vista-t">Los menús</h1><p class="fila"><button class="b oro sec" data-a="carta" data-m="todas">Carta de todas las comidas</button></p>${L.activas(P).map((m) => { const c = L.comidaDe(P, m), r = L.resumen(P, m);
    return html`<article class="papel tarjeta c-${m} ${m === "m4" ? "gala" : ""}"><header><p class="sobre">${m === pr ? "Próxima comida · " : ""}${c.dia}, ${P.meals[m].time}</p><h2><button class="plano" data-a="ir-comida" data-m="${m}">${c.n}</button></h2><p>${P.meals[m].place || "Lugar por decidir"}${P.meals[m].closed ? " · Menú cerrado" : ""}</p></header>
    <p><b>${r.n === 1 ? "1 asistente" : `${r.n} asistentes`}</b>${r.n ? `: ${r.gente.map((x) => x.name).join(", ")}` : ""}</p>
    <p><b>${r.platos.length === 1 ? "1 plato" : `${r.platos.length} platos`}</b>${r.platos.length ? `, ${((k) => `${k} ${k === 1 ? "confirmado" : "confirmados"}`)(r.platos.filter(L.confirmado).length)}` : ""}</p>
    ${r.falta.length ? html`<ul class="falta">${r.falta.map((x) => html`<li>${x}</li>`)}</ul>` : html`<p class="bien">No falta nada.</p>`}
    <button class="b sec" data-a="ir-comida" data-m="${m}">Ver el menú</button></article>`; })}`;
}
const alergiasDe = (g) => g.map((x) => { const l = [...Object.keys(x.allergies || {}).map((a) => L.ALERGENOS[a]), x.other].filter(Boolean); const v = x.diet === "vegano" || x.diet === "vegetariano" ? x.diet : ""; return l.length || v ? html`<li><b>${x.name}</b>: ${[v, l.length ? `alergia a ${l.join(", ")}` : ""].filter(Boolean).join("; ")}</li>` : ""; }).filter(Boolean);

export function comida(m, extraIA) {
  const P = S.P, c = L.COMIDAS[m], M = P.meals[m], r = L.resumen(P, m), al = alergiasDe(r.gente);
  return html`<article class="papel carta c-${m} ${m === "m4" ? "gala" : ""}"><header class="carta-cab"><p class="sobre">${c.lema}</p><h1>${c.n}</h1><p>${c.dia}, ${M.time} · ${M.place || "Lugar por decidir"}</p>
    ${M.closed ? html`<p class="cerrado">${icono("candado")} Menú cerrado</p>` : ""}${org() ? html`<div class="fila centro"><button class="b sec chico" data-a="comida" data-m="${m}">Hora y lugar</button><button class="b sec chico" data-a="cerrar-menu" data-m="${m}">${M.closed ? "Reabrir menú" : "Cerrar menú"}</button></div>` : ""}</header>
  <div class="gente"><p><b>${r.n === 1 ? "Va 1 persona" : `Van ${r.n} personas`}</b>${r.n ? `: ${r.gente.map((x) => x.name).join(", ")}` : ""}</p><button class="b sec chico" data-a="voy" data-m="${m}">${P.members[D.yo()]?.attending?.[m] ? "Voy ✓" : "Apuntarme"}</button></div>
  ${al.length ? html`<details class="caja" data-k="al-${m}" open><summary>Alergias y dietas</summary><ul>${al}</ul></details>` : ""}
  <details class="caja" data-k="falta-${m}" ${r.falta.length ? html`open` : ""}><summary>Qué falta${r.falta.length ? ` (${r.falta.length})` : ""}</summary>${r.falta.length ? html`<ul class="falta">${r.falta.map((x) => html`<li>${x}</li>`)}</ul>` : html`<p class="bien">Todo tiene responsable y hay raciones para todos.</p>`}${r.sinAlergenos ? html`<p class="ojo">${icono("aviso")} ${r.sinAlergenos === 1 ? "1 plato" : `${r.sinAlergenos} platos`} con alérgenos sin indicar</p>` : ""}</details>
  ${extraIA || ""}
  ${r.secciones.map(({ s, ds }) => html`<section class="sec-menu"><div class="sec-cab"><h2>${L.SECCIONES[s]}</h2>${abierto(m) ? html`<button class="b sec chico" data-a="nuevo" data-m="${m}" data-s="${s}" aria-label="Añadir a ${L.SECCIONES[s]}">${icono("mas")} Añadir</button>` : ""}</div>
    ${ds.length ? ds.sort((a, b) => votos(b.id) - votos(a.id)).map(ficha) : html`<p class="vacio">${s === "uvas" ? "Doce uvas por cabeza, matasuegras, gorritos…" : "Todavía nada por aquí."}</p>`}</section>`)}<p class="fila centro fin"><button class="b sec" data-a="carta" data-m="${m}">Ver la carta final</button></p></article>`;
}
export function lineasAviso(d) {
  const w = L.avisosPlato(S.P, d), r = [];
  if (w.choques.length) r.push(html`<p class="alerta">${icono("aviso")} <span><b>Choca con alergias:</b> ${nombres(w.choques)}</span></p>`);
  if (w.posibles.length) r.push(html`<p class="ojo">${icono("aviso")} <span><b>Podría llevar lo que no pueden tomar:</b> ${nombres(w.posibles)}. Preguntad.</span></p>`);
  if (w.dieta.length) r.push(html`<p class="ojo">${icono("aviso")} <span><b>No apto para:</b> ${nombres(w.dieta)}</span></p>`);
  if (w.sinIndicar) r.push(html`<p class="ojo">${icono("aviso")} <span>Alérgenos sin indicar</span></p>`);
  else r.push(html`<p class="nota">${d.allergenState === "none" ? "Sin alérgenos, según quien lo propone. Ante la duda, preguntad." : `Lleva: ${Object.keys(d.allergens || {}).map((a) => L.ALERGENOS[a]).join(", ")}${d.ai ? " (según la IA: revisadlo)" : ""}`}</p>`);
  if (w.dietaDesconocida) r.push(html`<p class="nota">Sin indicar si es vegetariano o vegano.</p>`);
  if (w.gustos.length) r.push(html`<p class="nota">No les gusta: ${nombres(w.gustos)}</p>`);
  return r;
}
function ficha(d) {
  const P = S.P, u = D.yo(), r = L.responsable(P, d), n = votos(d.id), mio = !!P.votes?.[d.id]?.[u];
  return html`<div class="plato e-${d.status}" id="p-${d.id}"><div class="plato-n"><h3>${d.name}</h3><span class="puntos"></span><span class="rac">${d.servings} rac.</span></div>
  <p class="meta"><span class="sello s-${d.status}">${L.ESTADOS[d.status]}</span>${d.diet && d.diet !== "carne" ? html`<span class="sello">${L.DIETAS[d.diet]}</span>` : ""}${d.leftover ? html`<span class="sello">Sobras de la ${L.COMIDAS[d.leftover].n.toLowerCase()}</span>` : ""}${d.ai ? html`<span class="sello">Idea de IA</span>` : ""}</p>
  <p class="meta t">Lo propone ${L.nombre(P, d.proposer)} · ${r ? html`<b>Lo trae ${L.nombre(P, r)}</b>` : html`<b>Sin responsable</b>`}</p>
  ${lineasAviso(d)}
  ${d.ingredients || d.notes ? html`<details data-k="d-${d.id}"><summary>Ingredientes y notas</summary>${d.ingredients ? html`<ul>${d.ingredients.split("\n").filter((x) => x.trim()).map((x) => html`<li>${x}</li>`)}</ul>` : ""}${d.notes ? html`<p class="pre">${d.notes}</p>` : ""}</details>` : ""}
  <div class="fila acc"><button class="b sec chico voto ${mio ? "on" : ""}" data-a="votar" data-id="${d.id}" aria-pressed="${mio ? "true" : "false"}" aria-label="Votar ${d.name}, ${n} votos" ${abierto(d.meal) && !(P.meals[d.meal].closed && !org()) ? "" : html`disabled`}>${icono("voto")} ${n}</button>
  ${!r ? html`<button class="b chico" data-a="pedir" data-id="${d.id}">Me lo pido</button>` : r === u ? html`<button class="b sec chico" data-a="soltar" data-id="${d.id}">Ya no lo llevo</button>` : ""}
  ${puedeEditar(d) && d.status === "propuesto" ? html`<button class="b chico" data-a="estado" data-id="${d.id}" data-e="confirmado">Confirmar</button>` : ""}
  <button class="b sec chico cuad" data-a="mas" data-id="${d.id}" aria-label="Más opciones de ${d.name}">${icono("puntos")}</button></div></div>`;
}

export function formPlato(d, m, s) {
  const P = S.P, nuevo = !d.id, estado0 = d.allergenState || "";
  const secc = (x) => opciones(L.seccionesDe(x).map((k) => [k, L.SECCIONES[k]]), s);
  hoja(nuevo ? "Nuevo plato" : "Editar plato", html`<form>${campo("Plato", html`<input name="name" maxlength="80" value="${d.name}" required placeholder="Croquetas de jamón">`)}
  <div class="dos">${campo("Sección", html`<select name="section">${secc(m)}</select>`)}${campo("Raciones", html`<input name="servings" type="number" inputmode="numeric" min="0" max="500" step="1" value="${d.servings ?? L.asistentes(P, m).length}" required>`)}</div>
  ${campo("Ingredientes, uno por línea", html`<textarea name="ingredients" maxlength="2000" rows="4" placeholder="200 g de jamón&#10;1 l de leche&#10;2 huevos">${d.ingredients}</textarea>`, "Con la cantidad delante se podrán sumar en la compra.")}
  <fieldset><legend>Alérgenos</legend><div class="fichas">${[["", "Sin indicar"], ["some", "Lleva alguno"], ["none", "No lleva"]].map(([v, l]) => html`<label class="ficha"><input type="radio" name="allergenState" value="${v}" ${estado0 === v ? html`checked` : ""}><span>${l}</span></label>`)}</div><div id="al-lista" ${estado0 === "some" ? "" : html`hidden`}>${fichas("allergens", Object.entries(L.ALERGENOS), d.allergens)}</div><p class="ojo" id="al-pista" hidden></p></fieldset>
  ${campo("Dieta", html`<select name="diet">${opciones([["", "Sin indicar"], ...Object.entries(L.DIETAS)], d.diet)}</select>`)}
  <div class="dos">${campo("Lo trae", html`<select name="bringer">${opciones([["", "Nadie aún"], ...L.valores(P.members).map((x) => [x.id, x.name])], L.responsable(P, d) || "")}</select>`)}${campo("Estado", html`<select name="status">${opciones(Object.entries(L.ESTADOS), d.status || "propuesto")}</select>`)}</div>
  ${L.IDS.indexOf(m) > 0 ? campo("Aprovecha sobras de", html`<select name="leftover">${opciones([["", "No"], ...L.activas(P).filter((x) => x < m).map((x) => [x, L.COMIDAS[x].n])], d.leftover)}</select>`) : ""}
  ${campo("Notas", html`<textarea name="notes" maxlength="600" rows="2">${d.notes}</textarea>`)}<button type="submit" class="b grande">${nuevo ? "Añadir al menú" : "Guardar"}</button></form>`, (f) => {
    const name = f.name.value.trim(); if (!name) return false;
    const est = f.allergenState.value, al = marcadas(f, "allergens");
    if (est === "some" && !al) { aviso("Marca qué alérgenos lleva, o elige otra opción.", "mal"); return false; }
    const v = { meal: m, section: f.section.value, name, servings: Math.round(+f.servings.value || 0), ingredients: f.ingredients.value.trim(), notes: f.notes.value.trim(), allergenState: est || null, allergens: est === "some" ? al : null, diet: f.diet.value || null, bringer: f.bringer.value || null, status: f.status.value, leftover: f.leftover?.value || null };
    if (nuevo) guardaNuevo(v); else haz(D.cambia(Object.fromEntries(Object.entries(v).map(([k, x]) => [`dishes/${d.id}/${k}`, x]))), "Plato guardado");
  });
  const f = $("#hoja form"), mira = () => {
    $("#al-lista").hidden = f.allergenState.value !== "some";
    const al = marcadas(f, "allergens") || {}, p = L.pistasAlergenos(`${f.name.value} ${f.ingredients.value} ${f.notes.value}`).filter((a) => f.allergenState.value !== "some" || !al[a]);
    $("#al-pista").hidden = !p.length; $("#al-pista").textContent = `Por los ingredientes, podría llevar: ${p.map((a) => L.ALERGENOS[a]).join(", ")}. Compruébalo.`;
  };
  f.addEventListener("input", mira); mira();
}
export function guardaNuevo(v, ok = "Plato añadido") {
  const id = D.nuevoId(), limpio = Object.fromEntries(Object.entries(v).filter(([, x]) => x != null && x !== ""));
  return haz(D.cambia({ [`dishes/${id}`]: { ...limpio, proposer: D.yo(), createdAt: D.marca() } }), ok);
}
export const extrasMas = [];
function destino(id, copiar) {
  const P = S.P, d = P.dishes[id];
  hoja(copiar ? "Copiar a otra comida" : "Mover a otra comida", html`<div class="lista">${L.activas(P).filter((m) => m !== d.meal && abierto(m)).map((m) => html`<button class="b sec" data-a="llevar" data-id="${id}" data-m="${m}" data-copia="${copiar ? 1 : ""}">${L.COMIDAS[m].n}</button>`)}</div>`);
}
export const acciones = {
  nuevo: ({ m, s }) => formPlato({}, m, s),
  editar: ({ id }) => { const d = S.P.dishes[id]; formPlato({ id, ...d }, d.meal, d.section); },
  votar: ({ id }) => haz(D.cambia({ [`votes/${id}/${D.yo()}`]: S.P.votes?.[id]?.[D.yo()] ? null : true })),
  pedir: ({ id }) => haz(D.cambia({ [`dishes/${id}/bringer`]: D.yo() }), "¡Tuyo! Tú lo traes"),
  soltar: ({ id }) => haz(D.cambia({ [`dishes/${id}/bringer`]: null }), "Queda libre"),
  estado: ({ id, e }) => { cierra(); return haz(D.cambia({ [`dishes/${id}/status`]: e }), `Plato ${L.ESTADOS[e].toLowerCase()}`); },
  mas({ id }) {
    const d = { id, ...S.P.dishes[id] }, ed = puedeEditar(d), u = D.yo(), b = (a, t, x = "", cls = "sec") => html`<button class="b ${cls}" data-a="${a}" data-id="${id}" ${x}>${t}</button>`;
    const est = (e) => b("estado", `Marcar como ${L.ESTADOS[e].toLowerCase()}`, html`data-e="${e}"`);
    const l = [ed && b("editar", "Editar"), ...["propuesto", "confirmado", "listo"].filter((e) => e !== d.status && (ed || (d.bringer === u && d.status !== "propuesto" && e !== "propuesto"))).map(est),
      ...extrasMas.map((f) => f(d, b, ed)), ed && b("mover", "Mover a otra comida"), b("duplicar", "Copiar a otra comida"),
      ed && L.activas(S.P).some((m) => m < d.meal) && b("sobras", d.leftover ? "Cambiar o quitar sobras" : "Aprovecha sobras de…"), ed && b("borrar", "Borrar plato", "", "sec rojo")].filter(Boolean);
    hoja(d.name, html`<div class="lista">${l}</div>`);
  },
  mover: ({ id }) => destino(id, false), duplicar: ({ id }) => destino(id, true),
  llevar({ id, m, copia }) {
    const d = S.P.dishes[id], section = L.seccionesDe(m).includes(d.section) ? d.section : "aperitivos", leftover = d.leftover && d.leftover < m ? d.leftover : null; cierra();
    if (copia) { const { proposer, createdAt, bringer, status, ...r } = d; return guardaNuevo({ ...r, meal: m, section, leftover, status: "propuesto" }, `Copiado a ${L.COMIDAS[m].n}`); }
    return haz(D.cambia({ [`dishes/${id}/meal`]: m, [`dishes/${id}/section`]: section, [`dishes/${id}/leftover`]: leftover, [`timing/${id}`]: null }), `Movido a ${L.COMIDAS[m].n}`);
  },
  sobras({ id }) { const d = S.P.dishes[id]; hoja("Sobras de una comida anterior", html`<div class="lista">${L.activas(S.P).filter((m) => m < d.meal).map((m) => html`<button class="b sec" data-a="pon-sobras" data-id="${id}" data-m="${m}">${L.COMIDAS[m].n}</button>`)}${d.leftover ? html`<button class="b sec" data-a="pon-sobras" data-id="${id}" data-m="">No aprovecha sobras</button>` : ""}</div>`); },
  "pon-sobras": ({ id, m }) => { cierra(); return haz(D.cambia({ [`dishes/${id}/leftover`]: m || null }), "Guardado"); },
  borrar({ id }) { confirma("¿Borrar este plato?", `“${S.P.dishes[id].name}” desaparecerá del menú con sus votos.`, "Borrar", () => haz(D.cambia({ [`dishes/${id}`]: null, [`votes/${id}`]: null, [`timing/${id}`]: null, [`shopAdded/${id}`]: null }), "Plato borrado")); },
  "cerrar-menu": ({ m }) => { const c = !S.P.meals[m].closed; return haz(D.cambia({ [`meals/${m}/closed`]: c }), c ? "Menú cerrado" : "Menú abierto"); },
  voy: ({ m }) => { const v = !S.P.members[D.yo()]?.attending?.[m]; return haz(D.cambia({ [`members/${D.yo()}/attending/${m}`]: v || null }), v ? "Apuntado" : "Ya no cuentas para esta comida"); },
};
