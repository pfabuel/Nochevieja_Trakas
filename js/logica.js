// Datos fijos y cálculos puros (sin pantalla ni Firebase), para poder probarlos.
export const COMIDAS = {
  m1: { n: "Comida del 30", largo: "Comida del 30 de diciembre", dia: "30 dic", tipo: "Comida", date: "2026-12-30", hora: "14:30", lema: "Se abre el telón" },
  m2: { n: "Cena del 30", largo: "Cena del 30 de diciembre", dia: "30 dic", tipo: "Cena", date: "2026-12-30", hora: "21:30", lema: "La víspera de la víspera" },
  m3: { n: "Comida del 31", largo: "Comida del 31 de diciembre", dia: "31 dic", tipo: "Comida", date: "2026-12-31", hora: "14:00", lema: "Ligera, que luego hay cena" },
  m4: { n: "Cena de Nochevieja", largo: "Cena de Nochevieja", dia: "31 dic", tipo: "Nochevieja", date: "2026-12-31", hora: "21:00", lema: "La gran noche" },
  m5: { n: "Comida de Año Nuevo", largo: "Comida de Año Nuevo", dia: "1 ene", tipo: "Año Nuevo", date: "2027-01-01", hora: "14:30", lema: "Despacito y con caldo" },
};
export const IDS = Object.keys(COMIDAS);
export const SECCIONES = { aperitivos: "Aperitivos", entrantes: "Entrantes", principales: "Principales", postres: "Postres", bebidas: "Bebidas", uvas: "Uvas y cotillón", resopon: "Resopón" };
export const seccionesDe = (m) => Object.keys(SECCIONES).filter((s) => m === "m4" || (s !== "uvas" && s !== "resopon"));
export const ALERGENOS = { gluten: "Gluten", crustaceos: "Crustáceos", huevos: "Huevo", pescado: "Pescado", cacahuetes: "Cacahuete", soja: "Soja", lacteos: "Lácteos", frutos: "Frutos secos", apio: "Apio", mostaza: "Mostaza", sesamo: "Sésamo", sulfitos: "Sulfitos", altramuces: "Altramuces", moluscos: "Moluscos" };
export const ESTADOS = { propuesto: "Propuesto", confirmado: "Confirmado", listo: "Listo" };
export const DIETAS = { carne: "Lleva carne o pescado", vegetariano: "Vegetariano", vegano: "Vegano" };
export const CAMPANADAS = Date.parse("2027-01-01T00:00:00+01:00");
export const LIMITE_IA = 10;

export const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
export const valores = (o) => Object.entries(o || {}).map(([id, v]) => ({ id, ...v }));
export const comidaDe = (P, m) => ({ ...COMIDAS[m], id: m, hora: COMIDAS[m].hora, ...(P.meals?.[m] || {}) });
export const activas = (P) => IDS.filter((m) => P.meals?.[m]?.active !== false);
export const instante = (P, m) => Date.parse(`${COMIDAS[m].date}T${P.meals?.[m]?.time || COMIDAS[m].hora}:00+01:00`);
// Una comida sigue siendo "la próxima" hasta 3 horas después de empezar.
export const proxima = (P, ahora) => activas(P).find((m) => ahora < instante(P, m) + 3 * 3600e3) || null;
export const asistentes = (P, m) => valores(P.members).filter((x) => x.attending?.[m]).sort((a, b) => a.name.localeCompare(b.name, "es"));
export const nombre = (P, uid) => P.members?.[uid]?.name || (P.banned?.[uid] ? `${P.banned[uid].name} (ya no está)` : "Alguien que ya no está");
export const responsable = (P, d) => (d.bringer && P.members?.[d.bringer] ? d.bringer : null);
export const platosDe = (P, m) => valores(P.dishes).filter((d) => d.meal === m).sort((a, b) => a.createdAt - b.createdAt);
export const confirmado = (d) => d.status === "confirmado" || d.status === "listo";

