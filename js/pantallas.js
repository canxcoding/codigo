// Las pantallas con pestañas y las de detalle. Cada función devuelve un elemento ya montado.

import { crear, limpiar, formato, icono, renglon, rotulo, talla, duracion, plural, avisar, mandarAClaude } from "./piezas.js";
import { pegatina } from "./pegatinas.js";
import * as P from "./progreso.js";
import * as C from "./curso.js";
import * as Instalar from "./instalar.js";
import { comoVa } from "./enlazar.js";
import { leerFicha } from "./test.js";

export const enMovil = () => matchMedia("(pointer: coarse) and (max-width: 900px)").matches;
const DONDE = { movil: "En el móvil", pc: "En el ordenador" };

// ---------- Trozos que se repiten ----------

// El álbum de un módulo: una casilla por lección. Al terminarla, se queda pegada su pegatina.
function album(m, siguiente) {
  return `<ol class="album">${m.sesiones.map((s, i) => {
    const hecha = P.hecha(s.id), falta = P.pendientes(s.id).length;
    const dicho = falta ? "te faltan tareas" : hecha ? "hecha" : s === siguiente ? "la siguiente" : "sin hacer";
    return `<li class="${hecha ? "pegada" : s === siguiente ? "actual" : ""}">
      <a href="#/leccion/${s.id}${falta ? "/pendiente" : ""}" aria-label="Lección ${i + 1}, ${limpiar(s.titulo)}: ${dicho}">
        ${hecha ? pegatina(s.id) : `<b>${i + 1}</b>`}${falta ? '<i class="falta"></i>' : ""}</a></li>`;
  }).join("")}</ol>`;
}

// Lo mismo en pequeño y sin tocar: para la ruta.
const tira = (m, siguiente) => `<div class="tira" aria-hidden="true">${m.sesiones.map((s, i) =>
  P.hecha(s.id) ? pegatina(s.id) : `<b class="${s === siguiente ? "actual" : ""}">${i + 1}</b>`).join("")}</div>`;

function filaSesion(s, siguiente) {
  const falta = P.pendientes(s.id).length;
  const [estado, clase] = falta ? [`Te falta ${plural(falta, "tarea", "tareas")}`, "ambar"]
    : P.hecha(s.id) ? ["Hecha", "luz"]
    : P.datos.aMedias?.sesion === s.id ? ["A medias", "luz"]
    : s === siguiente ? ["Siguiente", "luz"] : [DONDE[s.donde], ""];
  return `<a class="fila" href="#/leccion/${s.id}${falta ? "/pendiente" : ""}">
    <span class="mini ${s === siguiente ? "actual" : ""}">${P.hecha(s.id) ? pegatina(s.id) : `<b>${s.modulo.sesiones.indexOf(s) + 1}</b>`}</span>
    <span><b>${limpiar(s.titulo)}</b><small class="${clase}">${estado}</small></span>
    <span class="cifra">${duracion(s.min)}</span></a>`;
}

const barraHitos = (p) => {
  const n = P.hitosHechos(p.id).length;
  return `<div class="hitos-barra" aria-hidden="true">${p.hitos.map((_, i) => `<i class="${i < n ? "encendido" : ""}"></i>`).join("")}</div>`;
};

function filaProyecto(p, detalle) {
  const n = P.hitosHechos(p.id).length, listo = C.proyectoTerminado(p);
  const texto = listo ? "Terminado" : n ? `${n} de ${p.hitos.length}` : detalle;
  return `<a class="fila" href="#/proyecto/${p.id}">
    <span class="cuadro ${listo ? "encendido" : ""}">${icono(listo ? "hecho" : "proyectos")}</span>
    <span><b>${limpiar(p.titulo)}</b><small class="${n ? "luz" : ""}">${limpiar(texto)}</small></span>${icono("sigue")}</a>`;
}

function calendario() {
  const hoy = new Date(), mes = hoy.getMonth(), ano = hoy.getFullYear();
  const huecos = (new Date(ano, mes, 1).getDay() + 6) % 7;
  const total = new Date(ano, mes + 1, 0).getDate();
  const dias = Array.from({ length: total }, (_, i) => {
    const min = P.datos.dias[P.dia(new Date(ano, mes, i + 1))] ?? 0;
    const luz = min >= 30 ? "mucho" : min >= 1 ? "algo" : "";
    return `<span class="${luz}${i + 1 === hoy.getDate() ? " es-hoy" : ""}">${i + 1}</span>`;
  });
  return `<div class="calendario" aria-hidden="true">${[..."LMXJVSD"].map((d) => `<i>${d}</i>`).join("")}${"<span></span>".repeat(huecos)}${dias.join("")}</div>`;
}

