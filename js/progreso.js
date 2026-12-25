// Todo lo que la app recuerda de ti. Se guarda en este navegador (localStorage), no en internet.
// Cada dispositivo tiene lo suyo. Para juntarlos están exportar() e importar(), a mano, y sincro.js, solo.

const CLAVE = "canx-codigo:v1";

const VACIO = {
  sesiones: {},    // m1s1: { hecha: "2027-01-11", primera: 7, corregidos: 9, veces: 1, pendientes: [5] }
  dias: {},        // "2027-01-11": minutos de ese día
  tarjetas: {},    // "m1-igual": { caja: 1, toca: "2027-01-12" }
  hitos: {},       // cortes: [0, 1]
  notas: {},       // cortes: "lo que has apuntado"
  ideas: [],       // [{ id, titulo, resumen, hitos: ["…"] }]
  respuestas: {},  // "m1s1-8": "tu explicación"
  codigo: {},      // "m1s3-1": "tu código a medias"
  aMedias: null,   // { sesion: "m1s1", cola: [3, 4, 5], ... }
  plan: null,      // { huecos: [{ dia: 1, hora: "20:00", donde: "movil" }], puestas: ["2027-01-11T20:00"] }
  gustos: null,    // lo que has contestado en el test de proyectos
  cuando: {},      // "notas/cortes": cuándo cambió por última vez. Con esto se sabe qué dispositivo tiene lo más nuevo
};

const leer = () => {
  try { return { ...structuredClone(VACIO), ...JSON.parse(localStorage.getItem(CLAVE)) }; }
  catch { return structuredClone(VACIO); }
};

export const datos = leer();

// ---------- Apuntar cuándo cambia cada cosa ----------

const CAMPOS = ["tarjetas", "hitos", "notas", "respuestas", "codigo", "ideas", "sueltos"];
const SUELTOS = ["aMedias", "plan", "gustos"];

// Cada campo, visto como { nombre: valor }, para poder compararlo pieza a pieza.
const comoMapa = (d, campo) =>
  campo === "ideas" ? Object.fromEntries(d.ideas.map((i) => [i.id, i]))
  : campo === "sueltos" ? Object.fromEntries(SUELTOS.map((s) => [s, d[s]]))
  : d[campo];

const retrato = () => Object.fromEntries(CAMPOS.map((campo) =>
  [campo, Object.fromEntries(Object.entries(comoMapa(datos, campo)).map(([k, v]) => [k, JSON.stringify(v)]))]));

let foto = retrato(); // cómo estaba todo la última vez que se guardó

function apuntarCambios() {
  const nueva = retrato(), ahora = Date.now();
  for (const campo of CAMPOS) {
    for (const k of new Set([...Object.keys(foto[campo]), ...Object.keys(nueva[campo])])) {
      if (foto[campo][k] !== nueva[campo][k]) datos.cuando[`${campo}/${k}`] = ahora;
    }
  }
  foto = nueva;
}

const escribir = () => {
  try { localStorage.setItem(CLAVE, JSON.stringify(datos)); return true; }
  catch { return false; /* sin espacio o en modo privado: la app sigue, pero no recuerda */ }
};

export function guardar() {
  apuntarCambios();
  escribir();
  dispatchEvent(new Event("guardado"));
}

// Si tienes la app abierta dos veces en el mismo aparato, lo que haces en una llega a la otra.
addEventListener("storage", (e) => {
  if (e.key === CLAVE && e.newValue) juntar(JSON.parse(e.newValue));
});

// ---------- Fechas ----------

// "2027-01-11", con la hora de aquí (toISOString daría la de Londres).
export function dia(fecha = new Date()) {
  const dos = (n) => String(n).padStart(2, "0");
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
}

export function dentroDe(dias, desde = new Date()) {
  const f = new Date(desde);
  f.setDate(f.getDate() + dias);
  return dia(f);
}

// El lunes de la semana de una fecha.
export function lunes(fecha = new Date()) {
  return dentroDe(-((fecha.getDay() + 6) % 7), fecha);
}

// ---------- Sesiones ----------

export const hecha = (id) => Boolean(datos.sesiones[id]);
export const pendientes = (id) => datos.sesiones[id]?.pendientes ?? [];

export function sumarTiempo(ms) {
  const hoy = dia();
  datos.dias[hoy] = (datos.dias[hoy] ?? 0) + ms / 60000;
}

export function terminarSesion(sesion, { primera, corregidos, pendientes }) {
  const antes = datos.sesiones[sesion.id];
  datos.sesiones[sesion.id] = { hecha: antes?.hecha ?? dia(), primera, corregidos, pendientes, veces: (antes?.veces ?? 0) + 1 };
  let nuevas = 0;
  for (const t of sesion.tarjetas ?? []) {
    if (!datos.tarjetas[t.id]) { datos.tarjetas[t.id] = { caja: 0, toca: dentroDe(1) }; nuevas++; }
  }
  datos.aMedias = null;
  guardar();
  navigator.storage?.persist?.().catch(() => {}); // que el navegador no lo borre para hacer sitio
  return nuevas;
}

export function sesionesDeLaSemana() {
  const desde = lunes();
  return Object.values(datos.sesiones).filter((s) => s.hecha >= desde).length;
}

// ---------- Repaso: cada vez que aciertas, la tarjeta tarda más en volver ----------

