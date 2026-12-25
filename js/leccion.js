// El reproductor: una lección a pantalla completa, un paso cada vez.
// También sirve para el repaso de tarjetas.

import { crear, formato, icono, talla, duracion, plural, limpiar } from "./piezas.js";
import { pegatina } from "./pegatinas.js";
import { PASOS } from "./pasos.js";
import * as P from "./progreso.js";
import { siguiente, tarjeta } from "./curso.js";

const CALMA = matchMedia("(prefers-reduced-motion: reduce)");

// El marco común: cerrar, barra de avance, hueco para el paso y botón de abajo.
function marco(volver) {
  const caja = crear(`
    <main class="leccion">
      <header>
        <a class="redondo" href="${volver}" aria-label="Cerrar">${icono("cerrar")}</a>
        <div class="avance" role="progressbar" aria-label="Avance" aria-valuemin="0" aria-valuemax="100"></div>
        <span class="quedan"></span>
      </header>
      <div class="hoja">
        <section class="paso"></section>
        <footer>
          <div class="veredicto" aria-live="assertive"></div>
          <button type="button" class="principal"></button>
        </footer>
      </div>
    </main>`);
  const hueco = caja.querySelector(".paso"), principal = caja.querySelector(".principal"), veredicto = caja.querySelector(".veredicto");
  return {
    caja, hueco, principal, veredicto,
    boton(texto, activo = true) { principal.textContent = texto; principal.disabled = !activo; },
    avance(hechos, total) {
      const barra = caja.querySelector(".avance");
      while (barra.children.length < total) barra.append(document.createElement("i")); // un tramo por paso; si fallas uno, se añade otro
      [...barra.children].forEach((tramo, i) => { tramo.className = i < hechos || hechos === total ? "hecho" : i === hechos ? "ahora" : ""; });
      barra.setAttribute("aria-valuenow", Math.round((hechos / total) * 100));
      caja.querySelector(".quedan").textContent = `${Math.min(hechos + 1, total)}/${total}`;
    },
    poner(cuerpo) {
      veredicto.innerHTML = "";
      caja.dataset.estado = "";
      hueco.replaceChildren(cuerpo);
      if (caja.isConnected) scrollTo(0, 0); // cada paso empieza arriba
      if (caja.isConnected && !CALMA.matches) { // el primer paso ya entra con la pantalla
        cuerpo.animate(
          [{ opacity: 0, transform: "translateX(28px)", filter: "blur(6px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }],
          { duration: 320, easing: "cubic-bezier(.16,1,.3,1)" });
      }
      cuerpo.querySelector("h1")?.setAttribute("tabindex", "-1");
      cuerpo.querySelector("h1")?.focus({ preventScroll: true });
    },
  };
}

// Atajos de teclado: Intro para el botón de abajo, 1-4 para las respuestas.
function teclado(caja, pulsar, tecla) {
  const oir = (e) => {
    if (!caja.isConnected) return removeEventListener("keydown", oir);
    const respondida = e.target.matches("[role=radio][aria-checked=true]"); // Intro sobre la respuesta elegida: comprobar
    const escribiendo = !respondida && e.target.matches("textarea, input, button, a");
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey || !escribiendo)) { e.preventDefault(); pulsar(); }
    else if (!escribiendo || e.target.matches("[role=radio]")) tecla?.(e.key);
  };
  addEventListener("keydown", oir);
}

// ---------- Lección ----------

