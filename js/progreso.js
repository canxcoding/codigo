// Todo lo que la app recuerda de ti. Se guarda en este navegador (localStorage), no en internet.
// Cada dispositivo tiene lo suyo: por eso existen exportar() e importar().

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
};

const leer = () => {
  try { return { ...structuredClone(VACIO), ...JSON.parse(localStorage.getItem(CLAVE)) }; }
  catch { return structuredClone(VACIO); }
};

export const datos = leer();

export function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(datos)); }
  catch { /* sin espacio o en modo privado: la app sigue, pero no recuerda */ }
}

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

const MARCA = "canx1:";

export function exportar() {
  const bytes = new TextEncoder().encode(JSON.stringify(datos));
  return MARCA + btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""));
}

// Junta lo que traes con lo que ya hay aquí. Nunca borra: se queda con lo que más avanzado esté.
export function importar(texto) {
  const limpio = texto.replace(/\s/g, "");
  if (!limpio.startsWith(MARCA)) throw new Error("formato");
  const bytes = Uint8Array.from(atob(limpio.slice(MARCA.length)), (c) => c.charCodeAt(0));
  const otro = { ...structuredClone(VACIO), ...JSON.parse(new TextDecoder().decode(bytes)) };

  for (const [id, s] of Object.entries(otro.sesiones)) {
    const aqui = datos.sesiones[id];
    if (!aqui) { datos.sesiones[id] = s; continue; }
    aqui.hecha = aqui.hecha < s.hecha ? aqui.hecha : s.hecha;
    aqui.pendientes = (aqui.pendientes ?? []).filter((p) => (s.pendientes ?? []).includes(p));
  }
  for (const [d, min] of Object.entries(otro.dias)) datos.dias[d] = Math.max(datos.dias[d] ?? 0, min);
  for (const [id, t] of Object.entries(otro.tarjetas)) {
    if (!datos.tarjetas[id] || datos.tarjetas[id].caja < t.caja) datos.tarjetas[id] = t;
  }
  for (const [id, hechos] of Object.entries(otro.hitos)) {
    datos.hitos[id] = [...new Set([...hitosHechos(id), ...hechos])].sort((a, b) => a - b);
  }
  for (const idea of otro.ideas) if (!datos.ideas.some((i) => i.id === idea.id)) datos.ideas.push(idea);
  for (const campo of ["notas", "respuestas", "codigo"]) datos[campo] = { ...otro[campo], ...datos[campo] };
  guardar();
}

export function borrarTodo() {
  Object.assign(datos, structuredClone(VACIO));
  guardar();
}
