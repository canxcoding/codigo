// Las pantallas con pestañas y las de detalle. Cada función devuelve un elemento ya montado.

import { crear, limpiar, formato, icono, anillo, tramosDe, duracion, plural, avisar, copiar, mandarAClaude } from "./piezas.js";
import * as P from "./progreso.js";
import * as C from "./curso.js";
import * as Instalar from "./instalar.js";

const enMovil = () => matchMedia("(pointer: coarse) and (max-width: 900px)").matches;
const DONDE = { movil: "En el móvil", pc: "En el ordenador" };

// ---------- Trozos que se repiten ----------

function filaSesion(s, siguiente) {
  const falta = P.pendientes(s.id).length;
  const [estado, clase] = falta ? [`Te falta ${plural(falta, "tarea", "tareas")}`, "ambar"]
    : P.hecha(s.id) ? ["Hecha", "luz"]
    : P.datos.aMedias?.sesion === s.id ? ["A medias", "luz"]
    : s === siguiente ? ["Siguiente", "luz"] : [DONDE[s.donde], ""];
  return `<a class="fila" href="#/leccion/${s.id}${falta ? "/pendiente" : ""}">
    <span class="cuadro ${P.hecha(s.id) && !falta ? "encendido" : ""}">${icono(P.hecha(s.id) && !falta ? "hecho" : s.donde)}</span>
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

const detalle = (volver, contenido, clase = "") => crear(`
  <main class="pantalla detalle ${clase}">
    <a class="redondo volver" href="${volver}" aria-label="Volver">${icono("atras")}</a>${contenido}
  </main>`);

// ---------- Hoy ----------

export function hoy() {
  const s = C.siguiente(), m = C.moduloActual(), p = C.proyectoActual();
  const queda = m.sesiones.filter((x) => !P.hecha(x.id)).reduce((t, x) => t + x.min, 0);
  const semana = P.sesionesDeLaSemana(), tarjetas = P.tocanHoy().length;
  const proximas = Object.values(P.datos.tarjetas).map((t) => t.toca).sort()[0];
  const otra = s?.donde === "pc" && enMovil() ? C.siguienteMovil() : null;
  const aMedias = s && P.datos.aMedias?.sesion === s.id;

  return crear(`<main class="pantalla hoy">
    <section class="cielo">
      <a href="#/modulo/${m.id}" aria-label="Módulo ${m.n}, ${limpiar(m.titulo)}: ${C.hechasDe(m)} de ${m.sesiones.length} sesiones">
        ${anillo(tramosDe(m, P.hecha, s), { centro: `<span>Módulo ${m.n}</span><b>${C.hechasDe(m)}<small>/${m.sesiones.length}</small></b>` })}
      </a>
      <dl>
        <div><dt>Esta semana</dt><dd>${semana} de ${C.meta}</dd></div>
        <div class="menor"><dt>Queda del módulo</dt><dd>${queda ? duracion(queda) : "Nada"}</dd></div>
      </dl>
    </section>

    ${s ? `<section class="siguiente">
      <p>${icono(s.donde)}${DONDE[s.donde]}, ${duracion(s.min)}</p>
      <h1>${limpiar(s.titulo)}</h1>
      <a class="principal" href="#/leccion/${s.id}">${aMedias ? "Continuar" : "Empezar"}</a>
      ${otra ? `<a class="alternativa" href="#/leccion/${otra.id}"><span>Sin ordenador: <b>${limpiar(otra.titulo)}</b></span>${icono("sigue")}</a>` : ""}
    </section>` : `<section class="siguiente"><h1>Has llegado al final de lo que hay escrito</h1>
      <a class="principal" href="#/proyectos">Elegir un proyecto</a></section>`}

    <div class="mosaico">
      <a class="tarjeta-luz" href="#/repaso">
        <h2>Repaso</h2><b class="grande">${tarjetas}</b>
        <small>${tarjetas ? (tarjetas === 1 ? "tarjeta hoy" : "tarjetas hoy") : proximas ? `vuelve el ${Number(proximas.slice(8))}` : "al acabar una lección"}</small>
      </a>
      <a class="tarjeta-luz alta" href="#/yo"><h2>Este mes</h2><b class="grande">${duracion(minutosDelMes())}</b>${calendario()}</a>
      <a class="tarjeta-luz" href="#/proyecto/${p.id}"><h2>Proyecto</h2><b>${limpiar(p.titulo)}</b>${barraHitos(p)}</a>
    </div>

    <section class="lista"><h2>${limpiar(m.titulo)}</h2>${m.sesiones.map((x) => filaSesion(x, s)).join("")}</section>
    ${Instalar.sePuede() ? `<button type="button" class="fila sola" data-instalar><span class="cuadro">${icono("bajar")}</span><span><b>Instalar en este dispositivo</b><small>Se abre como una app y sin conexión</small></span></button>` : ""}
  </main>`);
}

// ---------- Ruta ----------

export function ruta() {
  const actual = C.moduloActual();
  const pausa = (id) => C.pausas.filter((x) => x.despues === id)
    .map((x) => `<li class="pausa"><span>${limpiar(x.titulo)}</span><small>${limpiar(x.cuando)}</small></li>`).join("");
  return crear(`<main class="pantalla ruta">
    <h1>Ruta</h1>
    <ol class="camino">
      ${C.modulos.map((m) => {
        const estado = C.terminado(m) ? "pasado" : m === actual ? "actual" : "";
        const detalle = m.sesiones.length ? `${C.hechasDe(m)} de ${m.sesiones.length} sesiones` : "Vídeos y proyecto";
        return `<li class="${estado}"><a href="#/modulo/${m.id}">
          ${anillo(m.sesiones.length ? tramosDe(m, P.hecha, C.siguiente()) : ["apagado"], { radio: 23, grosor: 4, centro: m.n })}
          <span><b>${limpiar(m.titulo)}</b><small>${limpiar(m.cuando)}</small>${m === actual ? `<em>${formato(m.resumen)}</em>` : ""}</span>
          <span class="cifra">${detalle}</span></a></li>${pausa(m.id)}`;
      }).join("")}
      <li class="meta"><a href="#/proyectos">
        <div class="anillo final" style="--lado:54px">${icono("proyectos")}</div>
        <span><b>Lo que tú quieras</b><small>Julio</small></span></a></li>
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
      ${anillo(m.sesiones.length ? tramosDe(m, P.hecha, s) : ["apagado"], { radio: 46, grosor: 7, centro: `<b>${m.n}</b>` })}
      <div><h1>${limpiar(m.titulo)}</h1><p>${formato(m.resumen)}</p><small>${limpiar(m.cuando)}</small></div>
    </header>
    ${sigue ? `<a class="principal" href="#/leccion/${sigue.id}">${sigue === m.sesiones[0] ? "Empezar" : "Seguir"}</a>` : ""}
    <div class="columnas">
      ${m.sesiones.length
        ? `<section class="lista"><h2>Lecciones</h2>${m.sesiones.map((x) => filaSesion(x, s)).join("")}</section>`
        : `<section class="lista previstas"><h2>Lecciones</h2><p class="nota">Todavía no están escritas. Esto es lo que tendrán; mientras, los vídeos y el proyecto ya sirven.</p>
           ${m.previstas.map((t) => `<div class="fila"><span class="cuadro">${icono("hoy")}</span><span><b>${limpiar(t)}</b></span></div>`).join("")}</section>`}
      <div>
        <section class="lista"><h2>Proyecto</h2>${filaProyecto(p, p.resumen)}</section>
        <section class="lista"><h2>Para ver y practicar</h2>${m.recursos.map((r) => `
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
    <a class="siguiente enlazada" href="#/proyecto/${actual.id}">
      <p>Ahora</p><h2>${limpiar(actual.titulo)}</h2>
      ${barraHitos(actual)}
      <small>${hito < 0 ? "Terminado" : `Lo próximo: ${limpiar(actual.hitos[hito])}`}</small>
    </a>
    <section class="abiertos"><h2>Cuando acabes la ruta</h2>
      <div class="carrusel" tabindex="0" aria-label="Proyectos para después">${despues.map((p, i) => {
        const falta = C.leFalta(p).length;
        return `<a class="cartel" style="--i:${i}" href="#/proyecto/${p.id}"><b>${limpiar(p.titulo)}</b><p>${limpiar(p.resumen)}</p>
          <small>${falta ? `Te ${falta === 1 ? "falta" : "faltan"} ${plural(falta, "módulo", "módulos")}` : "Ya puedes con él"}</small></a>`;
      }).join("")}</div>
    </section>
    <div class="columnas">
      <section class="lista"><h2>Los de la ruta</h2>${deRuta.map((p) => filaProyecto(p, `Módulo ${C.modulo(p.modulo).n}`)).join("")}</section>
      <section class="lista"><h2>Los tuyos</h2>${P.datos.ideas.map((p) => filaProyecto(p, p.resumen || "Sin empezar")).join("")}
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
    ${falta.length ? `<section class="lista"><h2>Antes te conviene</h2>${falta.map((m) => `
      <a class="fila" href="#/modulo/${m.id}"><span class="cuadro">${m.n}</span><span><b>${limpiar(m.titulo)}</b></span>${icono("sigue")}</a>`).join("")}</section>` : ""}
    <div class="columnas">
      <section class="lista hitos"><h2>Partes</h2>${p.hitos.map((h, i) => `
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
function confirmar(boton, texto, hacer) {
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
      <label>Nombre<input name="titulo" required maxlength="60" autocomplete="off"></label>
      <label>Qué hace<textarea name="resumen" rows="3" placeholder="En una frase, como se lo contarías a alguien"></textarea></label>
      <fieldset><legend>Partes, de la más pequeña a la más grande</legend>
        <input name="hito" aria-label="Parte 1" placeholder="Lo mínimo que ya sirve" autocomplete="off">
        <input name="hito" aria-label="Parte 2" autocomplete="off"><input name="hito" aria-label="Parte 3" autocomplete="off"></fieldset>
      <button class="principal">Guardar</button>
    </form>`);
  el.querySelector("form").onsubmit = (e) => {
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

// ---------- Tú: tiempo, instalar, pasar el progreso ----------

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
      <section class="tarjeta-luz"><h2>${new Date().toLocaleDateString("es", { month: "long" }).replace(/^./, (c) => c.toUpperCase())}</h2>${calendario()}</section>
      <div>
        <section class="lista"><h2>Esta app</h2>
          ${Instalar.instalada() ? `<div class="fila"><span class="cuadro encendido">${icono("hecho")}</span><span><b>Instalada</b><small>Funciona sin conexión</small></span></div>`
            : Instalar.sePuede() ? `<button type="button" class="fila" data-instalar><span class="cuadro">${icono("bajar")}</span><span><b>Instalar</b><small>Se abre como una app y sin conexión</small></span></button>`
            : `<div class="fila"><span class="cuadro">${icono("bajar")}</span><span><b>Instalar</b><small>En Chrome: menú de los tres puntos, Instalar aplicación</small></span></div>`}
        </section>
        <section class="lista"><h2>Pasar tu progreso</h2>
          <p class="nota">El móvil y el ordenador no se hablan entre ellos. Copia en uno y pega en el otro: se juntan, no se borra nada.</p>
          <button type="button" class="fila" data-sacar><span class="cuadro">${icono("copiar")}</span><span><b>Copiar lo de aquí</b></span></button>
          <form class="fila meter"><span class="cuadro">${icono("pasar")}</span><input name="texto" placeholder="Pegar lo del otro" aria-label="Pegar el progreso del otro dispositivo" autocomplete="off"><button class="suave">Juntar</button></form>
        </section>
        <button type="button" class="suave" data-cero>${icono("borrar")} Empezar de cero</button>
      </div>
    </div>`);
  el.querySelector("[data-sacar]").onclick = () => {
    const texto = P.exportar();
    if (navigator.share && enMovil()) navigator.share({ text: texto }).catch(() => {});
    else copiar(texto, "Copiado. Pégalo en el otro dispositivo");
  };
  el.querySelector(".meter").onsubmit = (e) => {
    e.preventDefault();
    try { P.importar(e.target.texto.value); avisar("Progreso juntado"); dispatchEvent(new HashChangeEvent("hashchange")); }
    catch { avisar("Eso no parece un progreso copiado de aquí"); }
  };
  const cero = el.querySelector("[data-cero]");
  cero.onclick = () => confirmar(cero, "Se borra todo lo de este dispositivo. Toca otra vez", () => { P.borrarTodo(); location.hash = "#/hoy"; });
  return el;
}
