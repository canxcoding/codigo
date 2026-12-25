// La pantalla para que el móvil y el ordenador compartan el progreso. El trabajo lo hace sincro.js.

import { icono, rotulo, avisar, copiar } from "./piezas.js";
import { detalle, confirmar, enMovil } from "./pantallas.js";
import * as P from "./progreso.js";
import * as Sincro from "./sincro.js";

const FALLOS = {
  forma: "Eso no parece una clave de GitHub. Empieza por ghp_",
  clave: "GitHub no acepta esa clave. Crea otra y pégala entera",
  permiso: "A esa clave le falta el permiso «gist»",
  "de-mas": "Esa clave puede tocar más cosas de tu cuenta. Crea una solo con «gist»",
  red: "No hay conexión con GitHub",
  github: "GitHub no contesta bien. Prueba en un rato",
};

export function hace(ms) {
  const min = Math.round((Date.now() - ms) / 60000);
  if (min < 1) return "ahora mismo";
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  return h < 24 ? `hace ${h} h` : `hace ${Math.round(h / 24)} d`;
}

export function comoVa() {
  if (!Sincro.conectado()) return "Sin conectar";
  const { problema, ultima } = Sincro.estado();
  if (problema === "clave") return "La clave ha caducado: crea otra";
  if (problema) return `${FALLOS[problema]}. Aquí sigue guardado`;
  return ultima ? `Conectado, ${hace(ultima)}` : "Conectado";
}

const aqui = () => (enMovil() ? "movil" : "ordenador");

const conectado = () => `
  <section class="lista">
    <div class="fila"><span class="cuadro encendido">${icono("hecho")}</span><span><b>Este dispositivo</b><small data-estado aria-live="polite">${comoVa()}</small></span></div>
    <p class="nota">Lo que hagas aquí llega al otro cuando abras la app en él. Si no lo has conectado todavía, repite esto mismo allí, con su propia clave.</p>
    <button type="button" class="principal" data-ya>Juntar ahora</button>
    <button type="button" class="suave" data-soltar>${icono("cerrar")} Desconectar este dispositivo</button>
  </section>`;

const porConectar = () => `
  <section class="lista">${rotulo("Automático")}
    <ol class="pasos">
      <li><p>Crea una clave en GitHub. Baja hasta el final: solo tiene que estar marcado <b>gist</b>. En <b>Expiration</b> elige hasta cuándo vale y toca <b>Generate token</b>.</p>
        <a class="fila enlace" href="${Sincro.dondeCrearla(aqui())}" target="_blank" rel="noopener"><span class="cuadro">${icono("fuera")}</span><span><b>Crear la clave</b><small>Se abre GitHub con todo relleno</small></span></a></li>
      <li><p>Cópiala. Empieza por <code>ghp_</code> y solo te la enseña una vez.</p></li>
      <li><p>Pégala aquí.</p>
        <form data-clave><input type="password" name="clave" aria-label="Tu clave de GitHub" placeholder="ghp_…" autocomplete="off" required><button class="principal">Conectar</button></form></li>
    </ol>
    <p class="nota">La clave se queda en este dispositivo y solo sirve para notas. Es una contraseña: no la mandes por chat, haz otra en el otro dispositivo. Tu progreso va a una nota secreta: no sale en tu perfil, pero quien tenga su enlace puede leerla.</p>
  </section>`;

export function enlazar() {
  const el = detalle("#/yo", `
    <header class="titular"><div><h1>Móvil y ordenador, a la vez</h1><p>Tu progreso se guarda solo en cada uno. Aquí haces que sea el mismo.</p></div></header>
    <div class="columnas">
      <div data-hueco></div>
      <section class="lista">${rotulo("A mano, sin cuenta")}
        <p class="nota">Copia en uno y pega en el otro. Se juntan y no se borra nada, pero hay que repetirlo cada vez.</p>
        <button type="button" class="fila" data-sacar><span class="cuadro">${icono("copiar")}</span><span><b>Copiar lo de aquí</b></span></button>
        <form class="fila meter"><span class="cuadro">${icono("pasar")}</span><input name="texto" placeholder="Pegar lo del otro" aria-label="Pegar el progreso del otro dispositivo" autocomplete="off"><button class="suave">Juntar</button></form>
      </section>
    </div>`);
  const hueco = el.querySelector("[data-hueco]");

  function pintar() {
    hueco.innerHTML = Sincro.conectado() ? conectado() : porConectar();
    const ya = hueco.querySelector("[data-ya]"), soltar = hueco.querySelector("[data-soltar]"), form = hueco.querySelector("[data-clave]");
    if (ya) ya.onclick = async () => { ya.disabled = true; const bien = await Sincro.sincronizar(); pintar(); if (bien) avisar("Juntado"); };
    if (soltar) soltar.onclick = () => confirmar(soltar, "¿Seguro? Toca otra vez", () => { Sincro.desconectar(); pintar(); });
    if (form) form.onsubmit = async (e) => {
      e.preventDefault();
      const boton = form.querySelector("button");
      boton.disabled = true; boton.textContent = "Conectando…";
      try { await Sincro.conectar(form.clave.value); avisar("Conectado"); pintar(); }
      catch (error) { avisar(FALLOS[error.tipo] ?? FALLOS.github); boton.disabled = false; boton.textContent = "Conectar"; }
    };
  }
  pintar();

  el.querySelector("[data-sacar]").onclick = () => {
    const texto = P.exportar();
    if (navigator.share && enMovil()) navigator.share({ text: texto }).catch(() => {});
    else copiar(texto, "Copiado. Pégalo en el otro dispositivo");
  };
  el.querySelector(".meter").onsubmit = (e) => {
    e.preventDefault();
    try { P.importar(e.target.texto.value); e.target.reset(); avisar("Progreso juntado"); }
    catch { avisar("Eso no parece un progreso copiado de aquí"); }
  };
  return el;
}
