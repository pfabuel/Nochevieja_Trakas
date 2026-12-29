// Portada, entrada de invitados, perfil y ajustes.
import * as D from "./datos.js";
import * as L from "./logica.js";
import { html, icono, hoja, cierra, campo, opciones, fichas, marcadas, aviso, haz, confirma, $ } from "./ui.js";
const { S } = D;

export function portada() {
  const mias = L.valores(S.misFiestas).sort((a, b) => b.createdAt - a.createdAt);
  return html`<main class="portada"><p class="sobre">Del 30 de diciembre al 1 de enero</p><h1 class="titulo">Nochevieja <em>Trakas</em></h1>
  ${D.puedeCrear() ? html`<section class="papel"><h2>Tus fiestas</h2>
    ${mias.length ? html`<div class="lista">${mias.map((f) => html`<a class="b" href="#f=${f.id}">${f.title}</a>`)}</div>` : html`<p>Aún no has creado ninguna.</p>`}
    <button class="b ${mias.length ? "sec" : ""}" data-a="crear">${icono("mas")} Crear fiesta</button><button class="enlace" data-a="salir">Cerrar sesión</button></section>`
  : html`<section class="papel"><h2>¿Vienes invitado?</h2><p>Abre el enlace que te han mandado por WhatsApp. Si solo tienes el texto, pégalo aquí:</p>
    <form data-f="pegar" class="fila"><input name="u" aria-label="Enlace de la fiesta" placeholder="https://…#f=…" autocomplete="off" required><button class="b">Entrar</button></form>
    <button class="enlace" data-a="login">Soy el organizador</button></section>`}</main>`;
}
export function cargando(t = "Poniendo la mesa…") { return html`<p class="cargando">${t}</p>`; }
export const mensaje = (t, p) => html`<main class="portada"><section class="papel"><h1>${t}</h1><p>${p}</p><button class="enlace" data-a="login">Soy el organizador</button></section></main>`;

const P0 = () => ({ meals: S.meals || {} });
const casillas = (sel) => fichas("attending", L.activas(P0()).map((m) => [m, `${L.COMIDAS[m].n} · ${P0().meals[m]?.time || L.COMIDAS[m].hora}`]), sel);
const gustosForm = (x = {}) => html`${campo("Alimentación", html`<select name="diet">${opciones([["todo", "Como de todo"], ["vegetariano", "Vegetariano"], ["vegano", "Vegano"]], x.diet || "todo")}</select>`)}
  <fieldset><legend>Alergias o intolerancias</legend>${fichas("allergies", Object.entries(L.ALERGENOS), x.allergies)}</fieldset>
  ${campo("Otras alergias", html`<input name="other" maxlength="200" value="${x.other}" placeholder="kiwi, melocotón…">`, "Separadas por comas.")}
  ${campo("Lo que no te gusta", html`<input name="dislikes" maxlength="200" value="${x.dislikes}" placeholder="aceitunas, cebolla…">`)}
  <p class="nota">Lo verá todo el grupo. Si alguien usa la IA, se envía a Google sin nombres.</p>`;
const lee = (f) => ({ name: f.name.value.trim(), attending: marcadas(f, "attending"), diet: f.diet.value, allergies: marcadas(f, "allergies"), other: f.other.value.trim(), dislikes: f.dislikes.value.trim() });

export function apuntarse() {
  if (S.meta.joinOpen === false && S.meta.owner !== D.yo()) return mensaje("Entrada cerrada", "El organizador ha cerrado la entrada. Escríbele para que la abra un momento.");
  return html`<main class="portada"><p class="sobre">Estás invitado a</p><h1 class="titulo">${S.meta.title}</h1>
  <form class="papel" data-f="apuntarse">${campo("Tu nombre", html`<input name="name" id="ap-nombre" maxlength="30" autocomplete="given-name" required>`, "Para que los demás sepan quién eres.")}
  <fieldset><legend>¿A qué comidas vas?</legend>${casillas()}</fieldset>
  <details data-k="ap-gustos"><summary>Alergias y gustos</summary>${gustosForm()}</details>
  <button class="b grande">Entrar en la fiesta</button><p class="nota">Podrás cambiarlo todo después. Entra siempre desde este mismo móvil y navegador.</p></form>
  <button class="enlace" data-a="login">Soy el organizador</button></main>`;
}
export function perfil(uid = D.yo()) {
  const x = S.P.members[uid], mio = uid === D.yo();
  hoja(mio ? "Tu perfil" : `Perfil de ${x.name}`, html`<form>${campo("Nombre", html`<input name="name" maxlength="30" value="${x.name}" required>`)}
    <fieldset><legend>${mio ? "Voy a" : "Va a"}</legend>${casillas(x.attending)}</fieldset>${gustosForm(x)}<button type="submit" class="b">Guardar</button></form>`, (f) => {
    const v = lee(f); if (!v.name) { aviso("Escribe un nombre.", "mal"); return false; }
    // Conserva la asistencia a comidas desactivadas, que no salen en el formulario.
    for (const m of L.IDS) if (!L.activas(S.P).includes(m) && x.attending?.[m]) (v.attending ||= {})[m] = true;
    haz(D.cambia(Object.fromEntries(Object.entries(v).map(([k, y]) => [`members/${uid}/${k}`, y]))), "Perfil guardado");
  });
}
export const textoInvitacion = () => `¡Estás invitado a ${S.meta.title}! 🍇 Entra, di a qué comidas vienes y propón platos: ${D.enlace()}`;

