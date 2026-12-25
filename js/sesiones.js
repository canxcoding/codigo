// Tus sesiones: eliges los huecos de tu semana, la app reparte las lecciones que tocan y las lleva a tu calendario.

import { limpiar, icono, rotulo, plural, avisar } from "./piezas.js";
import { detalle } from "./pantallas.js";
import * as P from "./progreso.js";
import * as C from "./curso.js";

const DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const CORTOS = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"];
const DONDE = { movil: "En el móvil", pc: "En el ordenador" };
const SEMANAS = 2;
const PROPUESTA = [{ dia: 1, hora: "20:00", donde: "movil" }, { dia: 2, hora: "19:30", donde: "pc" }, { dia: 6, hora: "17:45", donde: "pc" }];
const TOPE = 60; // minutos seguidos, como mucho

// Los enlaces del calendario llevan siempre a la web publicada, aunque estés probando en localhost.
const WEB = location.protocol === "https:" ? location.origin + location.pathname : "https://canxcoding.github.io/codigo/";

const plan = () => P.datos.plan ?? { huecos: PROPUESTA, puestas: [] };
const cambiar = (nuevo) => { P.datos.plan = { ...plan(), ...nuevo }; P.guardar(); };

// ---------- Repartir ----------

// En el móvil, la primera que se pueda hacer en él. En el ordenador, las que hagan falta hasta llegar a una de teclado.
function sacar(cola, donde) {
  if (donde === "movil") {
    const i = cola.findIndex((s) => s.donde === "movil" && s.modulo === cola[0].modulo);
    return i < 0 ? [] : cola.splice(i, 1);
  }
  const tocan = cola.splice(0, 1);
  while (cola.length && tocan.at(-1).donde === "movil" && [...tocan, cola[0]].reduce((n, s) => n + s.min, 0) <= TOPE) tocan.push(cola.shift());
  return tocan;
}

// Las próximas sesiones: en cada hueco de tu semana, lo que toca. Si no queda nada para ese hueco, repaso.
export function proximas(huecos, desde = new Date()) {
  const fechas = [];
  for (let d = 0; d < SEMANAS * 7; d++) {
    const f = new Date(desde);
    f.setDate(f.getDate() + d);
    for (const h of huecos.filter((x) => x.dia === ((f.getDay() + 6) % 7) + 1)) {
      const cuando = new Date(f);
      cuando.setHours(...h.hora.split(":").map(Number), 0, 0);
      if (cuando > desde) fechas.push({ ...h, cuando });
    }
  }
  fechas.sort((a, b) => a.cuando - b.cuando);

  const cola = C.sinHacer();
  return fechas.map((h) => {
    const tocan = sacar(cola, h.donde);
    const min = Math.ceil((tocan.reduce((n, s) => n + s.min, 0) + 4) / 5) * 5; // un poco de aire, redondeado a cinco
    return { ...h, tocan, min: tocan.length ? min : 15, clave: `${P.dia(h.cuando)}T${h.hora}` };
  });
}

// ---------- Al calendario ----------

const nombre = (x) => x.tocan.map((s) => s.titulo).join(" y ") || "Repaso y vídeo";
const titulo = (x) => `canx.código: ${nombre(x)}`;
const direccion = (x) => `${WEB}#/${x.tocan.length ? `leccion/${x.tocan[0].id}` : "repaso"}`;
const sello = (f) => f.toISOString().replace(/[-:]|\.\d{3}/g, ""); // 20270111T190000Z
const fin = (x) => new Date(x.cuando.getTime() + x.min * 60000);

// Google Calendar se abre con el evento ya escrito. Solo falta darle a Guardar.
const enGoogle = (x) => `https://calendar.google.com/calendar/render?${new URLSearchParams({
  action: "TEMPLATE", text: titulo(x), dates: `${sello(x.cuando)}/${sello(fin(x))}`, details: `${DONDE[x.donde]}.\n${direccion(x)}`,
})}`;

// Un archivo .ics: el formato que entienden todos los calendarios. Lleva todas las sesiones de una vez.
export function archivo(lista) {
  const texto = (t) => t.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");
  const doblar = (linea) => linea.match(/.{1,60}/gu).join("\r\n "); // las líneas largas se parten así
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//canx.codigo//ES", ...lista.flatMap((x) => [
    "BEGIN:VEVENT", `UID:${sello(x.cuando)}@canx.codigo`, `DTSTAMP:${sello(new Date())}`,
    `DTSTART:${sello(x.cuando)}`, `DTEND:${sello(fin(x))}`,
    `SUMMARY:${texto(titulo(x))}`, `DESCRIPTION:${texto(`${DONDE[x.donde]}.\n${direccion(x)}`)}`, `URL:${direccion(x)}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${texto(titulo(x))}`, "TRIGGER:-PT10M", "END:VALARM", "END:VEVENT",
  ]), "END:VCALENDAR"].map(doblar).join("\r\n") + "\r\n";
}