// ---------- Alérgenos ----------
const PISTAS = {
  gluten: "harina|pan|panes|trigo|pasta|macarrones|espaguetis|lasana|canelones|hojaldre|empanada|empanadas|empanadillas|croqueta|croquetas|cerveza|cervezas|cuscus|semola|galleta|galletas|bizcocho|rebozado|rebozados|tostada|tostadas|pan rallado|turron de galleta|roscon|mantecado|mantecados|polvoron|polvorones|picos|regana|fideos|fideua|cebada|centeno",
  crustaceos: "gamba|gambas|gambon|gambones|langostino|langostinos|cigala|cigalas|bogavante|langosta|cangrejo|necora|necoras|buey de mar|marisco|mariscos|carabinero|carabineros|centollo|txangurro",
  huevos: "huevo|huevos|mayonesa|alioli|tortilla|merengue|yema|yemas|clara de huevo|ensaladilla|bizcocho|flan|natillas|croqueta|croquetas",
  pescado: "pescado|bacalao|merluza|salmon|atun|bonito|anchoa|anchoas|boqueron|boquerones|lubina|dorada|besugo|rape|sardina|sardinas|gula|gulas|surimi|ventresca|caviar|trucha",
  cacahuetes: "cacahuete|cacahuetes|crema de cacahuete", soja: "soja|tofu|edamame|miso|tempeh|teriyaki",
  lacteos: "leche|queso|quesos|nata|mantequilla|yogur|bechamel|mascarpone|mozzarella|parmesano|croqueta|croquetas|helado|requeson|cuajada|roquefort|burrata|natillas|flan|leche condensada|tarta de queso",
  frutos: "almendra|almendras|nuez|nueces|avellana|avellanas|pistacho|pistachos|anacardo|anacardos|turron|turrones|mazapan|mazapanes|praline|polvoron|polvorones|mantecado|mantecados|romesco|ajoblanco|frutos secos",
  apio: "apio", mostaza: "mostaza|vinagreta de mostaza", sesamo: "sesamo|tahini|tahina|hummus",
  sulfitos: "vino|vinos|cava|sidra|champan|vermut|vermu|orejones|vinagre|pasas", altramuces: "altramuz|altramuces",
  moluscos: "mejillon|mejillones|almeja|almejas|pulpo|calamar|calamares|sepia|chipiron|chipirones|vieira|vieiras|berberecho|berberechos|ostra|ostras|navaja|navajas|zamburina|zamburinas",
};
const contiene = (texto, palabra) => new RegExp(`(^|[^a-z0-9])(${palabra})(?![a-z0-9])`).test(texto);
export const textoPlato = (d) => norm(`${d.name} ${d.ingredients || ""} ${d.notes || ""}`);
export const pistasAlergenos = (texto) => { const t = norm(texto); return Object.keys(PISTAS).filter((a) => contiene(t, PISTAS[a])); };
const trozos = (s) => norm(s).split(/[,;.\n/]| y | e | ni /).map((x) => x.replace(/^(el|la|los|las|al|a la|a los|a las|alergia a|alergica? a|nada de|no) /, "").trim()).filter((x) => x.length > 2);
const parecido = (texto, frase) => { const r = frase.replace(/[^a-z0-9 ]/g, "").trim().replace(/(es|s)$/, ""); return r.length > 2 && contiene(texto, `${r}(s|es)?`); };

export function avisosPlato(P, d) {
  const t = textoPlato(d), pistas = pistasAlergenos(t), sinIndicar = d.allergenState !== "some" && d.allergenState !== "none";
  const choques = [], posibles = [], gustos = [], dieta = []; let dietaDesconocida = false;
  for (const p of asistentes(P, d.meal)) {
    for (const a of Object.keys(p.allergies || {})) {
      if (d.allergens?.[a]) choques.push({ quien: p.name, que: ALERGENOS[a] });
      else if (pistas.includes(a)) posibles.push({ quien: p.name, que: ALERGENOS[a] });
    }
    for (const o of trozos(p.other)) if (parecido(t, o)) choques.push({ quien: p.name, que: o });
    for (const g of trozos(p.dislikes)) if (parecido(t, g)) gustos.push({ quien: p.name, que: g });
    if (p.diet === "vegano" || p.diet === "vegetariano") {
      if (d.diet === "carne" || (p.diet === "vegano" && d.diet === "vegetariano")) dieta.push({ quien: p.name, que: p.diet });
      else if (!d.diet) dietaDesconocida = true;
    }
  }
  return { choques, posibles, gustos, dieta, dietaDesconocida, sinIndicar };
}

