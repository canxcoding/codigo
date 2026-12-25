// Carga el curso (carpeta contenido/) y responde preguntas sobre él.

import { datos, hecha, hitosHechos } from "./progreso.js";

const pedir = async (nombre) => {
  const r = await fetch(`contenido/${nombre}.json`);
  if (!r.ok) throw new Error(`No se ha podido abrir ${nombre}.json`);
  return r.json();
};

export let modulos = [];
export let proyectos = [];
export let ideas = []; // el catálogo del test de proyectos
export let pausas = [];
export let meta = 3;
const sesiones = new Map(); // "m1s1" → la sesión, con su módulo dentro
const tarjetas = new Map(); // "m1-igual" → la tarjeta

export async function cargar() {
  const curso = await pedir("curso");
  const [lista, catalogo, ...mods] = await Promise.all([pedir("proyectos"), pedir("ideas"), ...curso.modulos.map(pedir)]);
  proyectos = lista;
  ideas = catalogo;
  modulos = mods;
  pausas = curso.pausas;
  meta = curso.meta_semanal;
  for (const m of modulos) {
    for (const s of m.sesiones) {
      s.modulo = m;
      sesiones.set(s.id, s);
      for (const t of s.tarjetas ?? []) tarjetas.set(t.id, t);
    }
  }
}

export const sesion = (id) => sesiones.get(id);
export const modulo = (id) => modulos.find((m) => m.id === id);
export const tarjeta = (id) => tarjetas.get(id);

export const hechasDe = (m) => m.sesiones.filter((s) => hecha(s.id)).length;
export const terminado = (m) => m.sesiones.length > 0 && hechasDe(m) === m.sesiones.length;

// Las que quedan, en orden.
export const sinHacer = () => [...sesiones.values()].filter((s) => !hecha(s.id));
// La primera sesión sin hacer.
export const siguiente = () => [...sesiones.values()].find((s) => !hecha(s.id));
// La primera que se puede hacer desde el móvil.
export const siguienteMovil = () => [...sesiones.values()].find((s) => !hecha(s.id) && s.donde === "movil");

export const moduloActual = () => siguiente()?.modulo ?? modulos.findLast((m) => m.sesiones.length) ?? modulos[0];

// ---------- Proyectos: los del curso y los tuyos ----------

export const proyecto = (id) => proyectos.find((p) => p.id === id) ?? datos.ideas.find((p) => p.id === id);
export const proyectoActual = () => proyecto(moduloActual().proyecto);
export const proyectoTerminado = (p) => p.hitos.length > 0 && hitosHechos(p.id).length >= p.hitos.length;

// Los módulos que conviene tener hechos antes de un proyecto y todavía no lo están.
export const leFalta = (p) => (p.necesita ?? []).map(modulo).filter((m) => m && !terminado(m));
