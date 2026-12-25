// Enseñar código con colores, y una caja para escribirlo.

import { limpiar, crear } from "./piezas.js";

// Cada lenguaje tiene su búsqueda. Cada paréntesis suelto de la búsqueda es un tipo de palabra, y el
// orden importa: primero comentarios y textos, para no pintar lo que hay dentro.
const buscar = (partes) => new RegExp(partes.join("|"), "g");
const TEXTO = "\"(?:\\\\.|[^\"\\\\\\n])*\"?|'(?:\\\\.|[^'\\\\\\n])*'?";
const NUMERO = "\\b(\\d+(?:\\.\\d+)?)\\b";

const LENGUAJES = {
  python: {
    partes: buscar([
      "(#[^\\n]*)", `([fF]?(?:${TEXTO}))`, NUMERO,
      "\\b(and|as|assert|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|not|or|pass|raise|return|try|while|with|yield|True|False|None)\\b",
      "\\b(abs|bool|dict|float|input|int|len|list|max|min|open|print|range|round|sorted|str|sum|type)(?=\\()",
    ]),
    colores: ["c-nota", "c-texto", "c-numero", "c-clave", "c-propia"],
  },
  js: {
    partes: buscar([
      "(//[^\\n]*|/\\*[^]*?(?:\\*/|$))", `(${TEXTO}|\`(?:\\\\.|[^\`\\\\])*\`?)`, NUMERO,
      "\\b(async|await|break|case|catch|const|continue|else|export|false|finally|for|from|function|if|import|in|let|new|null|of|return|switch|throw|true|try|typeof|undefined|while)\\b",
      "\\b(console|document|fetch|JSON|Math|Number|Promise|setTimeout|String|window)\\b",
    ]),
    colores: ["c-nota", "c-texto", "c-numero", "c-clave", "c-propia"],
  },
  html: {
    partes: buscar(["(<!--[^]*?(?:-->|$))", "(\"[^\"\\n]*\"?)", "(</?[a-zA-Z][\\w-]*|/?>)", "([\\w-]+)(?==)"]),
    colores: ["c-nota", "c-texto", "c-clave", "c-propia"],
  },
  css: {
    partes: buscar(["(/\\*[^]*?(?:\\*/|$))", `(${TEXTO})`, "(#[\\da-fA-F]{3,8}\\b|\\b\\d+(?:\\.\\d+)?(?:px|rem|em|vh|vw|ms|s|deg)?\\b%?)", "([\\w-]+)(?=\\s*:\\s)", "([.#]?[a-zA-Z][\\w-]*)(?=[^{};]*\\{)"]),
    colores: ["c-nota", "c-texto", "c-numero", "c-propia", "c-clave"],
  },
  json: { partes: buscar([`(${TEXTO})(?=\\s*:)`, `(${TEXTO})`, NUMERO, "\\b(true|false|null)\\b"]), colores: ["c-propia", "c-texto", "c-numero", "c-clave"] },
  texto: { partes: /(?!)/g, colores: [] }, // la terminal, un error…: sin colores
};

export function colorear(codigo, lenguaje = "python") {
  const { partes, colores } = LENGUAJES[lenguaje];
  let html = "", desde = 0;
  for (const m of codigo.matchAll(partes)) {
    const tipo = m.slice(1).findIndex((x) => x !== undefined);
    html += limpiar(codigo.slice(desde, m.index)) + `<span class="${colores[tipo]}">${limpiar(m[0])}</span>`;
    desde = m.index + m[0].length;
  }
  return html + limpiar(codigo.slice(desde));
}

// Un bloque de código para leer, con una línea por <div>.
export function bloque(lineas, { marcada = -1, numeros = lineas.length > 1, lenguaje } = {}) {
  return `<pre class="codigo${numeros ? " con-numeros" : ""}"><code>${lineas
    .map((l, i) => `<span class="linea${i === marcada ? " marcada" : ""}">${colorear(l, lenguaje) || " "}</span>`).join("")}</code></pre>`;
}

// ---------- Editor ----------
// Es un <textarea> transparente encima del mismo texto pintado de colores.

const TECLAS = ["⇥", ":", "(", ")", "\"", "=", "_", "{", "}", "[", "]", "+", "-", "*", "/", "%", "<", ">", "#"];
const TECLAS_WEB = ["⇥", "<", ">", "/", "\"", "=", "{", "}", "(", ")", ":", ";", ".", "#", "-", "`", "$", "+", "[", "]"];

export function editor(codigo, alCambiar, lenguaje = "python") {
  const python = lenguaje === "python", sangria = python ? "    " : "  "; // en la web se usan dos espacios
  const caja = crear(`
    <div class="editor">
      <div class="editor-hoja">
        <div class="editor-numeros" aria-hidden="true"></div>
        <div class="editor-texto">
          <pre class="editor-colores" aria-hidden="true"></pre>
          <textarea aria-label="Tu código" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" wrap="off"></textarea>
        </div>
      </div>
      <div class="teclas" role="toolbar" aria-label="Símbolos">${(python ? TECLAS : TECLAS_WEB).map((t) => `<button type="button" data-tecla="${limpiar(t)}" ${t === "⇥" ? 'aria-label="Sangrar"' : ""}>${limpiar(t)}</button>`).join("")}</div>
    </div>`);
  const area = caja.querySelector("textarea");
  const colores = caja.querySelector(".editor-colores");
  const numeros = caja.querySelector(".editor-numeros");
  let conError = null;

  function pintar() {
    const lineas = area.value.split("\n");
    colores.innerHTML = colorear(area.value, lenguaje) + "\n";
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
    if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); insertar(sangria); }
    if (e.key === "Escape") area.blur(); // para poder salir del editor sin ratón
    if (e.key === "Enter" && !e.ctrlKey && !e.metaKey) {
      // La línea nueva empieza donde la anterior; si acababa en ":" (o en "{" en la web), más adentro.
      const linea = area.value.slice(0, area.selectionStart).split("\n").at(-1);
      const margen = linea.match(/^ */)[0] + ((python ? /:\s*$/ : /[{(]\s*$/).test(linea) ? sangria : "");
      if (margen) { e.preventDefault(); insertar("\n" + margen); }
    }
  });
  caja.querySelector(".teclas").addEventListener("pointerdown", (e) => e.preventDefault()); // que no se cierre el teclado
  caja.querySelector(".teclas").addEventListener("click", (e) => {
    const tecla = e.target.closest("[data-tecla]")?.dataset.tecla;
    if (tecla) insertar(tecla === "⇥" ? sangria : tecla);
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