export function resumen(P, m) {
  const gente = asistentes(P, m), n = gente.length, platos = platosDe(P, m), falta = [];
  const secciones = seccionesDe(m).map((s) => {
    const ds = platos.filter((d) => d.section === s);
    const firmes = ds.filter(confirmado).reduce((t, d) => t + (d.servings || 0), 0), todas = ds.reduce((t, d) => t + (d.servings || 0), 0);
    return { s, ds, firmes, todas, vacia: !ds.length, corta: ds.length > 0 && firmes < n };
  });
  const sinResponsable = platos.filter((d) => !responsable(P, d));
  if (!n) falta.push("Nadie se ha apuntado todavía");
  const vacias = secciones.filter((x) => x.vacia);
  if (vacias.length) falta.push(`Secciones vacías: ${vacias.map((x) => SECCIONES[x.s].toLowerCase()).join(", ")}`);
  if (sinResponsable.length) falta.push(`${sinResponsable.length === 1 ? "1 plato sin responsable" : sinResponsable.length + " platos sin responsable"}: ${sinResponsable.map((d) => d.name).join(", ")}`);
  for (const x of secciones) if (x.corta) falta.push(`${SECCIONES[x.s]}: ${x.firmes} raciones confirmadas para ${n}${x.todas > x.firmes ? ` (${x.todas} contando lo propuesto)` : ""}`);
  const sinAlergenos = platos.filter((d) => avisosPlato(P, d).sinIndicar).length;
  return { gente, n, platos, secciones, sinResponsable, vacias, falta, sinAlergenos };
}