const minutosDelMes = () => {
  const mes = P.dia().slice(0, 7);
  return Object.entries(P.datos.dias).filter(([d]) => d.startsWith(mes)).reduce((suma, [, m]) => suma + m, 0);
};

export const detalle = (volver, contenido, clase = "") => crear(`
  <main class="pantalla detalle ${clase}">
    <a class="redondo volver" href="${volver}" aria-label="Volver">${icono("atras")}</a>${contenido}
  </main>`);

// ---------- Hoy ----------

export function hoy() {
  const s = C.siguiente(), m = C.moduloActual(), p = C.proyectoActual();
  const semana = P.sesionesDeLaSemana(), tarjetas = P.tocanHoy().length;
  const proximas = Object.values(P.datos.tarjetas).map((t) => t.toca).sort()[0];
  const otra = s?.donde === "pc" && enMovil() ? C.siguienteMovil() : null;
  const aMedias = s && P.datos.aMedias?.sesion === s.id;

  const repaso = tarjetas ? plural(tarjetas, "tarjeta", "tarjetas") : proximas ? `vuelve el ${Number(proximas.slice(8))}` : "al acabar una lección";

  return crear(`<main class="pantalla hoy">
    <div class="portada" role="img" aria-label="canx.código"><svg class="firma" aria-hidden="true"><use href="#firma"/></svg><span aria-hidden="true">código</span></div>

    <section class="coleccion">
      ${renglon(m.titulo, `${C.hechasDe(m)} de ${m.sesiones.length}`, `#/modulo/${m.id}`, "cabeza")}
      ${album(m, s)}
    </section>

    <section class="toca">
      ${s ? `<p>${icono(s.donde)}${DONDE[s.donde]}, ${duracion(s.min)}</p>
      <h1 class="${talla(s.titulo)}">${limpiar(s.titulo)}</h1>
      <a class="principal" href="#/leccion/${s.id}">${aMedias ? "Continuar" : "Empezar"}</a>`
      : `<h1 class="justa">Has llegado al final de lo que hay escrito</h1>
      <a class="principal" href="#/proyectos">Elegir un proyecto</a>`}
      <div class="renglones">
        ${otra ? renglon("Sin ordenador", otra.titulo, `#/leccion/${otra.id}`) : ""}
        ${renglon("Repaso", repaso, "#/repaso")}
        ${renglon(p.titulo, `${P.hitosHechos(p.id).length} de ${p.hitos.length}`, `#/proyecto/${p.id}`)}
        ${renglon("Esta semana", `${semana} de ${C.meta}`, "#/sesiones")}
      </div>
      ${Instalar.sePuede() ? `<button type="button" class="suave" data-instalar>${icono("bajar")} Instalar en este dispositivo</button>` : ""}
    </section>
  </main>`);
}

// ---------- Ruta ----------

export function ruta() {
  const actual = C.moduloActual();
  const pausa = (id) => C.pausas.filter((x) => x.despues === id)
    .map((x) => `<li class="pausa">${rotulo(x.titulo, x.cuando)}</li>`).join("");
  return crear(`<main class="pantalla ruta">
    <h1>Ruta</h1>
    <ol class="camino">
      ${C.modulos.map((m) => `
        <li class="${C.terminado(m) ? "pasado" : m === actual ? "actual" : m.sesiones.length ? "" : "lejos"}"><a href="#/modulo/${m.id}">
          <b class="numero">${m.n}</b>
          <div>${rotulo(m.titulo)}<small>${limpiar(m.cuando)}</small>
            ${m === actual ? `<p>${formato(m.resumen)}</p>` : ""}
            ${m.sesiones.length ? tira(m, C.siguiente()) : ""}</div></a></li>${pausa(m.id)}`).join("")}
      <li><a href="#/proyectos"><b class="numero">${icono("sigue")}</b><div>${rotulo("Lo que tú quieras", "Julio")}</div></a></li>
    </ol>
  </main>`);
}

// ---------- Un módulo ----------

const ICONO_RECURSO = { video: "video", lectura: "lectura", practica: "practica" };

export function modulo(id) {
  const m = C.modulo(id);
  if (!m) return hoy();
  const s = C.siguiente(), p = C.proyecto(m.proyecto);
  const sigue = m.sesiones.find((x) => !P.hecha(x.id));
  return detalle("#/ruta", `
    <header class="titular">
      <b class="numero">${m.n}</b>
      <div><h1>${limpiar(m.titulo)}</h1><p>${formato(m.resumen)}</p><small>${limpiar(m.cuando)}</small></div>
    </header>
    ${sigue ? `<a class="principal" href="#/leccion/${sigue.id}">${sigue === m.sesiones[0] ? "Empezar" : "Seguir"}</a>` : ""}
    <div class="columnas">
      ${m.sesiones.length
        ? `<section class="lista">${rotulo("Lecciones", `${C.hechasDe(m)} de ${m.sesiones.length}`)}${m.sesiones.map((x) => filaSesion(x, s)).join("")}</section>`
        : `<section class="lista previstas">${rotulo("Lecciones")}<p class="nota">Todavía no están escritas. Esto es lo que tendrán; mientras, los vídeos y el proyecto ya sirven.</p>
           ${m.previstas.map((t, i) => `<div class="fila"><span class="mini"><b>${i + 1}</b></span><span><b>${limpiar(t)}</b></span></div>`).join("")}</section>`}
      <div>
        <section class="lista">${rotulo("Proyecto")}${filaProyecto(p, p.resumen)}</section>
        <section class="lista">${rotulo("Para ver y practicar")}${m.recursos.map((r) => `
          <a class="fila" href="${limpiar(r.url)}" target="_blank" rel="noopener">
            <span class="cuadro">${icono(ICONO_RECURSO[r.tipo])}</span>
            <span><b>${limpiar(r.titulo)}</b><small>${limpiar(r.nota)}</small></span>
            <span class="cifra">${r.min ? duracion(r.min) : icono("fuera")}</span></a>`).join("")}</section>
      </div>
    </div>`);
}

// ---------- Proyectos ----------

export function proyectos() {
  const actual = C.proyectoActual();
  const deRuta = C.proyectos.filter((p) => p.modulo && p !== actual), despues = C.proyectos.filter((p) => !p.modulo);
  const hito = actual.hitos.findIndex((_, i) => !P.hitosHechos(actual.id).includes(i));
  return crear(`<main class="pantalla proyectos">
    <h1>Proyectos</h1>
    <a class="siguiente" href="#/proyecto/${actual.id}">
      <p>Ahora</p><h2 class="${talla(actual.titulo)}">${limpiar(actual.titulo)}</h2>
      ${barraHitos(actual)}
      <small>${hito < 0 ? "Terminado" : `Lo próximo: ${limpiar(actual.hitos[hito])}`}</small>
    </a>
    <a class="fila" href="#/test"><span class="cuadro encendido">${icono("pista")}</span><span><b>¿Qué hago con lo que sé?</b><small>Un test rápido y te propone proyectos</small></span>${icono("sigue")}</a>
    <section class="abiertos">${rotulo("Cuando acabes la ruta")}
      <div class="carrusel" tabindex="0" aria-label="Proyectos para después">${despues.map((p) => {
        const falta = C.leFalta(p).length;
        return `<a class="cartel" href="#/proyecto/${p.id}">${pegatina(p.id)}<b>${limpiar(p.titulo)}</b><p>${limpiar(p.resumen)}</p>
          <small>${falta ? `Te ${falta === 1 ? "falta" : "faltan"} ${plural(falta, "módulo", "módulos")}` : "Ya puedes con él"}</small></a>`;
      }).join("")}</div>
    </section>
    <div class="columnas">
      <section class="lista">${rotulo("Los de la ruta")}${deRuta.map((p) => filaProyecto(p, `Módulo ${C.modulo(p.modulo).n}`)).join("")}</section>
      <section class="lista">${rotulo("Los tuyos")}${P.datos.ideas.map((p) => filaProyecto(p, p.resumen || "Sin empezar")).join("")}
        <a class="fila" href="#/idea"><span class="cuadro">${icono("mas")}</span><span><b>Apuntar una idea</b><small>Aunque todavía no sepas hacerla</small></span></a></section>
    </div>
  </main>`);
}

function mensajeProyecto(p) {
  const hechos = P.hitosHechos(p.id), sigue = p.hitos.find((_, i) => !hechos.includes(i));
  const sabidos = C.modulos.filter(C.terminado).map((m) => m.titulo);
  return `Quiero hacer un proyecto mío y aprender haciéndolo. Ayúdame a prepararlo, sin escribir todavía el código.

Proyecto: ${p.titulo}. ${p.resumen ?? ""}
${p.con ? `Con: ${p.con}\n` : ""}Partes: ${p.hitos.join("; ")}
${hechos.length ? `Ya tengo: ${hechos.map((i) => p.hitos[i]).join("; ")}\n` : ""}Lo próximo: ${sigue ?? "ampliarlo"}
Lo que he estudiado: ${sabidos.length ? sabidos.join(", ") : "estoy empezando"}
${P.datos.notas[p.id] ? `Mis notas: ${P.datos.notas[p.id]}\n` : ""}
Hazme primero las preguntas que necesites, de una en una. Después divide lo próximo en pasos que pueda terminar en una tarde, dime cuáles debería escribir a mano porque se aprende con ellos y cuáles puede hacer una IA, y cómo comprobar cada uno.`;
}

export function proyecto(id) {
  const p = C.proyecto(id);
  if (!p) return proyectos();
  const mio = P.datos.ideas.includes(p), falta = C.leFalta(p);
  const el = detalle("#/proyectos", `
    <header class="titular"><div><h1>${limpiar(p.titulo)}</h1><p>${limpiar(p.resumen ?? "")}</p>${p.con ? `<small>Con ${limpiar(p.con)}</small>` : ""}</div></header>
    ${falta.length ? `<section class="lista">${rotulo("Antes te conviene")}${falta.map((m) => `
      <a class="fila" href="#/modulo/${m.id}"><span class="cuadro">${m.n}</span><span><b>${limpiar(m.titulo)}</b></span>${icono("sigue")}</a>`).join("")}</section>` : ""}
    <div class="columnas">
      <section class="lista hitos">${rotulo("Partes")}${p.hitos.map((h, i) => `
        <label class="compruebo"><input type="checkbox" data-hito="${i}" ${P.hitosHechos(id).includes(i) ? "checked" : ""}><i>${icono("hecho")}</i><span>${limpiar(h)}</span></label>`).join("")}</section>
      <section class="notas"><h2><label for="notas">Notas</label></h2>
        <textarea id="notas" rows="6" placeholder="El enlace a tu repositorio, lo que has decidido, lo que falla">${limpiar(P.datos.notas[id] ?? "")}</textarea>
        <button type="button" class="principal" data-claude>Prepararlo con Claude</button>
        ${p.modulo ? `<a class="suave" href="#/modulo/${p.modulo}">Ir al módulo ${C.modulo(p.modulo).n}</a>` : ""}
        ${mio ? `<button type="button" class="suave" data-borrar>${icono("borrar")} Borrar esta idea</button>` : ""}
      </section>
    </div>`);
  el.addEventListener("change", (e) => {
    if (e.target.dataset.hito === undefined) return;
    P.marcarHito(id, Number(e.target.dataset.hito));
    if (C.proyectoTerminado(p)) avisar("Proyecto terminado");
  });
  el.querySelector("#notas").oninput = (e) => { P.datos.notas[id] = e.target.value; P.guardar(); };
  el.querySelector("[data-claude]").onclick = () => mandarAClaude(mensajeProyecto(p));
  const borrar = el.querySelector("[data-borrar]");
  if (borrar) borrar.onclick = () => confirmar(borrar, "¿Borrarla? Toca otra vez", () => {
    P.datos.ideas = P.datos.ideas.filter((x) => x !== p);
    delete P.datos.hitos[id]; delete P.datos.notas[id];
    P.guardar(); location.hash = "#/proyectos";
  });
  return el;
}

// Pide un segundo toque antes de borrar algo.
export function confirmar(boton, texto, hacer) {
  if (boton.dataset.seguro) return hacer();
  const antes = boton.innerHTML;
  boton.dataset.seguro = "1";
  boton.textContent = texto;
  setTimeout(() => { delete boton.dataset.seguro; boton.innerHTML = antes; }, 4000);
}

export function idea() {
  const el = detalle("#/proyectos", `
    <header class="titular"><div><h1>Una idea</h1></div></header>
    <form>
      <details class="fijo"><summary>Pegar la ficha de Claude</summary><textarea data-ficha rows="4" aria-label="La ficha que te ha dado Claude" placeholder="Nombre: …"></textarea></details>
      <label>Nombre<input name="titulo" required maxlength="60" autocomplete="off"></label>
      <label>Qué hace<textarea name="resumen" rows="3" placeholder="En una frase, como se lo contarías a alguien"></textarea></label>
      <fieldset><legend>Partes, de la más pequeña a la más grande</legend>
        <input name="hito" aria-label="Parte 1" placeholder="Lo mínimo que ya sirve" autocomplete="off">
        ${[2, 3, 4, 5].map((n) => `<input name="hito" aria-label="Parte ${n}" autocomplete="off">`).join("")}</fieldset>
      <button class="principal">Guardar</button>
    </form>`);
  const form = el.querySelector("form");
  el.querySelector("[data-ficha]").oninput = (e) => {
    const ficha = leerFicha(e.target.value);
    if (!ficha) return;
    form.titulo.value = ficha.titulo.slice(0, 60);
    form.resumen.value = ficha.resumen;
    form.querySelectorAll("[name=hito]").forEach((campo, i) => { campo.value = ficha.hitos[i] ?? ""; });
    avisar("Ficha colocada. Revísala y guarda");
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    const f = new FormData(e.target), titulo = f.get("titulo").trim();
    if (!titulo) return;
    const hitos = f.getAll("hito").map((h) => h.trim()).filter(Boolean);
    const id = `mio-${Date.now().toString(36)}`;
    P.datos.ideas.push({ id, titulo, resumen: f.get("resumen").trim(), hitos: hitos.length ? hitos : ["Una primera versión que funcione"] });
    P.guardar();
    location.hash = `#/proyecto/${id}`;
  };
  return el;
}

