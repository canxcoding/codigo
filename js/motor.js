// Habla con python-worker.js: le manda tu código y espera la corrección.
//   import * as Motor from "./motor.js";
//   const { error, pruebas } = await Motor.corregir(codigo, pruebas);

const LIMITE = 5000;        // milisegundos que dejamos correr tu código
const LIMITE_CARGA = 90000; // la primera vez hay que descargar Python entero

let hilo = null;
let preparado = null;
let turno = 0;

function encender() {
  hilo = new Worker("js/python-worker.js");
  preparado = new Promise((ok, mal) => {
    const reloj = setTimeout(() => mal(new Error("carga")), LIMITE_CARGA);
    const fallar = (causa) => { clearTimeout(reloj); mal(new Error("carga", { cause: causa })); };
    hilo.addEventListener("message", ({ data }) => {
      if (data.tipo === "listo") { clearTimeout(reloj); ok(); }
      if (data.tipo === "fallo") fallar(data.texto);
    });
    hilo.addEventListener("error", (e) => fallar(e.message || "el hilo no arranca"));
  });
  preparado.catch(apagar);
}

function apagar() {
  if (hilo) hilo.terminate();
  hilo = null;
  preparado = null;
}

// Descarga Python sin ejecutar nada todavía.
export function preparar() {
  if (!hilo) encender();
  return preparado;
}

export async function corregir(codigo, pruebas) {
  await preparar();
  const id = ++turno;
  return new Promise((ok, mal) => {
    const reloj = setTimeout(() => { apagar(); mal(new Error("bucle")); }, LIMITE);
    hilo.addEventListener("message", function oir({ data }) {
      if (data.tipo !== "resultado" || data.id !== id) return;
      clearTimeout(reloj);
      hilo.removeEventListener("message", oir);
      ok(data.resultado);
    });
    hilo.postMessage({ id, codigo, pruebas });
  });
}
