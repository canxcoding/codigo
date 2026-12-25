// Los ejercicios de HTML, CSS y JavaScript: tu página se dibuja en una ventanita aislada (un <iframe>).
// "sandbox" le quita permisos: lo que escribas ahí no puede tocar la app ni tu progreso.

import { crear } from "./piezas.js";

const LETRA = "html{color-scheme:light}body{margin:18px;font:17px/1.5 system-ui,sans-serif;background:#fff;color:#121215}";

// Se mete dentro de la página: apunta lo que sale por consola, los errores, y pasa las pruebas.
const VIGILANTE = (pruebas, turno) => `
  const __salidas = [], __errores = [];
  const __texto = (x) => typeof x === "object" && x !== null ? JSON.stringify(x) : String(x);
  console.log = (...x) => __salidas.push(x.map(__texto).join(" "));
  addEventListener("error", (e) => __errores.push(e.message.replace(/^Uncaught /, "")));
  addEventListener("unhandledrejection", (e) => __errores.push(String(e.reason)));
  addEventListener("load", async () => {
    const pruebas = [];
    for (const p of ${JSON.stringify(pruebas).replace(/</g, "\\u003c")}) {
      try {
        const sale = "salida" in p ? __salidas.join("\\n") : await (0, eval)(p.llama);
        const espera = "salida" in p ? p.salida : p.espera;
        pruebas.push({ ok: JSON.stringify(sale) === JSON.stringify(espera), sale: __texto(sale) });
      } catch (e) { pruebas.push({ ok: false, sale: String(e) }); }
    }
    parent.postMessage({ turno: ${turno}, pruebas, error: __errores[0] ?? null }, "*");
  });`;

const guion = (js) => `<script>${js.replace(/<\/script/gi, "<\\/script")}</script>`;

let turnos = 0;

// "fijo" es la parte de la página que no escribes tú: { html, css, js }.
export function vista(lenguaje, fijo = {}) {
  const marco = crear('<iframe class="vista" title="Así se ve tu página" sandbox="allow-scripts"></iframe>');

  const montar = (codigo, pruebas, turno) => {
    const { html = "", css = "", js = "" } = { ...fijo, [lenguaje]: codigo };
    return `<!doctype html><html lang="es"><head><meta charset="utf-8">${guion(VIGILANTE(pruebas, turno))}<style>${LETRA}</style><style>${css.replace(/<\/style/gi, "")}</style></head><body>${html}${guion(js)}</body></html>`;
  };

  return {
    marco,
    // Solo dibujar. El JavaScript tuyo no se ejecuta mientras escribes: sería a medias.
    dibujar(codigo) { marco.srcdoc = montar(lenguaje === "js" ? "" : codigo, [], 0); },
    // Dibujar de nuevo y pasar las pruebas. Devuelve { pruebas: [{ ok, sale }], error }.
    probar(codigo, pruebas) {
      const turno = ++turnos;
      return new Promise((resolver, rechazar) => {
        const reloj = setTimeout(() => { removeEventListener("message", oir); rechazar(new Error("sin respuesta")); }, 6000);
        function oir(e) {
          if (e.source !== marco.contentWindow || e.data?.turno !== turno) return;
          clearTimeout(reloj); removeEventListener("message", oir); resolver(e.data);
        }
        addEventListener("message", oir);
        marco.srcdoc = montar(codigo, pruebas, turno);
      });
    },
  };
}
