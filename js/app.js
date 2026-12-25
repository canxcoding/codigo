// El principio de todo: carga el curso y enseña la pantalla que diga la dirección.
// #/hoy  #/ruta  #/proyectos  #/modulo/m1  #/proyecto/cortes  #/leccion/m1s1  #/repaso  #/yo  #/idea  #/test  #/sesiones  #/enlazar

import { cargar, sesion } from "./curso.js";
import * as Pantallas from "./pantallas.js";
import { leccion, repaso } from "./leccion.js";
import { sesiones } from "./sesiones.js";
import { enlazar } from "./enlazar.js";
import { test } from "./test.js";
import * as Sincro from "./sincro.js";
import { instalar } from "./instalar.js";
import { avisar } from "./piezas.js";

// Cuánto de "adentro" está cada pantalla: decide hacia dónde se mueve al cambiar.
const HONDURA = { hoy: 0, ruta: 0, proyectos: 0, yo: 1, modulo: 1, proyecto: 1, test: 1, sesiones: 1, idea: 2, enlazar: 2, leccion: 3, repaso: 3 };
const PESTANA = { modulo: "ruta", proyecto: "proyectos", idea: "proyectos", test: "proyectos", sesiones: "hoy", yo: "", enlazar: "" };
const NOMBRE = { hoy: "Hoy", ruta: "Ruta", proyectos: "Proyectos", yo: "Tu progreso", modulo: "Módulo", proyecto: "Proyecto", idea: "Una idea", test: "Qué proyecto", sesiones: "Tus sesiones", enlazar: "Móvil y ordenador", leccion: "Lección", repaso: "Repaso" };

const escena = document.querySelector("#escena");
const alturas = {}; // hasta dónde habías bajado en cada pantalla
let antes = null;

function pintar(nombre, partes) {
  if (nombre === "leccion") {
    const s = sesion(partes[0]);
    if (s) return leccion(s, partes[1] === "pendiente");
    nombre = "hoy";
  }
  if (nombre === "repaso") return repaso();
  return { ...Pantallas, sesiones, enlazar, test }[nombre](partes[0]);
}

function ir() {
  let [nombre, ...partes] = location.hash.replace(/^#\/?/, "").split("/");
  if (!(nombre in HONDURA)) nombre = "hoy";
  const clave = [nombre, ...partes].join("/");
  if (antes) alturas[antes.clave] = scrollY;

  const cambiar = () => {
    escena.replaceChildren(pintar(nombre, partes));
    document.body.dataset.pantalla = nombre;
    document.body.classList.toggle("primera", !antes); // al abrir la app, la firma se escribe sola
    document.title = `${NOMBRE[nombre]} · canx.código`;
    for (const a of document.querySelectorAll("[data-ir]")) {
      a.toggleAttribute("aria-current", a.dataset.ir === (PESTANA[nombre] ?? nombre));
    }
    const vuelve = antes && HONDURA[nombre] < HONDURA[antes.nombre];
    scrollTo(0, vuelve ? alturas[clave] ?? 0 : 0);
  };

  const hondura = antes ? HONDURA[nombre] - HONDURA[antes.nombre] : 0;
  const plena = HONDURA[nombre] === 3 || (antes && HONDURA[antes.nombre] === 3);
  document.documentElement.dataset.paso = hondura > 0 ? (plena ? "sube" : "entra") : hondura < 0 ? (plena ? "baja" : "sale") : "cambia";
  if (antes && antes.clave !== clave && document.startViewTransition) {
    const t = document.startViewTransition(cambiar);
    t.updateCallbackDone.catch(console.error);      // un fallo de verdad al pintar la pantalla
    for (const p of [t.ready, t.finished]) p.catch(() => {}); // tocaste otra cosa a mitad: solo se salta la animación
  } else cambiar();
  antes = { nombre, clave };
}

addEventListener("instalable", () => { if (["hoy", "yo"].includes(antes?.nombre)) ir(); });
document.addEventListener("click", (e) => { if (e.target.closest("[data-instalar]")) instalar(); });
// Ha llegado algo del otro dispositivo: se repinta, salvo que estés en mitad de algo.
addEventListener("juntado", () => { if (["hoy", "ruta", "proyectos", "modulo", "yo"].includes(antes?.nombre)) ir(); });
addEventListener("offline", () => avisar("Sin conexión. Las lecciones del móvil siguen funcionando"));

try {
  await cargar();
  addEventListener("hashchange", ir); // antes de tener el curso no hay nada que pintar
  ir();
  Sincro.empezar();
} catch (e) {
  console.error(e);
  escena.innerHTML = `<main class="pantalla"><h1>No se ha podido abrir el curso</h1><p class="texto">Comprueba la conexión y vuelve a cargar. Si has tocado un archivo de «contenido», mira que no falte una coma.</p><button class="principal" onclick="location.reload()">Volver a cargar</button></main>`;
}
