// Cuatro preguntas rápidas y una concreta. Con eso y lo que ya sabes, propone proyectos del catálogo (contenido/ideas.json).

import { crear, limpiar, formato, icono, rotulo, avisar, mandarAClaude } from "./piezas.js";
import { detalle } from "./pantallas.js";
import * as P from "./progreso.js";
import * as C from "./curso.js";

const PREGUNTAS = [
  { id: "tema", texto: "¿Con qué te apetece trastear?", opciones: { musica: "Música", video: "Vídeo", ropa: "Ropa y marcas", deporte: "Balonmano", juego: "Juegos", web: "Mi web" } },
  { id: "para", texto: "¿Qué quieres sacar de ahí?", opciones: { ahorra: "Dejar de hacer algo a mano", ensena: "Algo que enseñar", juega: "Que la gente juegue", datos: "Entender mis números" } },
  { id: "quien", texto: "¿Quién lo va a usar?", opciones: { yo: "Yo", amigos: "Mi gente", cliente: "Una marca", todos: "Cualquiera" } },
  { id: "tiempo", texto: "¿Cuánto rato le das?", opciones: { 1: "Una tarde", 2: "Un fin de semana", 3: "Varias semanas" } },
];
const TIEMPO = { 1: "Una tarde", 2: "Un fin de semana", 3: "Varias semanas" };

// ---------- Elegir ----------

const puntos = (idea, g) =>
  (idea.tema.includes(g.tema) ? 5 : 0) + (idea.para.includes(g.para) ? 3 : 0) + (idea.quien.includes(g.quien) ? 1 : 0) + (2 - Math.abs(idea.tiempo - g.tiempo));

// El último módulo que te falta para una idea. Cuanto más alto, más lejos queda.
const lejos = (i) => Math.max(0, ...i.falta.map((m) => m.n));

// Dos que ya puedes hacer y una para la que te falta poco. Si aún no hay ninguna posible, las más cercanas.
export function proponer(gustos, saltar = 0) {
  const puestas = new Set(P.datos.ideas.map((i) => i.de));
  const lista = C.ideas.filter((i) => !puestas.has(i.id))
    .map((i) => ({ ...i, falta: C.leFalta(i), puntos: puntos(i, gustos) }))
    .sort((a, b) => b.puntos - a.puntos || lejos(a) - lejos(b));
  const ya = lista.filter((i) => !i.falta.length), luego = lista.filter((i) => i.falta.length);
  const trozo = (de, cuantas) => Array.from({ length: Math.min(cuantas, de.length) }, (_, n) => de[(saltar * cuantas + n) % de.length]);
  return ya.length ? [...trozo(ya, 2), ...trozo(luego, 3 - Math.min(2, ya.length))] : trozo(luego.sort((a, b) => lejos(a) - lejos(b) || b.puntos - a.puntos), 3);
}

function falta({ falta: f }) {
  if (!f.length) return "Ya puedes con él";
  return f.length === 1 ? `Cuando acabes «${f[0].titulo}»` : `Te faltan ${f.length} módulos, hasta «${f.at(-1).titulo}»`;
}

function guardar(idea, gustos) {
  const id = `mio-${Date.now().toString(36)}`;
  P.datos.ideas.push({ id, de: idea.id, titulo: idea.titulo, resumen: idea.resumen, con: idea.con, hitos: idea.hitos, necesita: idea.necesita });
  if (gustos.deseo) P.datos.notas[id] = `Lo que quería: ${gustos.deseo}`;
  P.guardar();
  avisar("En tus proyectos");
  location.hash = `#/proyecto/${id}`;
}

function mensaje(g, propuestas) {
  const sabe = C.modulos.filter(C.terminado).map((m) => `${m.titulo} (${m.resumen.replace(/`/g, "")})`);
  const dicho = PREGUNTAS.map((p) => `- ${p.texto} ${p.opciones[g[p.id]]}`).join("\n");
  return `Estoy aprendiendo a programar y quiero un proyecto pequeño para asentar lo que sé. Ayúdame a elegirlo.

Mis respuestas:
${dicho}
${g.deseo ? `\nLo que me gustaría que existiera: ${g.deseo}\n` : ""}
Lo que he terminado del curso: ${sabe.length ? sabe.join("; ") : "todavía nada, estoy empezando"}
Ideas que ya me han propuesto: ${propuestas.map((i) => i.titulo).join(", ")}

Primero hazme UNA pregunta concreta para entender qué quiero de verdad, y espera a que responda. Después propón un solo proyecto que pueda hacer con lo que ya he terminado y, como mucho, una cosa nueva. No escribas código. Cuando me convenza, acaba con esta ficha tal cual, para pegarla en mi app:

Nombre: …
Qué hace: …
Partes:
- la más pequeña que ya sirve
- …
- …`;
}

// ---------- La pantalla ----------

export function test() {
  const g = { ...P.datos.gustos };
  let n = 0, vuelta = 0;
  const el = detalle("#/proyectos", "<div data-hueco></div>");
  const hueco = el.querySelector("[data-hueco]");
  const poner = (html) => { hueco.replaceChildren(crear(`<div class="test">${html}</div>`)); if (el.isConnected) { scrollTo(0, 0); hueco.querySelector("h1")?.focus({ preventScroll: true }); } };
  const marcha = () => `<div class="hitos-barra" role="img" aria-label="Pregunta ${n + 1} de ${PREGUNTAS.length + 1}">${Array.from({ length: PREGUNTAS.length + 1 }, (_, i) => `<i class="${i <= n ? "encendido" : ""}"></i>`).join("")}</div>`;

  function preguntar() {
    if (n === PREGUNTAS.length) return concretar();
    const p = PREGUNTAS[n];
    poner(`${marcha()}<h1 tabindex="-1">${p.texto}</h1>
      <div class="opciones">${Object.entries(p.opciones).map(([id, texto]) => `<button type="button" data-op="${id}" ${String(g[p.id]) === id ? 'aria-checked="true"' : ""}>${texto}</button>`).join("")}</div>
      ${n ? `<button type="button" class="suave" data-antes>${icono("atras")} La anterior</button>` : ""}`);
    hueco.querySelectorAll("[data-op]").forEach((b) => { b.onclick = () => { g[p.id] = p.id === "tiempo" ? Number(b.dataset.op) : b.dataset.op; n++; preguntar(); }; });
    if (n) hueco.querySelector("[data-antes]").onclick = () => { n--; preguntar(); };
  }

  function concretar() {
    poner(`${marcha()}<h1 tabindex="-1">En concreto, ¿qué te gustaría que existiera?</h1>
      <textarea rows="4" aria-label="Lo que te gustaría que existiera" placeholder="Algo que te da pereza hacer a mano, o que te gustaría enseñar">${limpiar(g.deseo ?? "")}</textarea>
      <button type="button" class="principal" data-ver>Ver ideas</button>
      <button type="button" class="suave" data-antes>${icono("atras")} La anterior</button>`);
    hueco.querySelector("[data-antes]").onclick = () => { n--; preguntar(); };
    hueco.querySelector("[data-ver]").onclick = () => {
      g.deseo = hueco.querySelector("textarea").value.trim();
      P.datos.gustos = { ...g };
      P.guardar();
      ensenar();
    };
  }

  function ensenar() {
    const lista = proponer(g, vuelta);
    poner(`<h1 tabindex="-1">Para ti</h1>
      <div class="propuestas">${lista.map((i) => `
        <article><h2>${limpiar(i.titulo)}</h2><p>${limpiar(i.resumen)}</p>
          <small class="${i.falta.length ? "" : "luz"}">${limpiar(falta(i))}. ${TIEMPO[i.tiempo]}</small>
          <ol>${i.hitos.map((h) => `<li>${limpiar(h)}</li>`).join("")}</ol>
          <button type="button" class="suave" data-coger="${i.id}">${icono("mas")} Me lo quedo</button></article>`).join("")}</div>
      <section class="lista">${rotulo(g.deseo ? "Lo tuyo" : "¿Ninguna?")}
        ${g.deseo ? `<blockquote>${limpiar(g.deseo)}</blockquote>` : ""}
        <p class="nota">Claude te hace una pregunta, lo ajusta a lo que ya sabes y te da una ficha. La pegas en «Apuntar una idea».</p>
        <button type="button" class="principal" data-claude>Afinarlo con Claude</button>
        <a class="suave" href="#/idea">${icono("mas")} Apuntar una idea</a>
        <button type="button" class="suave" data-otras>${icono("repetir")} Otras tres</button>
        <button type="button" class="suave" data-repetir>${icono("atras")} Cambiar mis respuestas</button>
      </section>`);
    hueco.querySelectorAll("[data-coger]").forEach((b) => { b.onclick = () => guardar(lista.find((i) => i.id === b.dataset.coger), g); });
    hueco.querySelector("[data-claude]").onclick = () => mandarAClaude(mensaje(g, lista));
    hueco.querySelector("[data-otras]").onclick = () => { vuelta++; ensenar(); };
    hueco.querySelector("[data-repetir]").onclick = () => { n = 0; preguntar(); };
  }

  P.datos.gustos ? ensenar() : preguntar();
  return el;
}

// Lee la ficha que da Claude ("Nombre: … / Qué hace: … / Partes: - …") y devuelve sus partes, o null.
export function leerFicha(texto) {
  const linea = (nombre) => texto.match(new RegExp(`^[\\s*#>-]*${nombre}\\s*:\\**\\s*(.+)$`, "im"))?.[1].replace(/\*\*/g, "").trim();
  const titulo = linea("Nombre");
  if (!titulo) return null;
  const partes = texto.split(/^[\s*#>]*Partes\s*:?.*$/im)[1] ?? "";
  const hitos = [...partes.matchAll(/^\s*(?:[-*•]|\d+[.)])\s+(.+)$/gm)].map((m) => m[1].replace(/\*\*/g, "").trim());
  return { titulo, resumen: linea("Qué hace") ?? "", hitos };
}