// ---------- Tú: tiempo, instalar, y lo demás ----------

export function yo() {
  const total = Object.values(P.datos.dias).reduce((a, b) => a + b, 0);
  const el = detalle("#/hoy", `
    <header class="titular"><div><h1>Tu progreso</h1></div></header>
    <dl class="datos">
      <div><dt>Tiempo</dt><dd>${duracion(total)}</dd></div>
      <div><dt>Lecciones</dt><dd>${Object.keys(P.datos.sesiones).length}</dd></div>
      <div><dt>Tarjetas seguras</dt><dd>${P.tarjetasSeguras()}</dd></div>
    </dl>
    <div class="columnas">
      <section class="lista">${rotulo(new Date().toLocaleDateString("es", { month: "long" }).replace(/^./, (c) => c.toUpperCase()), duracion(minutosDelMes()))}${calendario()}</section>
      <div>
        <section class="lista">${rotulo("Esta app")}
          ${Instalar.instalada() ? `<div class="fila"><span class="cuadro encendido">${icono("hecho")}</span><span><b>Instalada</b><small>Funciona sin conexión</small></span></div>`
            : Instalar.sePuede() ? `<button type="button" class="fila" data-instalar><span class="cuadro">${icono("bajar")}</span><span><b>Instalar</b><small>Se abre como una app y sin conexión</small></span></button>`
            : `<div class="fila"><span class="cuadro">${icono("bajar")}</span><span><b>Instalar</b><small>En Chrome: menú de los tres puntos, Instalar aplicación</small></span></div>`}
        </section>
        <section class="lista">${rotulo("Tu progreso")}
          <a class="fila" href="#/enlazar"><span class="cuadro">${icono("pasar")}</span><span><b>Móvil y ordenador, a la vez</b><small data-sincro>${comoVa()}</small></span>${icono("sigue")}</a>
          <a class="fila" href="#/sesiones"><span class="cuadro">${icono("calendario")}</span><span><b>Tus sesiones</b><small>Repartidas en tu semana y en tu calendario</small></span>${icono("sigue")}</a>
        </section>
        <button type="button" class="suave" data-cero>${icono("borrar")} Empezar de cero</button>
      </div>
    </div>`);
  const cero = el.querySelector("[data-cero]");
  cero.onclick = () => confirmar(cero, "Se borra todo lo de este dispositivo. Toca otra vez", () => { P.borrarTodo(); location.hash = "#/hoy"; });
  return el;
}