// ---------- Ingredientes y compra ----------
const UNIDADES = [
  ["g", "g|gr|grs|gramo|gramos", "g", 1], ["kg", "kg|kgs|kilo|kilos", "g", 1000],
  ["ml", "ml|mililitros", "ml", 1], ["cl", "cl", "ml", 10], ["dl", "dl", "ml", 100], ["l", "l|litro|litros", "ml", 1000],
  ["cucharada", "cucharada|cucharadas|cda|cdas", "cucharadas", 1], ["cucharadita", "cucharadita|cucharaditas|cdta|cdtas", "cucharaditas", 1],
  ["lata", "lata|latas", "latas", 1], ["bote", "bote|botes|tarro|tarros", "botes", 1], ["paquete", "paquete|paquetes|bolsa|bolsas", "paquetes", 1],
  ["botella", "botella|botellas", "botellas", 1], ["diente", "diente|dientes", "dientes", 1], ["loncha", "loncha|lonchas", "lonchas", 1],
  ["manojo", "manojo|manojos", "manojos", 1], ["docena", "docena|docenas", "ud", 12], ["ud", "ud|uds|unidad|unidades", "ud", 1],
];
const RE_U = new RegExp(`^(${UNIDADES.map((u) => u[1]).join("|")})\\.?(?=\\s|$)\\s*`, "i");
export function unidad(q, u) {
  const n = norm(u); if (!n) return { qty: q, unit: "" };
  const f = UNIDADES.find((x) => x[1].split("|").includes(n));
  return f ? { qty: q * f[3], unit: f[2] } : { qty: q, unit: n };
}
export function numero(s) {
  s = String(s ?? "").trim().replace("½", " 1/2").replace("¼", " 1/4").replace("¾", " 3/4").trim();
  let m = s.match(/^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/); if (m && +m[3]) return (+m[1] || 0) + m[2] / m[3];
  s = /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, "") : s.replace(",", ".");
  return /^\d+(\.\d+)?$/.test(s) ? +s : null;
}
// "200 g de harina" → {qty:200, unit:"g", name:"harina"}
export function ingrediente(linea) {
  const s = linea.replace(/^[\s\-•*·]+/, "").replace(/\s+/g, " ").trim(); if (!s) return null;
  const m = s.match(/^((?:\d+\s+)?\d+\s*\/\s*\d+|\d+(?:[.,]\d+)?\s?[½¼¾]?|[½¼¾])\s*(.*)$/);
  if (!m || !m[2]) return { name: s, qty: null, unit: "" };
  const u = m[2].match(RE_U), resto = (u ? m[2].slice(u[0].length) : m[2]).replace(/^(de|del) /i, "").trim();
  if (!resto) return { name: s, qty: null, unit: "" };
  return { name: resto, ...unidad(numero(m[1]) ?? 0, u ? u[1] : "ud") };
}
export const ingredientes = (t) => String(t || "").split("\n").map(ingrediente).filter(Boolean);
export const claveProducto = (n) => norm(n).split(" ").map((w) => (w.length > 3 ? w.replace(/s$/, "").replace(/([nrldzjc])e$/, "$1").replace(/c$/, "z") : w)).join(" ");
export const cantidad = (q, u) => {
  if (q == null) return ""; let [x, y] = [q, u];
  if (u === "g" && q >= 1000) [x, y] = [q / 1000, "kg"]; if (u === "ml" && q >= 1000) [x, y] = [q / 1000, "l"];
  if (x === 1 && y.length > 3) y = y.replace(/s$/, "");
  return `${x.toLocaleString("es-ES", { maximumFractionDigits: 2, useGrouping: false })}${y ? " " + y : ""}`;
};
// Une lo repetido con la misma unidad y comida. Devuelve qué sumar y qué crear.
export function unirIngredientes(P, d) {
  const juntos = new Map();
  for (const i of ingredientes(d.ingredients)) {
    const k = claveProducto(i.name) + "|" + i.unit, y = juntos.get(k);
    if (y) y.qty = y.qty == null && i.qty == null ? null : (y.qty || 0) + (i.qty || 0); else juntos.set(k, { ...i });
  }
  const sumar = [], crear = [];
  for (const [k, i] of juntos) {
    const ya = valores(P.shopping).find((s) => s.meal === d.meal && !s.bought && claveProducto(s.name) + "|" + (s.unit || "") === k && (s.qty == null) === (i.qty == null));
    if (ya) sumar.push({ id: ya.id, qty: i.qty }); else crear.push(i);
  }
  return { sumar, crear };
}

