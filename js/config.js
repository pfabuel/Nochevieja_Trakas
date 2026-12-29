// Datos públicos del proyecto de Firebase. Identifican el proyecto, no dan acceso:
// quien protege los datos son las reglas de database.rules.json.
// La clave de Gemini NO va aquí ni en ningún archivo: se escribe en Ajustes.
export const firebaseConfig = {
  apiKey: "AIzaSyA3fwojPoV1RCh7J_GjWscqNrIyOIcZ_FU",
  authDomain: "nochevieja-trakas.firebaseapp.com",
  databaseURL: "https://nochevieja-trakas-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "nochevieja-trakas",
  storageBucket: "nochevieja-trakas.firebasestorage.app",
  messagingSenderId: "283740963342",
  appId: "1:283740963342:web:d3e7d573aa28eb420d325f",
};
// Solo esta cuenta puede crear fiestas (lo imponen las reglas).
export const ORGANIZADOR = "xSWsLW28P6SKQyfpy6RFM4jl4F43";
// En el ordenador de desarrollo se usa el simulador de Firebase, nunca la base real.
export const LOCAL = ["localhost", "127.0.0.1"].includes(location.hostname);
