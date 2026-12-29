// Conexión con Firebase: sesión, lectura en directo y escritura.
import { initializeApp } from "../vendor/firebase-app.js";
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, inMemoryPersistence, connectAuthEmulator, onAuthStateChanged, signInAnonymously, signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from "../vendor/firebase-auth.js";
import { getDatabase, connectDatabaseEmulator, ref, onValue, get, update, push, increment, serverTimestamp } from "../vendor/firebase-database.js";
import { firebaseConfig, LOCAL, ORGANIZADOR } from "./config.js";

const app = initializeApp(firebaseConfig);
const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence, inMemoryPersistence] });
auth.languageCode = "es";
const db = getDatabase(app);
if (LOCAL) { connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true }); connectDatabaseEmulator(db, "127.0.0.1", 9000); }

// S es el único estado de la aplicación.
export const S = { user: undefined, code: null, meta: undefined, soyMiembro: undefined, expulsado: false, P: null, conectado: true, error: null, desfase: 0, propositos: null, miProposito: undefined, usoIA: 0, misFiestas: null };
let avisar = () => {};
export const alCambiar = (f) => (avisar = f);
export const ahora = () => Date.now() + S.desfase;
export const yo = () => S.user?.uid;
export const soyOrganizador = () => !!S.user && S.meta?.owner === S.user.uid;
export const puedeCrear = () => S.user?.uid === ORGANIZADOR;
export const diaMadrid = () => new Date(ahora()).toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" });

const escuchas = {};
function escucha(clave, ruta, ok, mal) { suelta(clave); escuchas[clave] = onValue(ref(db, ruta), (s) => { ok(s.val()); avisar(clave); }, (e) => { delete escuchas[clave]; mal?.(e); avisar(clave); }); }
function suelta(clave) { escuchas[clave]?.(); delete escuchas[clave]; }
const sueltaTodo = () => Object.keys(escuchas).forEach(suelta);

let caida;
onValue(ref(db, ".info/connected"), (s) => { clearTimeout(caida); if (s.val()) { S.conectado = true; avisar("conexion"); } else caida = setTimeout(() => { S.conectado = false; avisar("conexion"); }, 4000); });
onValue(ref(db, ".info/serverTimeOffset"), (s) => { S.desfase = s.val() || 0; });

onAuthStateChanged(auth, async (u) => {
  sueltaTodo(); Object.assign(S, { user: u, P: null, meta: undefined, soyMiembro: undefined, expulsado: false, propositos: null, miProposito: undefined, misFiestas: null });
  if (!u && S.code && !cerrando) { try { await signInAnonymously(auth); return; } catch (e) { S.error = e; } }
  avisar("sesion"); if (u) enlaza();
});
let cerrando = false;
export async function abreFiesta(code) {
  if (code === S.code && S.meta) return;
  sueltaTodo(); cerrando = false; Object.assign(S, { code, P: null, meta: undefined, soyMiembro: undefined, expulsado: false, error: null, propositos: null, miProposito: undefined });
  if (S.user) enlaza(); else if (S.user === null && code) { try { await signInAnonymously(auth); } catch (e) { S.error = e; avisar("sesion"); } }
  avisar("fiesta");
}
function enlaza() {
  const u = yo(), c = S.code;
  if (puedeCrear()) escucha("mias", `owners/${u}`, (v) => (S.misFiestas = v || {}));
  if (!c) return;
  const falla = (e) => (S.error = e);
  escucha("meta", `parties/${c}/meta`, (v) => { S.meta = v; if (v?.owner === u) entra(); }, falla);
  escucha("meals", `parties/${c}/meals`, (v) => { S.meals = v || {}; });
  escucha("ban", `parties/${c}/banned/${u}`, (v) => (S.expulsado = !!v));
  escucha("yo", `parties/${c}/members/${u}`, (v) => { S.soyMiembro = !!v; if (v) entra(); else if (S.meta?.owner !== u) { suelta("todo"); S.P = null; } });
}
function entra() {
  const c = S.code, u = yo(); if (escuchas.todo) return;
  escucha("todo", `parties/${c}`, (v) => (S.P = v), () => { S.P = null; });
  escucha("uso", `aiUse/${c}/${u}/${diaMadrid()}`, (v) => (S.usoIA = v || 0));
  escucha("miProp", `resolutions/${c}/${u}`, (v) => (S.miProposito = v));
}
// Hasta medianoche el servidor rechaza esta lectura; se pide solo cuando toca.
let intento = 0;
export function escuchaPropositos() { if (!escuchas.props && S.P && Date.now() - intento > 5000 && (intento = Date.now())) escucha("props", `resolutions/${S.code}`, (v) => (S.propositos = v || {}), () => {}); }
export const refrescaUso = () => escucha("uso", `aiUse/${S.code}/${yo()}/${diaMadrid()}`, (v) => (S.usoIA = v || 0));

export const entrar = (email, pass) => { cerrando = true; return signInWithEmailAndPassword(auth, email, pass).finally(() => (cerrando = false)); };
export const recuperar = (email) => sendPasswordResetEmail(auth, email);
export const salir = () => { cerrando = true; return signOut(auth); };

export const nuevoId = () => push(ref(db, "x")).key;
export const suma = increment, marca = serverTimestamp;
// Cambios dentro de la fiesta actual, todos a la vez o ninguno.
export const cambia = (c) => update(ref(db, `parties/${S.code}`), c);
export const cambiaRaiz = (c) => update(ref(db), c);
export const lee = async (ruta) => (await get(ref(db, ruta))).val();

export function codigoNuevo() {
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"; let r = "";
  while (r.length < 28) for (const b of crypto.getRandomValues(new Uint8Array(40))) if (b < 224 && r.length < 28) r += A[b % 56];
  return r;
}
export const enlace = (c = S.code) => `${location.origin}${location.pathname}#f=${c}`;