const ESPERAS = [1, 3, 7, 16, 35, 90]; // días

export const tocanHoy = () => Object.keys(datos.tarjetas).filter((id) => datos.tarjetas[id].toca <= dia());

export function responderTarjeta(id, sabida) {
  const t = datos.tarjetas[id];
  t.caja = sabida ? Math.min(t.caja + 1, ESPERAS.length - 1) : 0;
  t.toca = dentroDe(ESPERAS[t.caja]);
  guardar();
}

export const tarjetasSeguras = () => Object.values(datos.tarjetas).filter((t) => t.caja >= 3).length;

// ---------- Proyectos ----------

export const hitosHechos = (id) => datos.hitos[id] ?? [];

export function marcarHito(id, n) {
  const hechos = new Set(hitosHechos(id));
  hechos.has(n) ? hechos.delete(n) : hechos.add(n);
  datos.hitos[id] = [...hechos].sort((a, b) => a - b);
  guardar();
}

// ---------- Pasar el progreso de un dispositivo a otro ----------
// Aquí se junta. sincro.js lo lleva y lo trae.

const MARCA = "canx1:";

export function exportar() {
  const bytes = new TextEncoder().encode(JSON.stringify(datos));
  return MARCA + btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""));
}

export function importar(texto) {
  const limpio = texto.replace(/\s/g, "");
  if (!limpio.startsWith(MARCA)) throw new Error("formato");
  const bytes = Uint8Array.from(atob(limpio.slice(MARCA.length)), (c) => c.charCodeAt(0));
  juntar(JSON.parse(new TextDecoder().decode(bytes)));
  guardar();
}

// Lo mismo escrito siempre igual, para saber si dos progresos son idénticos.
const enOrden = (x) =>
  Array.isArray(x) ? x.map(enOrden)
  : x && typeof x === "object" ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, enOrden(x[k])]))
  : x;
export const resumen = (d = datos) => JSON.stringify(enOrden({ ...VACIO, ...d, ideas: [...(d.ideas ?? [])].sort((a, b) => (a.id < b.id ? -1 : 1)) }));

// De lo que llega de fuera solo se acepta lo que tiene la forma correcta.
function revisado(otro) {
  const d = structuredClone(VACIO);
  for (const [campo, vacio] of Object.entries(VACIO)) {
    const v = otro?.[campo];
    if (v && typeof v === "object" && Array.isArray(v) === Array.isArray(vacio)) d[campo] = v;
  }
  d.ideas = d.ideas.filter((i) => /^mio-[\w-]+$/.test(i?.id) && typeof i.titulo === "string" && Array.isArray(i.hitos));
  return d;
}

const mayor = (a, b) => (JSON.stringify(a) >= JSON.stringify(b) ? a : b);

// Junta otro progreso con el de aquí. De cada cosa se queda con lo último que hiciste, en el dispositivo que sea.
// Devuelve si aquí ha cambiado algo. No guarda: eso lo decide quien la llama.
export function juntar(traido) {
  const otro = revisado(traido), antes = resumen();

  for (const [id, s] of Object.entries(otro.sesiones)) {
    const aqui = datos.sesiones[id];
    if (!aqui) { datos.sesiones[id] = s; continue; }
    const mas = aqui.veces === s.veces ? mayor(aqui, s) : aqui.veces > s.veces ? aqui : s;
    datos.sesiones[id] = {
      ...mas,
      hecha: aqui.hecha < s.hecha ? aqui.hecha : s.hecha,
      pendientes: (aqui.pendientes ?? []).filter((p) => (s.pendientes ?? []).includes(p)), // hecha en uno, hecha en los dos
    };
  }
  for (const [d, min] of Object.entries(otro.dias)) datos.dias[d] = Math.max(datos.dias[d] ?? 0, min);

  for (const campo of CAMPOS) {
    const final = { ...comoMapa(datos, campo) }, suyo = comoMapa(otro, campo);
    for (const k of new Set([...Object.keys(final), ...Object.keys(suyo)])) {
      const marca = `${campo}/${k}`, a = datos.cuando[marca] ?? 0, b = otro.cuando[marca] ?? 0;
      if (b > a) { // lo suyo es más nuevo, también si lo ha borrado
        if (suyo[k] === undefined) delete final[k]; else final[k] = suyo[k];
        datos.cuando[marca] = b;
      } else if (a === b && suyo[k] !== undefined) { // no se sabe cuál es más nuevo: no se pierde nada
        final[k] = final[k] === undefined ? suyo[k]
          : campo === "hitos" ? [...new Set([...final[k], ...suyo[k]])].sort((x, y) => x - y)
          : campo === "tarjetas" && final[k].caja !== suyo[k].caja ? (final[k].caja > suyo[k].caja ? final[k] : suyo[k])
          : mayor(final[k], suyo[k]);
      }
    }
    if (campo === "ideas") datos.ideas = Object.values(final);
    else if (campo === "sueltos") for (const s of SUELTOS) datos[s] = final[s] ?? null;
    else datos[campo] = final;
  }
  foto = retrato(); // esto no lo has cambiado tú ahora: no se apunta como nuevo
  return resumen() !== antes;
}

export function borrarTodo() {
  Object.assign(datos, structuredClone(VACIO));
  foto = retrato();
  escribir();
  dispatchEvent(new Event("borrado")); // sincro.js suelta este dispositivo: si no, volvería todo
}
