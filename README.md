# Nochevieja Trakas

Web para organizar entre amigos los menús del 30 de diciembre al 1 de enero: platos, compra, gastos, horario y juegos.

- HTML, CSS y JavaScript sin compilación, publicada con GitHub Pages.
- Firebase (plan gratuito): Authentication y Realtime Database.
- `database.rules.json` contiene las reglas de seguridad. Se genera con `node herramientas/generar-reglas.mjs` y se pega en Realtime Database > Reglas.

## Pruebas

```
npx firebase-tools emulators:start --project nochevieja-trakas
node --test tests/logica.test.mjs tests/reglas.test.mjs
for f in fase1 fase2 fase3 fase4 fase5 final; do node tests/$f.mjs; done
```

En `localhost` la web usa siempre el simulador, nunca la base de datos real.
