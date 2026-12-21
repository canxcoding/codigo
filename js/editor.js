// Enseñar código con colores, y una caja para escribirlo.

import { limpiar, crear } from "./piezas.js";

const CLAVES = "and|as|assert|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|not|or|pass|raise|return|try|while|with|yield|True|False|None";
const PROPIAS = "abs|bool|dict|float|input|int|len|list|max|min|open|print|range|round|sorted|str|sum|type";

// Cada paréntesis de esta búsqueda es un tipo de palabra. El orden importa:
// primero comentarios y textos, para no pintar lo que hay dentro.
const PARTES = new RegExp(
  [
    "(#[^\\n]*)",
    "([fF]?\"(?:\\\\.|[^\"\\\\\\n])*\"?|[fF]?'(?:\\\\.|[^'\\\\\\n])*'?)",
    "\\b(\\d+(?:\\.\\d+)?)\\b",
    `\\b(${CLAVES})\\b`,
    `\\b(${PROPIAS})(?=\\()`,
  ].join("|"), "g");
const COLORES = ["c-nota", "c-texto", "c-numero", "c-clave", "c-propia"];

export function colorear(codigo) {
  let html = "", desde = 0;
  for (const m of codigo.matchAll(PARTES)) {
    const tipo = m.slice(1).findIndex((x) => x !== undefined);
    html += limpiar(codigo.slice(desde, m.index)) + `<span class="${COLORES[tipo]}">${limpiar(m[0])}</span>`;
    desde = m.index + m[0].length;
  }
  return html + limpiar(codigo.slice(desde));
}

// Un bloque de código para leer, con una línea por <div>.
export function bloque(lineas, { marcada = -1, numeros = lineas.length > 1 } = {}) {
  return `<pre class="codigo${numeros ? " con-numeros" : ""}"><code>${lineas
    .map((l, i) => `<span class="linea${i === marcada ? " marcada" : ""}">${colorear(l) || " "}</span>`).join("")}</code></pre>`;
}

// ---------- Editor ----------
// Es un <textarea> transparente encima del mismo texto pintado de colores.

const TECLAS = ["⇥", ":", "(", ")", "\"", "=", "_", "{", "}", "[", "]", "+", "-", "*", "/", "%", "<", ">", "#"];

export function editor(codigo, alCambiar) {
  const caja = crear(`
    <div class="editor">
      <div class="editor-hoja">
        <div class="editor-numeros" aria-hidden="true"></div>
        <div class="editor-texto">
          <pre class="editor-colores" aria-hidden="true"></pre>
          <textarea aria-label="Tu código" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" wrap="off"></textarea>
        </div>
      </div>
      <div class="teclas" role="toolbar" aria-label="Símbolos">${TECLAS.map((t) => `<button type="button" data-tecla="${limpiar(t)}" ${t === "⇥" ? 'aria-label="Sangrar"' : ""}>${limpiar(t)}</button>`).join("")}</div>
    </div>`);
  const area = caja.querySelector("textarea");
  const colores = caja.querySelector(".editor-colores");
  const numeros = caja.querySelector(".editor-numeros");
  let conError = null;

  function pintar() {
    const lineas = area.value.split("\n");
    colores.innerHTML = colorear(area.value) + "\n";
    numeros.innerHTML = lineas.map((_, i) => `<span${i + 1 === conError ? ' class="con-error"' : ""}>${i + 1}</span>`).join("");
    area.style.height = `${colores.offsetHeight}px`;
    area.style.width = `${Math.max(colores.scrollWidth, colores.parentElement.clientWidth)}px`;
  }

  // Escribe donde está el cursor (y deja que Ctrl+Z lo deshaga).
  function insertar(texto) {
    area.focus();
    if (!document.execCommand("insertText", false, texto)) {
      area.setRangeText(texto, area.selectionStart, area.selectionEnd, "end");
      area.dispatchEvent(new Event("input"));
    }
  }

  area.value = codigo;
  area.addEventListener("input", () => { conError = null; pintar(); alCambiar(area.value); });
  area.addEventListener("keydown", (e) => {
    if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); insertar("    "); }
    if (e.key === "Escape") area.blur(); // para poder salir del editor sin ratón
    if (e.key === "Enter" && !e.ctrlKey && !e.metaKey) {
      // La línea nueva empieza donde la anterior; si acababa en ":", cuatro espacios más adentro.
      const linea = area.value.slice(0, area.selectionStart).split("\n").at(-1);
      const margen = linea.match(/^ */)[0] + (/:\s*$/.test(linea) ? "    " : "");
      if (margen) { e.preventDefault(); insertar("\n" + margen); }
    }
  });
  caja.querySelector(".teclas").addEventListener("pointerdown", (e) => e.preventDefault()); // que no se cierre el teclado
  caja.querySelector(".teclas").addEventListener("click", (e) => {
    const tecla = e.target.closest("[data-tecla]")?.dataset.tecla;
    if (tecla) insertar(tecla === "⇥" ? "    " : tecla);
  });
  requestAnimationFrame(pintar);

  return {
    caja,
    valor: () => area.value,
    poner: (texto) => { area.value = texto; conError = null; pintar(); alCambiar(texto); },
    error: (linea) => { conError = linea; pintar(); },
    enfocar: () => area.focus(),
  };
}