export function leccion(sesion, soloPendientes = false) {
  const volver = `#/modulo/${sesion.modulo.id}`;
  const m = marco(volver);
  const aMedias = !soloPendientes && P.datos.aMedias?.sesion === sesion.id ? P.datos.aMedias : null;
  const e = aMedias ?? {
    sesion: sesion.id,
    cola: soloPendientes ? [...P.pendientes(sesion.id)] : sesion.pasos.map((_, i) => i),
    en: 0, primera: 0, corregidos: 0, vistos: [], pendientes: [],
  };
  let paso, entrada = Date.now(), siguienteTras = null;

  const contarTiempo = () => {
    const tope = sesion.donde === "pc" ? 10 : 4; // si dejas la app abierta, no cuenta de más
    P.sumarTiempo(Math.min(Date.now() - entrada, tope * 60000));
    entrada = Date.now();
  };

  function avanzar() {
    contarTiempo();
    e.en++;
    if (!soloPendientes) P.datos.aMedias = e;
    P.guardar();
    e.en < e.cola.length ? mostrar() : terminar();
  }

  function mostrar() {
    const i = e.cola[e.en], datosPaso = sesion.pasos[i];
    siguienteTras = null;
    m.avance(e.en, e.cola.length);
    const l = {
      clave: `${sesion.id}-${i}`,
      boton: m.boton,
      seguir: avanzar,
      dejar() { if (!e.pendientes.includes(i)) e.pendientes.push(i); avanzar(); },
      corregir({ ok, primera = ok, titulo, texto, extra = "" }) {
        if (!e.vistos.includes(i)) { e.vistos.push(i); e.corregidos++; if (primera) e.primera++; }
        if (!ok) e.cola.push(i); // vuelve a salir al final
        m.caja.dataset.estado = ok ? "bien" : "mal";
        m.veredicto.innerHTML = `<h2>${icono(ok ? "hecho" : "cerrar")}${limpiar(titulo)}</h2>${texto ? `<p>${formato(texto)}</p>` : ""}${extra}`;
        m.boton("Seguir");
        siguienteTras = avanzar;
        m.principal.focus({ preventScroll: true });
      },
    };
    paso = PASOS[datosPaso.tipo](datosPaso, l);
    m.poner(paso.cuerpo);
  }

  function terminar() {
    if (soloPendientes) {
      P.datos.sesiones[sesion.id].pendientes = e.pendientes;
      P.guardar();
      location.hash = volver;
      return;
    }
    const yaEstaba = P.hecha(sesion.id);
    const nuevas = P.terminarSesion(sesion, e);
    const s = sesion.modulo.sesiones, sigue = siguiente();
    const hechas = s.filter((x) => P.hecha(x.id)).length;
    m.avance(1, 1);
    m.caja.classList.add("final");
    m.poner(crear(`<div>
      ${pegatina(sesion.id, yaEstaba ? "grande" : "grande recien")}
      <h1 class="${talla(sesion.titulo)}">${limpiar(sesion.titulo)}</h1>
      <dl class="datos">
        <div><dt>${limpiar(sesion.modulo.titulo)}</dt><dd>${hechas} de ${s.length}</dd></div>
        ${e.corregidos ? `<div><dt>A la primera</dt><dd>${e.primera} de ${e.corregidos}</dd></div>` : ""}
        ${nuevas ? `<div><dt>Para repasar</dt><dd>${plural(nuevas, "tarjeta", "tarjetas")}</dd></div>` : ""}
        <div><dt>Hoy llevas</dt><dd>${duracion(P.datos.dias[P.dia()] ?? 0)}</dd></div>
      </dl>
      ${e.pendientes.length ? `<p class="texto centro">Te queda ${plural(e.pendientes.length, "tarea", "tareas")} por hacer en el ordenador. ${e.pendientes.length === 1 ? "La tienes" : "Las tienes"} en el módulo.</p>` : ""}
      ${hechas === s.length ? `<a class="fila" href="#/test"><span class="cuadro">${icono("proyectos")}</span><span><b>Haz algo tuyo con esto</b><small>Cuatro preguntas y te propone proyectos</small></span>${icono("sigue")}</a>` : ""}
      ${sigue ? `<a class="fila" href="#/leccion/${sigue.id}"><span class="mini actual"><b>${sigue.modulo.sesiones.indexOf(sigue) + 1}</b></span><span><b>${limpiar(sigue.titulo)}</b><small>Siguiente, ${duracion(sigue.min)}</small></span>${icono("sigue")}</a>` : ""}
    </div>`));
    m.boton("Listo");
    siguienteTras = () => { location.hash = "#/hoy"; };
  }

  const pulsar = () => { if (!m.principal.disabled) (siguienteTras ?? paso.pulsar)(); };
  m.principal.onclick = pulsar;
  teclado(m.caja, pulsar, (t) => paso.tecla?.(t));
  mostrar();
  return m.caja;
}

// ---------- Repaso: tarjetas ----------

export function repaso() {
  const m = marco("#/hoy");
  const cola = P.tocanHoy().map(tarjeta).filter(Boolean);
  const total = cola.length, vistas = new Set();
  let sabidas = 0, girada = false, desde = Date.now();
  m.caja.classList.add("repaso");

  function mostrar() {
    const t = cola[0];
    girada = false;
    m.avance(sabidas, total);
    m.poner(crear(`<div class="tarjeta">
      <h1>${formato(t.frente)}</h1>
      <div class="dorso"><p>${formato(t.dorso)}</p></div>
      <div class="juicio" hidden><button type="button" data-no>No me salía</button><button type="button" data-si>La sabía</button></div>
    </div>`));
    m.hueco.querySelector("[data-no]").onclick = () => responder(false);
    m.hueco.querySelector("[data-si]").onclick = () => responder(true);
    m.principal.hidden = false;
    m.boton("Ver respuesta");
  }

  function girar() {
    girada = true;
    m.hueco.querySelector(".tarjeta").classList.add("girada");
    m.hueco.querySelector(".juicio").hidden = false;
    m.principal.hidden = true;
    m.hueco.querySelector("[data-si]").focus({ preventScroll: true });
  }

  function responder(sabida) {
    const t = cola.shift();
    if (!vistas.has(t.id)) { P.responderTarjeta(t.id, sabida); vistas.add(t.id); } // cuenta la primera respuesta
    sabida ? sabidas++ : cola.push(t);
    P.sumarTiempo(Math.min(Date.now() - desde, 60000));
    desde = Date.now();
    P.guardar();
    cola.length ? mostrar() : fin();
  }

  function fin() {
    m.avance(1, 1);
    m.poner(crear(`<div class="vacio-grande"><h1>${total ? "Repaso hecho" : "Hoy no toca repasar"}</h1>
      <p class="texto centro">${total ? "Las que sabías tardarán más en volver. Las otras salen mañana." : "Las tarjetas aparecen al terminar lecciones y vuelven justo antes de que se te olviden."}</p></div>`));
    m.principal.hidden = false;
    m.boton("Listo");
    girada = "fin";
  }

  const pulsar = () => { girada === "fin" ? (location.hash = "#/hoy") : !girada && girar(); };
  m.principal.onclick = pulsar;
  teclado(m.caja, pulsar, (t) => girada === true && (t === "1" ? responder(false) : t === "2" && responder(true)));
  total ? mostrar() : fin();
  return m.caja;
}