function bajar(lista) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([archivo(lista)], { type: "text/calendar" }));
  a.download = "canx-codigo.ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

// ---------- La pantalla ----------

const filaSesion = (x, puesta) => `
  <a class="fila" href="${limpiar(enGoogle(x))}" target="_blank" rel="noopener" data-puesta="${x.clave}">
    <span class="cuadro">${icono(x.donde)}</span>
    <span><b>${limpiar(nombre(x))}</b><small>${CORTOS[x.dia - 1]} ${x.cuando.getDate()}, ${x.hora}, ${x.min} min</small></span>
    ${icono(puesta ? "hecho" : "mas")}</a>`;

const filaHueco = (h, i) => `
  <div class="hueco" data-hueco="${i}">
    <select name="dia" aria-label="Día">${DIAS.map((d, n) => `<option value="${n + 1}" ${h.dia === n + 1 ? "selected" : ""}>${d}</option>`).join("")}</select>
    <input type="time" name="hora" value="${limpiar(h.hora)}" aria-label="Hora" required>
    <button type="button" class="redondo" data-donde aria-label="${DONDE[h.donde]}. Toca para cambiarlo">${icono(h.donde)}</button>
    <button type="button" class="redondo" data-quitar aria-label="Quitar este hueco">${icono("cerrar")}</button>
  </div>`;

export function sesiones() {
  const el = detalle("#/hoy", `
    <header class="titular"><div><h1>Tus sesiones</h1></div></header>
    <div class="columnas">
      <section class="lista" data-lista></section>
      <section class="lista">${rotulo("Tu semana")}
        <p class="nota">Los huecos que tienes. Toca el dibujo para cambiar entre móvil y ordenador.</p>
        <div data-huecos></div>
        <button type="button" class="suave" data-mas>${icono("mas")} Otro hueco</button>
      </section>
    </div>`);
  const lista = el.querySelector("[data-lista]"), cajaHuecos = el.querySelector("[data-huecos]");

  function pintarLista() {
    const { huecos, puestas } = plan(), tocan = proximas(huecos), faltan = tocan.filter((x) => !puestas.includes(x.clave));
    lista.innerHTML = rotulo("Lo que viene", tocan.length ? plural(tocan.length, "sesión", "sesiones") : "") + (tocan.length ? `
      <p class="nota">Toca una y se abre Google Calendar con todo escrito. Solo tienes que guardarla.</p>
      ${tocan.map((x) => filaSesion(x, puestas.includes(x.clave))).join("")}
      <button type="button" class="suave" data-todas>${icono("bajar")} Todas en un archivo</button>
      <p class="nota">En el iPhone se abre con Calendario. En el ordenador, en Google Calendar: Configuración, Importar.</p>`
      : '<p class="nota">Añade algún hueco a tu semana y aquí salen las lecciones que tocan.</p>');
    const todas = lista.querySelector("[data-todas]");
    if (todas) todas.onclick = () => { bajar(faltan.length ? faltan : tocan); avisar("Archivo descargado"); };
  }
  function pintarHuecos() { cajaHuecos.innerHTML = plan().huecos.map(filaHueco).join(""); }

  lista.addEventListener("click", (e) => {
    const clave = e.target.closest("[data-puesta]")?.dataset.puesta;
    if (!clave) return;
    const hoy = P.dia();
    cambiar({ puestas: [...new Set([...plan().puestas.filter((c) => c >= hoy), clave])] });
    setTimeout(pintarLista, 400); // que dé tiempo a abrir el enlace
  });

  const cambiarHueco = (i, datos) => { cambiar({ huecos: plan().huecos.map((h, n) => (n === i ? { ...h, ...datos } : h)) }); pintarLista(); };
  cajaHuecos.addEventListener("change", (e) => {
    const i = Number(e.target.closest("[data-hueco]").dataset.hueco);
    if (e.target.name === "dia") cambiarHueco(i, { dia: Number(e.target.value) });
    if (e.target.name === "hora" && e.target.value) cambiarHueco(i, { hora: e.target.value });
  });
  cajaHuecos.addEventListener("click", (e) => {
    const i = Number(e.target.closest("[data-hueco]")?.dataset.hueco);
    if (e.target.closest("[data-donde]")) { cambiarHueco(i, { donde: plan().huecos[i].donde === "movil" ? "pc" : "movil" }); pintarHuecos(); }
    if (e.target.closest("[data-quitar]")) { cambiar({ huecos: plan().huecos.filter((_, n) => n !== i) }); pintarHuecos(); pintarLista(); }
  });
  el.querySelector("[data-mas]").onclick = () => { cambiar({ huecos: [...plan().huecos, { dia: 7, hora: "11:00", donde: "movil" }] }); pintarHuecos(); pintarLista(); };

  pintarHuecos();
  pintarLista();
  return el;
}
