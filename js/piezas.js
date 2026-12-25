// Piezas pequeñas que usan todas las pantallas: crear HTML, iconos, renglones, avisos.

// ---------- Crear HTML ----------

const LIMPIO = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const limpiar = (texto) => String(texto).replace(/[&<>"']/g, (c) => LIMPIO[c]);

// En los textos del curso solo hay dos formatos: `código` y **negrita**.
export const formato = (texto) =>
  limpiar(texto).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");

// Convierte un texto con HTML en un elemento de verdad.
export function crear(html) {
  const caja = document.createElement("template");
  caja.innerHTML = html.trim();
  // importNode lo trae a esta página: dentro de un <template> las animaciones no corren.
  return document.importNode(caja.content, true).firstElementChild;
}

// ---------- Iconos: todos en una cuadrícula de 24, trazo de 1,6 ----------

const TRAZOS = {
  hoy: '<path d="M20.5 12a8.5 8.5 0 1 1-4.2-7.3"/><path d="M12 8.2v7.6"/>',
  ruta: '<circle cx="6" cy="18.5" r="2.2"/><circle cx="18" cy="5.5" r="2.2"/><path d="M8.2 18.5H15a3.3 3.3 0 0 0 0-6.6H9a3.2 3.2 0 0 1 0-6.4h6.8"/>',
  proyectos: '<path d="m12 3 8 4.3v9.4L12 21l-8-4.3V7.300z"/><path d="m4.300 7.500 7.700 4.200 7.700-4.200M12 11.700V21"/>',
  yo: '<circle cx="12" cy="8.500" r="3.800"/><path d="M4.800 20a7.400 7.400 0 0 1 14.400 0"/>',
  movil: '<rect x="7" y="2.800" width="10" height="18.400" rx="2.600"/><path d="M10.800 18.200h2.400"/>',
  pc: '<rect x="3" y="4.500" width="18" height="12" rx="2"/><path d="M8.500 20h7M12 16.500V20"/>',
  hecho: '<path d="m5 12.600 4.600 4.600L19 7.600"/>',
  cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
  atras: '<path d="m14.500 5-7 7 7 7"/>',
  sigue: '<path d="m9.500 5 7 7-7 7"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  fuera: '<path d="M8 16 17 7M9.500 7H17v7.500"/>',
  video: '<path d="M8.500 5.600v12.800L19 12z"/>',
  lectura: '<path d="M12 6.500C10 5 7 4.600 4 5v13.500c3-.4 6 0 8 1.500 2-1.500 5-1.900 8-1.500V5c-3-.4-6 0-8 1.500zM12 6.500V20"/>',
  practica: '<path d="m5 7.500 4.500 4.500L5 16.500M12.500 17H19"/>',
  copiar: '<rect x="8.500" y="8.500" width="11" height="11" rx="2.400"/><path d="M15.500 8.500V7a2.500 2.500 0 0 0-2.500-2.500H7A2.500 2.500 0 0 0 4.500 7v6A2.500 2.500 0 0 0 7 15.500h1.500"/>',
  bajar: '<path d="M12 4v11M7.500 10.800 12 15.300l4.500-4.500M5 19.500h14"/>',
  pasar: '<path d="M4 8.500h15M15.500 5 19 8.500 15.500 12M20 15.500H5M8.500 12 5 15.500 8.500 19"/>',
  pista: '<path d="M9.300 17.500h5.400M10.300 20.500h3.400M8.800 14.600a5.900 5.900 0 1 1 6.400 0c-.5.400-.7.900-.7 1.500v1.400h-5v-1.400c0-.6-.2-1.100-.7-1.500z"/>',
  claude: '<path d="M20 11.500a7.500 7.500 0 0 1-7.500 7.500c-1.200 0-2.300-.2-3.300-.7L4.500 19.500l1.300-4A7.500 7.500 0 1 1 20 11.500z"/>',
  repetir: '<path d="M19.500 12a7.500 7.500 0 1 1-2.300-5.400"/><path d="M19.500 4v4.500H15"/>',
  calendario: '<rect x="4" y="5.500" width="16" height="14.500" rx="2.600"/><path d="M4 10.300h16M8.500 3.500v4M15.500 3.500v4"/>',
  borrar: '<path d="M5 7h14M10 7V4.800h4V7M7 7l.8 12.500h8.400L17 7"/>',
};

export const icono = (nombre) =>
  `<svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRAZOS[nombre]}</svg>`;

// ---------- Un renglón: nombre, línea fina y dato ----------

export const renglon = (nombre, dato, ir, clase = "") =>
  `<a class="renglon ${clase}" href="${ir}"><span>${limpiar(nombre)}</span><i></i><b>${limpiar(dato)}</b></a>`;

// El título de una lista, con su línea hasta el borde y, si hace falta, un dato al final.
export const rotulo = (texto, dato = "") => `<h2 class="rotulo"><span>${limpiar(texto)}</span><i></i>${dato && `<small>${limpiar(dato)}</small>`}</h2>`;

// Un título corto puede ir enorme; uno largo tiene que caber.
export const talla = (texto) => (texto.length <= 12 ? "grande" : texto.length <= 24 ? "media" : "justa");

// ---------- Tiempo escrito ----------

export function duracion(min) {
  min = Math.round(min);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

// ---------- Avisos cortos abajo ----------

let relojAviso;
export function avisar(texto) {
  const caja = document.querySelector("#aviso");
  caja.textContent = texto;
  caja.classList.add("visible");
  clearTimeout(relojAviso);
  relojAviso = setTimeout(() => caja.classList.remove("visible"), 3200);
}

export async function copiar(texto, dicho = "Copiado") {
  try { await navigator.clipboard.writeText(texto); avisar(dicho); return true; }
  catch { avisar("El navegador no deja copiar aquí"); return false; }
}

// En el móvil abre el menú de compartir (eliges la app de Claude). En el ordenador, copia.
export async function mandarAClaude(mensaje) {
  if (navigator.share && matchMedia("(pointer: coarse)").matches) {
    try { await navigator.share({ text: mensaje }); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  copiar(mensaje, "Copiado. Pégalo en Claude");
}
