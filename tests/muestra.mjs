// Rellena una fiesta de ejemplo en el simulador, para ver el diseño con datos.
import * as U from "./util.mjs";
export async function muestra(code) {
  const o = U.ORG, t = Date.now(), p = (meal, section, name, servings, status, proposer, bringer, mas = {}) => ({ meal, section, name, servings, status, proposer, createdAt: t, ...(bringer ? { bringer } : {}), ...mas });
  const al = (...x) => ({ allergenState: "some", allergens: Object.fromEntries(x.map((k) => [k, true])) });
  await U.admin(`parties/${code}/members`, "PATCH", { a: { name: "Ana", joinedAt: 1, attending: { m1: true, m4: true, m5: true }, allergies: { crustaceos: true } }, b: { name: "Blas", joinedAt: 1, attending: { m2: true, m3: true, m4: true }, diet: "vegetariano" }, c: { name: "Carmela", joinedAt: 1, attending: { m2: true, m4: true, m5: true }, other: "kiwi", dislikes: "aceitunas" } });
  await U.admin(`parties/${code}/meals/m4/place`, "PUT", "Casa de Carmela, calle del Reloj 12");
  await U.admin(`parties/${code}/dishes`, "PUT", {
    d1: p("m1", "aperitivos", "Gildas y aceitunas", 6, "propuesto", "a", "a"), d2: p("m1", "principales", "Arroz al horno", 6, "confirmado", o, o, { ingredients: "600 g de arroz\n1 l de caldo\n2 tomates", allergenState: "none" }),
    d3: p("m2", "principales", "Tortilla de patatas con cebolla", 4, "listo", "b", "b", { ...al("huevos"), diet: "vegetariano" }),
    d4: p("m4", "aperitivos", "Jamón y queso curado", 8, "confirmado", o, "c", al("lacteos")), d5: p("m4", "entrantes", "Langostinos a la plancha", 8, "confirmado", "c", "c", { ...al("crustaceos"), diet: "carne", ingredients: "1 kg de langostinos\nsal gorda" }), d6: p("m4", "entrantes", "Croquetas de setas", 6, "propuesto", "b", null, { ingredients: "200 g de setas\n1 l de leche\n150 g de harina" }),
    d7: p("m4", "principales", "Cordero asado con patatas panaderas", 6, "confirmado", o, o, { allergenState: "none", diet: "carne" }), d8: p("m4", "uvas", "Uvas de la suerte", 5, "confirmado", "a", "a", { allergenState: "none", diet: "vegano" }), d9: p("m4", "postres", "Turrones y polvorones", 8, "confirmado", "a", "b", al("frutos", "gluten")), da: p("m4", "bebidas", "Cava brut", 8, "listo", "c", "c", al("sulfitos")), db: p("m4", "resopon", "Chocolate con churros", 4, "propuesto", "b"),
    dc: p("m5", "principales", "Canelones de aprovechar", 5, "propuesto", o, o, { leftover: "m4" }),
  });
  await U.admin(`parties/${code}/votes`, "PUT", { d5: { a: true, b: true, c: true }, d7: { a: true, [o]: true }, db: { a: true } });
}