export function ajustes(extraIA) {
  const P = S.P, org = D.soyOrganizador();
  return html`<h1 class="vista-t">Ajustes</h1>
  <section class="papel"><h2>Invitar</h2><p>Un solo enlace para las cinco comidas. Quien lo tenga puede entrar, así que mándalo solo al grupo.</p>
    <div class="fila"><a class="b" href="https://wa.me/?text=${encodeURIComponent(textoInvitacion())}" target="_blank" rel="noopener">${icono("whats")} Compartir por WhatsApp</a><button class="b sec" data-a="copiar">Copiar enlace</button></div>
    ${org ? html`<label class="inter"><input type="checkbox" data-c="entrada" ${P.meta.joinOpen !== false ? html`checked` : ""}><span>Permitir que entre gente nueva</span></label>` : ""}</section>
  ${org ? html`<section class="papel"><h2>Las comidas</h2>${L.IDS.map((m) => { const c = L.comidaDe(P, m); return html`<div class="renglon"><div><b>${c.n}</b><small>${c.active === false ? "No se hace" : `${P.meals[m].time} · ${c.place || "Sin lugar"}${c.closed ? " · Menú cerrado" : ""}`}</small></div><button class="b sec chico" data-a="comida" data-m="${m}" aria-label="Editar ${c.n}">Editar</button></div>`; })}</section>` : ""}
  <section class="papel"><h2>Quién viene</h2>${L.valores(P.members).sort((a, b) => a.name.localeCompare(b.name, "es")).map((x) => html`<div class="renglon"><div><b>${x.name}${x.id === P.meta.owner ? " · organiza" : ""}${x.id === D.yo() ? " (tú)" : ""}</b><small>${L.activas(P).filter((m) => x.attending?.[m]).map((m) => L.COMIDAS[m].n).join(", ") || "Ninguna comida marcada"}</small></div>${org || x.id === D.yo() ? html`<div class="fila junto"><button class="b sec chico" data-a="perfil" data-u="${x.id}">Editar</button>${org && x.id !== D.yo() ? html`<button class="b sec chico rojo" data-a="expulsar" data-u="${x.id}">Expulsar</button>` : ""}</div>` : ""}</div>`)}
    ${org && P.banned ? html`<h3>Expulsados</h3>${L.valores(P.banned).map((x) => html`<div class="renglon"><b>${x.name}</b><button class="b sec chico" data-a="readmitir" data-u="${x.id}">Dejar volver</button></div>`)}` : ""}</section>
  ${extraIA || ""}
  ${org ? html`<section class="papel"><h2>La fiesta</h2><div class="fila"><button class="b sec" data-a="titulo">Cambiar el nombre</button><a class="b sec" href="#">Mis fiestas</a><button class="b sec" data-a="salir">Cerrar sesión</button><button class="b sec rojo" data-a="borrar-fiesta">Borrar la fiesta</button></div></section>`
    : html`<p class="nota claro"><button class="enlace" data-a="login">Soy el organizador</button></p>`}`;
}

