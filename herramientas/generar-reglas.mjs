// Genera database.rules.json. Uso: node herramientas/generar-reglas.mjs
import { writeFileSync } from "node:fs";
const ORG = "xSWsLW28P6SKQyfpy6RFM4jl4F43";
const REVELAR = Date.parse("2027-01-01T00:00:00+01:00"); // 00:00 en Madrid

export function reglas({ org = ORG, revelar = REVELAR } = {}) {
  const P = "root.child('parties').child($code)";
  const O = `${P}.child('meta/owner').val() === auth.uid`;
  const M = `${P}.child('members').child(auth.uid).exists()`;
  const A = "auth != null";
  const y = (...x) => x.map((s) => `(${s})`).join(" && ");
  const o = (...x) => x.map((s) => `(${s})`).join(" || ");
  const N = "newData.exists()", D = "data.exists()";
  const abierta = (m) => `${P}.child('meals').child(${m}).child('closed').val() === false && ${P}.child('meals').child(${m}).child('active').val() === true`;
  const persona = (v) => `${P}.child('members').child(${v}).exists() || ${P}.child('banned').child(${v}).exists()`;
  const texto = (min, max) => ({ ".validate": `newData.isString() && newData.val().length >= ${min} && newData.val().length <= ${max}` });
  const si = { ".validate": "newData.val() === true" };
  const bool = { ".validate": "newData.isBoolean()" };
  const num = (a, b) => ({ ".validate": `newData.isNumber() && newData.val() >= ${a} && newData.val() <= ${b}` });
  const re = (r) => ({ ".validate": `newData.isString() && newData.val().matches(/${r}/)` });
  const no = { ".validate": false };
  const COMIDA = "^m[1-5]$", COMIDAG = "^(m[1-5]|general)$";
  const FECHA = "^(2026-12-(29|30|31)|2027-01-(01|02))T[0-2][0-9]:[0-5][0-9]$";
  const ALERG = "/^(gluten|crustaceos|huevos|pescado|cacahuetes|soja|lacteos|frutos|apio|mostaza|sesamo|sulfitos|altramuces|moluscos)$/";
  const alergias = { $a: { ".validate": `$a.matches(${ALERG}) && newData.val() === true` } };
  // Cada uno crea a su nombre y solo edita o borra lo suyo; el organizador, todo.
  const suyo = (campo, extraNuevo, extraViejo) => y(A, o(O, y(M, o(
    y(`!${D}`, `newData.child('${campo}').val() === auth.uid`, extraNuevo),
    y(`data.child('${campo}').val() === auth.uid`, extraViejo, o(`!${N}`, y(`newData.child('${campo}').val() === auth.uid`, extraNuevo)))
  ))));
  const autor = { ".validate": `newData.isString() && (${D} ? newData.val() === data.val() : newData.val() === auth.uid)` };
  const miembroOIgual = { ".validate": `newData.isString() && (newData.val() === data.val() || ${P}.child('members').child(newData.val()).exists())` };
  const DISH = `${P}.child('dishes').child($dish)`;
  const NEWDISH = "newData.parent().parent().child('dishes').child($dish)";

  return { rules: {
    ".read": false, ".write": false,
    parties: { $code: {
      ".read": y(A, o(O, M)),
      // Crear (solo el organizador) o borrar la fiesta entera.
      ".write": y(A, o(
        y(`auth.uid === '${org}'`, `!${D}`, "newData.child('meta/owner').val() === auth.uid", "newData.child('members').child(auth.uid).exists()"),
        y("data.child('meta/owner').val() === auth.uid", `!${N}`))),
      ".validate": "$code.matches(/^[A-Za-z0-9]{24,40}$/) && newData.hasChildren(['meta','meals','members'])",
      meta: {
        ".read": A,
        ".write": y(A, O, N),
        ".validate": "newData.hasChildren(['owner','title','createdAt'])",
        owner: { ".validate": `${D} ? newData.val() === data.val() : newData.val() === auth.uid` },
        title: texto(1, 60), createdAt: num(0, 9e12), joinOpen: bool, $x: no,
      },
      meals: { ".read": A, $meal: {
        ".write": y(A, O, N),
        ".validate": `$meal.matches(/${COMIDA}/) && newData.hasChildren(['active','closed','time'])`,
        active: bool, closed: bool, time: re("^([01][0-9]|2[0-3]):[0-5][0-9]$"), place: texto(0, 120), $x: no,
      } },
      members: { $uid: {
        ".read": y(A, "auth.uid === $uid"),
        ".write": y(A, o(
          y("auth.uid === $uid", N, o(D, y(`${P}.child('meta/owner').exists()`, `!${P}.child('banned').child($uid).exists()`, `${P}.child('meta/joinOpen').val() !== false`))),
          y(O, D, o(N, "$uid !== auth.uid")))),
        ".validate": "newData.hasChildren(['name','joinedAt'])",
        name: { ".validate": "newData.isString() && newData.val().length <= 30 && newData.val().matches(/[^ ]/)" },
        joinedAt: num(0, 9e12),
        attending: { $m: { ".validate": `$m.matches(/${COMIDA}/) && newData.val() === true` } },
        diet: re("^(todo|vegetariano|vegano)$"),
        allergies: alergias, other: texto(0, 200), dislikes: texto(0, 200), $x: no,
      } },
      banned: { $uid: {
        ".read": y(A, "auth.uid === $uid"),
        ".write": y(A, O, "$uid !== auth.uid"),
        ".validate": "newData.hasChildren(['name','at'])",
        name: texto(1, 30), at: num(0, 9e12), $x: no,
      } },
      dishes: { $dish: {
        ".write": suyo("proposer", abierta("newData.child('meal').val()"), abierta("data.child('meal').val()")),
        ".validate": "newData.hasChildren(['meal','section','name','servings','proposer','status','createdAt'])",
        meal: re(COMIDA),
        section: { ".validate": "newData.isString() && (newData.val().matches(/^(aperitivos|entrantes|principales|postres|bebidas)$/) || (newData.val().matches(/^(uvas|resopon)$/) && newData.parent().child('meal').val() === 'm4'))" },
        name: texto(1, 80), servings: num(0, 500), ingredients: texto(0, 2000), notes: texto(0, 600),
        proposer: autor,
        bringer: {
          ...miembroOIgual,
          ".write": y(A, M, "data.parent().child('name').exists()", o(y(`!${D}`, "newData.val() === auth.uid"), y("data.val() === auth.uid", `!${N}`))),
        },
        status: {
          ".write": y(A, M, "data.parent().child('bringer').val() === auth.uid", "data.val() !== 'propuesto'", "newData.val() === 'confirmado' || newData.val() === 'listo'"),
          ...re("^(propuesto|confirmado|listo)$"),
        },
        allergenState: re("^(some|none)$"), allergens: alergias,
        diet: re("^(carne|vegetariano|vegano)$"), leftover: re(COMIDA), ai: si, createdAt: num(0, 9e12), $x: no,
      } },
      votes: { $dish: {
        ".write": y(A, `!${N}`, `!${NEWDISH}.exists()`, o(O, y(M, `${DISH}.child('proposer').val() === auth.uid`))),
        $uid: {
          ".write": y(A, M, "$uid === auth.uid", `${DISH}.exists()`, abierta(`${DISH}.child('meal').val()`)),
          ...si,
        },
      } },
      shopping: { $id: {
        ".write": suyo("by", "true", "true"),
        ".validate": "newData.hasChildren(['name','meal','by','createdAt'])",
        name: texto(1, 80),
        // Cualquiera puede sumar cantidad a un producto pendiente (al añadir ingredientes), nunca restar.
        qty: { ...num(0, 1e6), ".write": y(A, M, "data.isNumber()", "newData.isNumber()", "newData.val() > data.val()", "data.parent().child('bought').val() !== true") },
        unit: texto(0, 20), meal: re(COMIDAG), by: autor,
        createdAt: num(0, 9e12), due: re("^(2026-12-(29|30|31)|2027-01-01)$"),
        buyer: { ...miembroOIgual, ".write": y(A, M, "data.parent().child('name').exists()", o(y(`!${D}`, "newData.val() === auth.uid"), y("data.val() === auth.uid", `!${N}`))) },
        bought: { ...bool, ".write": y(A, M, "data.parent().child('name').exists()", "newData.parent().child('buyer').val() === auth.uid") },
      } },
      // Cuentas de gastos e ingredientes añadidos desde un plato
      shopAdded: { $dish: { ".write": y(A, M, o(`!${D}`, `!${N}`)), ".validate": "newData.val() === auth.uid" } },
      expenses: { $id: {
        ".write": suyo("by", "true", "true"),
        ".validate": "newData.hasChildren(['concept','cents','meal','payer','by','createdAt'])",
        concept: texto(1, 80), cents: { ".validate": "newData.isNumber() && newData.val() % 1 === 0 && newData.val() > 0 && newData.val() <= 10000000" },
        meal: re(COMIDAG), payer: { ".validate": `newData.isString() && (${persona("newData.val()")})` },
        by: autor, createdAt: num(0, 9e12),
        split: { $uid: { ".validate": `newData.val() === true && (${persona("$uid")})` } }, $x: no,
      } },
      payments: { $id: {
        ".write": y(A, M, o(
          y(`!${D}`, o(O, "newData.child('from').val() === auth.uid", "newData.child('to').val() === auth.uid")),
          y(`!${N}`, o(O, "data.child('from').val() === auth.uid", "data.child('to').val() === auth.uid")))),
        ".validate": "newData.hasChildren(['from','to','cents','at'])",
        from: { ".validate": `newData.isString() && (${persona("newData.val()")})` },
        to: { ".validate": `newData.isString() && (${persona("newData.val()")}) && newData.val() !== newData.parent().child('from').val()` },
        cents: { ".validate": "newData.isNumber() && newData.val() % 1 === 0 && newData.val() > 0" },
        at: num(0, 9e12), $x: no,
      } },
      timing: { $dish: {
        ".write": y(A, o(O, y(M, o(`${DISH}.child('proposer').val() === auth.uid`, `${DISH}.child('bringer').val() === auth.uid`))), o(`!${N}`, `${NEWDISH}.exists()`)),
        cookAt: re(FECHA), cookMin: num(0, 1440), ovenAt: re(FECHA), ovenMin: num(1, 1440), serveAt: re(FECHA), ahead: texto(0, 300), $x: no,
      } },
      awards: { $award: { $uid: {
        ".write": y(A, M, "$uid === auth.uid", `$award.matches(/^(m[1-5]|best)$/)`),
        ".validate": `newData.isString() && ${P}.child('dishes').child(newData.val()).child('status').val().matches(/^(confirmado|listo)$/) && ${P}.child('dishes').child(newData.val()).child('proposer').val() !== auth.uid && ${P}.child('dishes').child(newData.val()).child('bringer').val() !== auth.uid && ($award === 'best' || (${P}.child('dishes').child(newData.val()).child('meal').val() === $award && ${P}.child('members').child(auth.uid).child('attending').child($award).val() === true))`,
      } } },
      // Solo dice quién ha escrito ya su propósito, nunca el texto.
      resolutionsDone: { $uid: { ".write": y(A, M, "$uid === auth.uid"), ...si } },
      ai: { ".write": y(A, O), enabled: bool, model: re("^[a-z0-9.-]{3,60}$"), $x: no },
      $x: no,
    } },

    // Propósitos: hasta la medianoche de Madrid (hora del servidor) cada uno solo lee el suyo.
    resolutions: { $code: {
      ".read": y(A, M, `now >= ${revelar}`),
      ".write": y(A, O, `!${N}`),
      $uid: {
        ".read": y(A, "auth.uid === $uid", M),
        ".write": y(A, M, "auth.uid === $uid", o(`now < ${revelar}`, `!${D}`)),
        ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 300",
      },
    } },

    // Clave de Gemini: la escribe el organizador; la leen los miembros solo si la IA está activada.
    secrets: { $code: { gemini: {
      ".read": y(A, o(O, y(M, `${P}.child('ai/enabled').val() === true`))),
      ".write": y(A, O),
      ".validate": "newData.isString() && newData.val().length >= 20 && newData.val().length <= 300",
    }, $x: no } },

    // Peticiones de IA por persona y día: solo sube de una en una, hasta 10.
    aiUse: { $code: { ".write": y(A, O, `!${N}`), $uid: { $day: {
      ".read": y(A, "auth.uid === $uid"),
      ".write": y(A, "auth.uid === $uid", M, N),
      ".validate": "$day.matches(/^20[0-9][0-9]-[01][0-9]-[0-3][0-9]$/) && newData.isNumber() && newData.val() <= 10 && ((!data.exists() && newData.val() === 1) || newData.val() === data.val() + 1)",
    } } } },

    // Lista privada de fiestas del organizador, para encontrarlas desde otro dispositivo.
    owners: { $uid: {
      ".read": y(A, "auth.uid === $uid"),
      $code: { ".write": y(A, "auth.uid === $uid", `auth.uid === '${org}'`), title: texto(1, 60), createdAt: num(0, 9e12), $x: no },
    } },
  } };
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  writeFileSync(new URL("../database.rules.json", import.meta.url), JSON.stringify(reglas(), null, 2) + "\n");
  console.log("database.rules.json generado");
}