// ---------- Gastos, siempre en céntimos enteros ----------
export function centimos(s) {
  s = String(s ?? "").replace(/[€\s]/g, ""); if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)) s = s.replace(/\./g, "");
  const m = s.match(/^(\d{1,6})(?:[.,](\d{1,2}))?$/); return m ? +m[1] * 100 + +(m[2] || "0").padEnd(2, "0") : null;
}
export const euros = (c) => (c / 100).toLocaleString("es-ES", { style: "currency", currency: "EUR" });
export function reparto(P, g) {
  if (g.split) return Object.keys(g.split).sort();
  const quien = g.meal === "general" ? valores(P.members).filter((x) => activas(P).some((m) => x.attending?.[m])) : asistentes(P, g.meal);
  return quien.length ? quien.map((x) => x.id).sort() : [g.payer];
}
export function partes(P, g) {
  const q = reparto(P, g), base = Math.floor(g.cents / q.length), resto = g.cents - base * q.length;
  // Los céntimos sueltos rotan según el gasto, para que no le toquen siempre al mismo.
  const giro = [...String(g.id || "")].reduce((t, c) => (t * 31 + c.charCodeAt(0)) >>> 0, 0) % q.length;
  return Object.fromEntries(q.map((u, i) => [u, base + ((i - giro + q.length) % q.length < resto ? 1 : 0)]));
}
export function saldos(P) {
  const s = {}; const mas = (u, c) => (s[u] = (s[u] || 0) + c);
  for (const g of valores(P.expenses)) { mas(g.payer, g.cents); for (const [u, c] of Object.entries(partes(P, g))) mas(u, -c); }
  for (const p of valores(P.payments)) { mas(p.from, p.cents); mas(p.to, -p.cents); }
  return s;
}
// Menor número de pagos: se busca el máximo de grupos que se saldan entre sí
// (cada grupo de k personas necesita k-1 pagos). Exacto hasta 16 personas con saldo.
export function pagos(s) {
  const v = Object.entries(s).filter(([, c]) => c).sort(([a], [b]) => (a < b ? -1 : 1)), n = v.length; if (!n) return [];
  let grupos = [];
  if (n <= 16) {
    const T = 1 << n, suma = new Float64Array(T), mejor = new Uint8Array(T), previo = new Int8Array(T);
    for (let k = 1; k < T; k++) {
      const b = 31 - Math.clz32(k & -k); suma[k] = suma[k & (k - 1)] + v[b][1];
      let mx = -1, pr = 0; for (let i = 0; i < n; i++) if (k & (1 << i)) { const x = mejor[k ^ (1 << i)]; if (x > mx) { mx = x; pr = i; } }
      mejor[k] = mx + (suma[k] === 0 ? 1 : 0); previo[k] = pr;
    }
    let k = T - 1, g = []; while (k) { if (suma[k] === 0 && g.length) { grupos.push(g); g = []; } g.push(v[previo[k]]); k ^= 1 << previo[k]; } grupos.push(g);
  } else grupos = [v];
  const r = [];
  for (const g of grupos) {
    const debe = g.filter((x) => x[1] < 0).map(([u, c]) => [u, -c]), cobra = g.filter((x) => x[1] > 0).map((x) => [...x]);
    while (debe.length && cobra.length) {
      debe.sort((a, b) => b[1] - a[1]); cobra.sort((a, b) => b[1] - a[1]);
      const c = Math.min(debe[0][1], cobra[0][1]); r.push({ from: debe[0][0], to: cobra[0][0], cents: c });
      if (!(debe[0][1] -= c)) debe.shift(); if (!(cobra[0][1] -= c)) cobra.shift();
    }
  }
  return r;
}

// ---------- Horario ----------
export const minutos = (s) => Date.parse(s + ":00+01:00") / 60000;
export const sumaMin = (s, m) => new Date(minutos(s) * 60000 + 3600e3 + m * 60000).toISOString().slice(0, 16);
export function choquesHorno(P) {
  const h = Object.entries(P.timing || {}).filter(([id, t]) => t.ovenAt && t.ovenMin && P.dishes?.[id] && P.meals?.[P.dishes[id].meal]?.active !== false)
    .map(([id, t]) => ({ id, d: P.dishes[id], a: minutos(t.ovenAt), b: minutos(t.ovenAt) + t.ovenMin, casa: norm(P.meals?.[P.dishes[id].meal]?.place) })).sort((x, y) => x.a - y.a);
  const r = [];
  for (let i = 0; i < h.length; i++) for (let j = i + 1; j < h.length; j++) {
    const x = h[i], y = h[j], otraCasa = x.d.meal !== y.d.meal && x.casa && y.casa && x.casa !== y.casa;
    if (y.a < x.b && !otraCasa) r.push([x, y]);
  }
  return r;
}

// ---------- Premios ----------
export function ganadores(P, premio) {
  const c = {};
  for (const [u, id] of Object.entries(P.awards?.[premio] || {})) {
    const d = P.dishes?.[id];
    if (P.members?.[u] && d && confirmado(d) && P.meals?.[d.meal]?.active !== false && d.proposer !== u && d.bringer !== u && (premio === "best" || (d.meal === premio && P.members[u].attending?.[premio]))) c[id] = (c[id] || 0) + 1;
  }
  const l = Object.entries(c).map(([id, votos]) => ({ id, votos, d: P.dishes[id] })).sort((a, b) => b.votos - a.votos);
  return { lista: l, primeros: l.filter((x) => x.votos === l[0]?.votos), total: l.reduce((t, x) => t + x.votos, 0) };
}