export const acciones = {
  crear() {
    hoja("Crear fiesta", html`<form>${campo("Nombre de la fiesta", html`<input name="title" maxlength="60" value="Nochevieja Trakas" required>`)}${campo("Tu nombre", html`<input name="name" maxlength="30" autocomplete="given-name" required>`)}<p class="nota">Las cinco comidas vienen ya preparadas. Podrás cambiar la hora y el lugar en Ajustes.</p><button type="submit" class="b grande">Crear</button></form>`, async (f) => {
      const c = D.codigoNuevo(), u = D.yo(), title = f.title.value.trim(), name = f.name.value.trim(); if (!title || !name) return false;
      const t = D.marca(), todas = Object.fromEntries(L.IDS.map((m) => [m, true]));
      await D.cambiaRaiz({ [`parties/${c}`]: { meta: { owner: u, title, createdAt: t, joinOpen: true }, meals: Object.fromEntries(L.IDS.map((m) => [m, { active: true, closed: false, time: L.COMIDAS[m].hora, place: "" }])), members: { [u]: { name, joinedAt: t, attending: todas, diet: "todo" } }, ai: { enabled: false, model: "gemini-3.8-flash" } }, [`owners/${u}/${c}`]: { title, createdAt: t } });
      location.hash = `f=${c}`; aviso("¡Fiesta creada!");
    });
  },
  login() {
    hoja("Entrar como organizador", html`<form>${campo("Email", html`<input name="email" type="email" autocomplete="username" required>`)}${campo("Contraseña", html`<input name="pass" type="password" autocomplete="current-password" required>`)}<div class="fila"><button type="submit" class="b">Entrar</button><button type="button" class="enlace" data-a="recuperar">He olvidado la contraseña</button></div></form>`, async (f) => {
      await D.entrar(f.email.value.trim(), f.pass.value); if (!D.puedeCrear()) aviso("Esta cuenta no es la del organizador.", "mal");
    });
  },
  recuperar() { const e = $("#hoja [name=email]").value.trim(); if (!e) return aviso("Escribe antes tu email.", "mal"); haz(D.recuperar(e), "Si el email es correcto, te llegará un mensaje."); },
  salir() { haz(D.salir().then(() => { try { localStorage.removeItem("fiesta"); } catch {} location.hash = ""; }), "Sesión cerrada"); },
  perfil: (d) => perfil(d.u || D.yo()),
  copiar() { navigator.clipboard?.writeText(D.enlace()).then(() => aviso("Enlace copiado"), () => hoja("Copia el enlace", html`<input readonly value="${D.enlace()}">`)); },
  comida({ m }) {
    const c = S.P.meals[m];
    hoja(L.COMIDAS[m].n, html`<form>${campo("Hora", html`<input name="time" type="time" value="${c.time}" required>`)}${campo("Lugar", html`<input name="place" maxlength="120" value="${c.place}" placeholder="Casa de…">`)}
      <label class="inter"><input type="checkbox" name="active" ${c.active ? html`checked` : ""}><span>Esta comida se hace</span></label><label class="inter"><input type="checkbox" name="closed" ${c.closed ? html`checked` : ""}><span>Menú cerrado: los invitados ya no pueden cambiar platos ni votar</span></label><button type="submit" class="b">Guardar</button></form>`,
    (f) => { haz(D.cambia({ [`meals/${m}`]: { time: f.time.value, place: f.place.value.trim(), active: f.active.checked, closed: f.closed.checked } }), "Comida guardada"); });
  },
  expulsar({ u }) {
    const x = S.P.members[u];
    confirma(`¿Expulsar a ${x.name}?`, "Dejará de ver la fiesta y sus encargos quedarán libres. Sus platos y gastos se conservan. Si guarda el enlace podría volver a entrar con otro navegador: para evitarlo, desactiva también la entrada de gente nueva.", "Expulsar", () => {
      const c = { [`members/${u}`]: null, [`banned/${u}`]: { name: x.name, at: D.marca() } };
      for (const d of L.valores(S.P.dishes)) if (d.bringer === u) c[`dishes/${d.id}/bringer`] = null;
      for (const s of L.valores(S.P.shopping)) if (s.buyer === u && !s.bought) c[`shopping/${s.id}/buyer`] = null;
      haz(D.cambia(c), `${x.name} ya no está en la fiesta`);
    });
  },
  readmitir: ({ u }) => haz(D.cambia({ [`banned/${u}`]: null }), "Ya puede volver a apuntarse"),
  titulo() { hoja("Nombre de la fiesta", html`<form>${campo("Nombre", html`<input name="t" maxlength="60" value="${S.P.meta.title}" required>`)}<button type="submit" class="b">Guardar</button></form>`, (f) => { const t = f.t.value.trim(); if (!t) return false; haz(D.cambiaRaiz({ [`parties/${S.code}/meta/title`]: t, [`owners/${D.yo()}/${S.code}/title`]: t }), "Nombre cambiado"); }); },
  "borrar-fiesta"() {
    confirma("¿Borrar la fiesta?", "Se borran para todos los menús, la compra, los gastos y la clave de Gemini. No se puede deshacer.", "Borrar todo", () => {
      const c = S.code; haz(D.cambiaRaiz({ [`parties/${c}`]: null, [`secrets/${c}/gemini`]: null, [`resolutions/${c}`]: null, [`aiUse/${c}`]: null, [`owners/${D.yo()}/${c}`]: null }).then(() => { location.hash = ""; }), "Fiesta borrada");
    });
  },
};
export const cambios = { entrada: (i) => haz(D.cambia({ "meta/joinOpen": i.checked }), i.checked ? "Entrada abierta" : "Entrada cerrada") };
export const formularios = {
  pegar(f) { const c = f.u.value.match(/(?:#f=)?([A-Za-z0-9]{24,40})\s*$/)?.[1]; if (c) location.hash = `f=${c}`; else aviso("Ese enlace no parece completo.", "mal"); },
  async apuntarse(f) {
    const v = lee(f); if (!v.name) return aviso("Escribe tu nombre.", "mal"); if (!v.attending) return aviso("Marca al menos una comida.", "mal");
    const ok = await haz(D.cambia({ [`members/${D.yo()}`]: { ...v, joinedAt: D.marca() } }), `¡Hola, ${v.name}!`);
    if (ok) window.scrollTo(0, 0);
  },
};
