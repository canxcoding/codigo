// Los tipos de paso de una lección. Cada función recibe el paso (del JSON) y "l", la lección:
//   l.boton(texto, activo)   cambia el botón de abajo
//   l.seguir()               pasa al siguiente
//   l.corregir({ ok, titulo, texto, extra })   enseña el resultado y luego sigue
//   l.clave                  nombre único del paso, para guardar lo que escribas
// y devuelve { cuerpo: el elemento que se ve, pulsar: qué hace el botón de abajo }.

import { crear, limpiar, formato, icono, duracion, copiar, mandarAClaude } from "./piezas.js";
import { bloque, colorear, editor } from "./editor.js";
import { datos, guardar } from "./progreso.js";
import * as Motor from "./motor.js";
import { vista } from "./vista.js";

const salida = (texto, rotulo = "Sale") =>
  `<div class="salida"><span>${rotulo}</span><pre>${limpiar(texto) || "<i>nada</i>"}</pre></div>`;

// Un enlace a un vídeo o a una página, con su duración si la tiene.
const enlace = (e) => (e ? `<a class="fila enlace" href="${limpiar(e.url)}" ${e.url[0] === "#" ? "" : 'target="_blank" rel="noopener"'}><span class="cuadro">${icono(e.min ? "video" : e.url[0] === "#" ? "sigue" : "fuera")}</span>
  <span><b>${limpiar(e.titulo)}</b>${e.nota ? `<small>${limpiar(e.nota)}</small>` : ""}</span>${e.min ? `<span class="cifra">${duracion(e.min)}</span>` : ""}</a>` : "");

const barajar = (lista) => {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
};

// ---------- Una idea. Si tiene código, lo que sale está tapado hasta que lo ejecutas ----------

function idea(paso, l) {
  const conSalida = paso.salida !== undefined;
  const cuerpo = crear(`<div>
    <h1>${formato(paso.titulo)}</h1>
    <p class="texto">${formato(paso.texto)}</p>
    ${paso.codigo?.length ? bloque(paso.codigo, { lenguaje: paso.lenguaje }) : ""}
    ${conSalida ? `<div class="tapada">${salida(paso.salida)}</div>` : ""}
    ${enlace(paso.enlace)}
  </div>`);
  let vista = !conSalida;
  l.boton(vista ? "Seguir" : "Ejecutar");
  return {
    cuerpo,
    pulsar() {
      if (vista) return l.seguir();
      vista = true;
      cuerpo.querySelector(".tapada").classList.add("destapada");
      l.boton("Seguir");
    },
  };
}

// ---------- Traza: ver el programa por dentro, línea a línea ----------

function traza(paso, l) {
  const cuerpo = crear(`<div>
    <h1>${formato(paso.titulo)}</h1>
    <p class="texto">${formato(paso.texto)}</p>
    ${bloque(paso.codigo, { numeros: true })}
    <div class="memoria" aria-live="polite"></div>
    <div class="traza-mando"><button type="button" class="suave" data-atras>${icono("atras")} Atrás</button><span></span></div>
  </div>`);
  const lineas = cuerpo.querySelectorAll(".linea");
  const memoria = cuerpo.querySelector(".memoria");
  const atras = cuerpo.querySelector("[data-atras]");
  let n = 0;

  function pintar() {
    const ahora = paso.pasos[n], antes = paso.pasos[n - 1]?.vars ?? {};
    lineas.forEach((el, i) => el.classList.toggle("marcada", i === ahora.linea));
    const nombres = Object.keys(ahora.vars);
    memoria.innerHTML = `
      <div class="cajas">${nombres.map((v) => `
        <div class="caja${antes[v] !== ahora.vars[v] ? " nueva" : ""}"><span>${limpiar(v)}</span><b>${limpiar(ahora.vars[v])}</b></div>`).join("")
        || '<p class="vacio">Aún no hay ninguna variable.</p>'}</div>
      ${ahora.salida ? salida(ahora.salida.trimEnd()) : ""}`;
    atras.disabled = n === 0;
    cuerpo.querySelector(".traza-mando span").textContent = `${n} de ${paso.pasos.length - 1}`;
    l.boton(ahora.linea === null ? "Seguir" : `Ejecutar la línea ${ahora.linea + 1}`);
  }
  atras.onclick = () => { n--; pintar(); };
  pintar();
  return { cuerpo, pulsar: () => (n === paso.pasos.length - 1 ? l.seguir() : (n++, pintar())) };
}

// ---------- Predice: ¿qué sale? ----------

function predice(paso, l) {
  const esCodigo = paso.valida !== "no";
  const enPalabras = /^(Un error|Nada|Se para|No sale nada)/;
  const cuerpo = crear(`<div>
    <h1 class="pregunta">${formato(paso.pregunta)}</h1>
    ${paso.codigo.length ? bloque(paso.codigo, { lenguaje: paso.lenguaje }) : ""}
    <div class="opciones" role="radiogroup" aria-label="Respuestas">${paso.opciones.map((o, i) => `
      <button type="button" role="radio" aria-checked="false" data-i="${i}" class="${esCodigo && !enPalabras.test(o) ? "mono" : ""}">${formato(o)}</button>`).join("")}
    </div>
  </div>`);
  const botones = [...cuerpo.querySelectorAll("[data-i]")];
  let elegida = null, cerrado = false;
  l.boton("Comprobar", false);

  const elegir = (i) => {
    if (cerrado || !botones[i]) return;
    elegida = i;
    botones.forEach((b, j) => b.setAttribute("aria-checked", String(j === i)));
    l.boton("Comprobar");
  };
  botones.forEach((b, i) => { b.onclick = () => elegir(i); });

  return {
    cuerpo,
    tecla: (t) => /^[1-4]$/.test(t) && elegir(Number(t) - 1),
    pulsar() {
      cerrado = true;
      const ok = elegida === paso.correcta;
      botones[elegida].classList.add(ok ? "bien" : "mal");
      botones[paso.correcta].classList.add("bien");
      botones.forEach((b) => { b.disabled = true; });
      l.corregir({ ok, titulo: ok ? "Eso es" : "No es esa", texto: paso.porque });
    },
  };
}

// ---------- Ordena: montar el programa con las líneas sueltas ----------

function ordena(paso, l) {
  const todas = [...paso.lineas, ...(paso.sobran ?? [])];
  let sueltas = barajar(todas.map((texto, id) => ({ texto, id })));
  let puestas = [], cerrado = false, movida = null;
  const cuerpo = crear(`<div>
    <h1 class="pregunta">${formato(paso.pregunta)}</h1>
    ${salida(paso.salida, "Tiene que salir")}
    <div class="montaje" aria-label="Tu programa"></div>
    <div class="sueltas" aria-label="Líneas sueltas"></div>
  </div>`);
  const montaje = cuerpo.querySelector(".montaje"), monton = cuerpo.querySelector(".sueltas");
  const ficha = (f) => `<button type="button" class="ficha${f.id === movida ? " movida" : ""}" data-id="${f.id}"><code>${colorear(f.texto, paso.lenguaje)}</code></button>`;

  function pintar() {
    montaje.innerHTML = puestas.map(ficha).join("") || '<p class="vacio">Toca las líneas en el orden en que van.</p>';
    monton.innerHTML = sueltas.map(ficha).join("");
    l.boton("Comprobar", puestas.length === paso.lineas.length);
  }
  cuerpo.addEventListener("click", (e) => {
    const id = e.target.closest(".ficha")?.dataset.id;
    if (id === undefined || cerrado) return;
    movida = Number(id);
    const estaba = puestas.find((f) => f.id === movida);
    if (estaba) { puestas = puestas.filter((f) => f !== estaba); sueltas.push(estaba); }
    else { const f = sueltas.find((x) => x.id === movida); sueltas = sueltas.filter((x) => x !== f); puestas.push(f); }
    pintar();
  });
  pintar();

  return {
    cuerpo,
    pulsar() {
      cerrado = true;
      const mia = JSON.stringify(puestas.map((f) => f.texto));
      const ok = [paso.lineas, ...(paso.alternativas ?? [])].some((orden) => JSON.stringify(orden) === mia);
      montaje.classList.add(ok ? "bien" : "mal");
      l.corregir({ ok, titulo: ok ? "Funciona" : "Así no sale", texto: paso.porque, extra: ok ? "" : bloque(paso.lineas, { lenguaje: paso.lenguaje }) });
    },
  };
}

// ---------- Caza: tocar la línea que está mal en el código de una IA ----------

function caza(paso, l) {
  const cuerpo = crear(`<div>
    <h1 class="pregunta">${formato(paso.enunciado)}</h1>
    <figure class="dice"><figcaption>${icono("claude")} Una IA</figcaption><blockquote>${formato(paso.dice)}</blockquote></figure>
    <div class="codigo tocable" role="radiogroup" aria-label="Toca la línea que falla">${paso.codigo.map((linea, i) => `
      <button type="button" class="linea" role="radio" aria-checked="false" data-i="${i}"><code>${colorear(linea, paso.lenguaje) || " "}</code></button>`).join("")}</div>
    <div class="dos-salidas">${salida(paso.sale, "Sale")}${salida(paso.salida, "Tendría que salir")}</div>
    <p class="nota" aria-live="polite">Toca la línea que falla.</p>
  </div>`);
  const lineas = [...cuerpo.querySelectorAll("[data-i]")];
  const nota = cuerpo.querySelector(".nota");
  let elegida = null, fallos = 0, cerrado = false;
  l.boton("Es esta", false);
  lineas.forEach((b, i) => {
    b.onclick = () => {
      if (cerrado) return;
      elegida = i;
      lineas.forEach((x, j) => x.setAttribute("aria-checked", String(i === j)));
      l.boton("Es esta");
    };
  });

  return {
    cuerpo,
    pulsar() {
      const ok = elegida === paso.linea;
      if (!ok && ++fallos < 2) {
        lineas[elegida].disabled = true;
        nota.textContent = "No es la que hay que cambiar. Mira otra.";
        return l.boton("Es esta", false);
      }
      cerrado = true;
      lineas.forEach((b) => { b.disabled = true; });
      lineas[paso.linea].classList.add("rota");
      lineas[paso.linea].insertAdjacentHTML("afterend", `<div class="linea arreglada"><code>${colorear(paso.arreglo, paso.lenguaje)}</code></div>`);
      nota.textContent = "";
      l.corregir({ ok, primera: ok && fallos === 0, titulo: ok ? "Cazado" : "Era la línea " + (paso.linea + 1), texto: paso.porque });
    },
  };
}

// ---------- El taller: un editor, unas pruebas y las ayudas. Lo usan "escribe" y "web" ----------

// Qué significa cada error, en cristiano. Debajo sale siempre el mensaje original.
const ERRORES = {
  SyntaxError: "Python no entiende cómo está escrito. Mira si falta un paréntesis, unas comillas o los dos puntos.",
  IndentationError: "El espacio de la izquierda no cuadra. Lo que va dentro de un `if` o un `for` lleva cuatro espacios.",
  NameError: "Usas un nombre que no existe todavía. ¿Está escrito igual que cuando lo creaste?",
  TypeError: "Mezclas cosas de distinto tipo, por ejemplo un texto con un número.",
  ValueError: "El tipo es correcto pero el valor no vale. Pasa al convertir en número un texto que no lo es.",
  ZeroDivisionError: "Estás dividiendo entre cero.",
  IndexError: "Pides una posición que la lista no tiene.",
  KeyError: "Pides una clave que el diccionario no tiene. ¿Está escrita igual?",
  AttributeError: "Le pides a esa cosa algo que no sabe hacer o que no tiene.",
  FileNotFoundError: "Ese archivo o esa carpeta no están donde los buscas.",
  EOFError: "El programa pregunta más veces de las que hay respuestas.",
  AssertionError: "Una comprobación tuya (`assert`) no se ha cumplido.",
};
const ERRORES_WEB = {
  SyntaxError: "El navegador no entiende cómo está escrito. Mira si falta una llave, un paréntesis o unas comillas.",
  ReferenceError: "Usas un nombre que no existe todavía. ¿Está escrito igual que cuando lo creaste?",
  TypeError: "Le pides algo a una cosa que no existe o que no sabe hacerlo. Suele ser un `querySelector` que no ha encontrado nada.",
};

const NOMBRES = { python: "Python", html: "HTML", css: "CSS", js: "JavaScript" };

function mensajeParaClaude(paso, codigo, ultimo, lenguaje) {
  const fijo = Object.entries(paso.fijo ?? {}).map(([k, v]) => `\nEl ${NOMBRES[k]} de la página, que no se toca:\n\`\`\`${k}\n${v.join("\n")}\n\`\`\`\n`).join("");
  return `Estoy aprendiendo ${NOMBRES[lenguaje]} desde cero. No me des la solución ni escribas el código por mí: hazme UNA pregunta cada vez que me ayude a verlo, y espera a que responda. Si sigo sin verlo después de tres, dame una pista pequeña.

El ejercicio: ${paso.enunciado}
${fijo}
Mi código:
\`\`\`${lenguaje}
${codigo}
\`\`\`
${ultimo ? `\nLo que pasa: ${ultimo}\n` : ""}`;
}

// probar(codigo, decirError) devuelve { pruebas: [{ ok, sale, error? }], fallo?: "lo que ha pasado" }, o null si no se ha podido.
function taller(paso, l, { lenguaje, ventana, alEscribir, probar }) {
  const inicial = paso.codigo.join("\n");
  const cuerpo = crear(`<div class="paso-escribe">
    <div class="lado">
      <h1 class="pregunta">${formato(paso.enunciado)}</h1>
      <div class="hueco-vista"></div>
      <ul class="pruebas" aria-live="polite">${paso.pruebas.map((p) => `<li><i>${icono("hecho")}</i><div><span>${formato(p.texto)}</span></div></li>`).join("")}</ul>
      <div class="pistas"></div>
    </div>
    <div class="lado">
      ${Object.entries(paso.fijo ?? {}).map(([k, v]) => `<details class="fijo"><summary>El ${NOMBRES[k]} de esta página</summary>${bloque(v, { lenguaje: k })}</details>`).join("")}
      <div class="hueco-editor"></div>
      <div class="error" role="alert" hidden></div>
      <div class="ayudas">
        <button type="button" class="suave" data-pista>${icono("pista")} Pista</button>
        <button type="button" class="suave" data-claude>${icono("claude")} Claude</button>
        <button type="button" class="suave" data-cero>${icono("repetir")} Empezar de nuevo</button>
      </div>
    </div>
  </div>`);
  const ed = editor(datos.codigo[l.clave] ?? inicial, (codigo) => { datos.codigo[l.clave] = codigo; guardar(); alEscribir?.(codigo); }, lenguaje);
  cuerpo.querySelector(".hueco-editor").replaceWith(ed.caja);
  ventana ? cuerpo.querySelector(".hueco-vista").replaceWith(ventana) : cuerpo.querySelector(".hueco-vista").remove();
  const filas = [...cuerpo.querySelectorAll(".pruebas li")];
  const cajaError = cuerpo.querySelector(".error"), pistero = cuerpo.querySelector(".pistas");
  const botonPista = cuerpo.querySelector("[data-pista]");
  let pistas = 0, intentos = 0, ultimo = "", ayuda = false, acabado = false;

  l.boton("Comprobar");

  const decirError = (titulo, detalle = "", linea = null) => {
    cajaError.hidden = false;
    cajaError.innerHTML = `<p>${formato(titulo)}</p>${detalle ? `<code>${limpiar(detalle)}</code>` : ""}`;
    ed.error(linea);
  };

  botonPista.onclick = () => {
    if (pistas < paso.pistas.length) {
      pistero.append(crear(`<p class="pista">${formato(paso.pistas[pistas++])}</p>`));
      if (pistas === paso.pistas.length) botonPista.innerHTML = `${icono("pista")} Ver una solución`;
    } else if (intentos < 2) {
      pistero.append(crear('<p class="pista">Comprueba tu código al menos dos veces y se abre la solución.</p>'));
      botonPista.disabled = true;
    } else {
      ayuda = true;
      pistero.append(crear(`<div class="pista"><p>Esta es una. Léela, ciérrala de cabeza y escríbela tú.</p>${bloque(paso.solucion, { lenguaje })}</div>`));
      botonPista.disabled = true;
    }
  };
  cuerpo.querySelector("[data-claude]").onclick = () => mandarAClaude(mensajeParaClaude(paso, ed.valor(), ultimo, lenguaje));
  cuerpo.querySelector("[data-cero]").onclick = () => { ed.poner(inicial); cajaError.hidden = true; };

  return {
    cuerpo,
    async pulsar() {
      if (acabado) return l.seguir();
      cajaError.hidden = true;
      l.boton("Comprobando…", false);
      const r = await probar(ed.valor(), decirError);
      if (!r) return l.boton("Comprobar"); // no se ha podido probar: no cuenta como intento
      intentos++;
      botonPista.disabled = false;
      ultimo = r.fallo ?? "";
      filas.forEach((fila, i) => {
        const p = r.pruebas[i];
        fila.className = p ? (p.ok ? "bien" : "mal") : "";
        fila.querySelector("small")?.remove();
        if (!p || p.ok) return;
        const sale = p.error ? p.error.tipo : p.sale === "" ? "nada" : p.sale;
        fila.querySelector("div").append(crear(`<small>Sale <code>${limpiar(sale)}</code></small>`));
        ultimo = `en la prueba «${paso.pruebas[i].texto}» sale ${sale}${r.fallo ? `. ${r.fallo}` : ""}`;
      });
      if (r.pruebas.length && r.pruebas.every((p) => p.ok)) {
        acabado = true;
        cajaError.hidden = true;
        l.corregir({ ok: true, primera: intentos === 1 && !ayuda, titulo: "Pasa todas las pruebas", texto: ayuda ? "Con la solución delante. Vuelve otro día y hazlo sin mirarla." : "" });
      } else l.boton("Comprobar");
    },
  };
}

// ---------- Escribe: tu código en Python, corregido con pruebas ----------

function escribe(paso, l) {
  Motor.preparar().catch(() => {}); // que Python se vaya cargando mientras lees
  const contar = (e, decirError) => {
    const original = `${e.tipo}: ${e.texto}${e.linea ? ` (línea ${e.linea})` : ""}`;
    decirError(`${e.linea ? `**Línea ${e.linea}.** ` : ""}${ERRORES[e.tipo] ?? "Algo se ha roto al ejecutarlo."}`, original, e.linea);
    return original;
  };
  return taller(paso, l, {
    lenguaje: "python",
    async probar(codigo, decirError) {
      const pruebas = paso.pruebas.map((p) => ({ ...p, entradas: p.entradas ?? paso.entradas ?? [] }));
      const lento = setTimeout(() => l.boton("Cargando Python…", false), 1200);
      try {
        const r = await Motor.corregir(codigo, pruebas);
        const roto = r.error ?? r.pruebas.find((p) => p.error)?.error;
        return { pruebas: r.error ? [] : r.pruebas, fallo: roto && contar(roto, decirError) };
      } catch (e) {
        if (e.message === "bucle") {
          decirError("No termina: después de cinco segundos lo he parado. Busca un bucle que no sepa cuándo acabar.");
          return { pruebas: [], fallo: "No termina nunca" };
        }
        decirError("Python no se ha podido cargar. La primera vez hace falta conexión; después ya funciona sin ella.");
        return null;
      } finally { clearTimeout(lento); }
    },
  });
}

// ---------- Web: tu HTML, CSS o JavaScript, viéndolo al lado ----------

function web(paso, l) {
  const { lenguaje } = paso;
  const v = vista(lenguaje, Object.fromEntries(Object.entries(paso.fijo ?? {}).map(([k, lineas]) => [k, lineas.join("\n")])));
  let reloj;
  v.dibujar(datos.codigo[l.clave] ?? paso.codigo.join("\n"));
  return taller(paso, l, {
    lenguaje, ventana: v.marco,
    alEscribir(codigo) { if (lenguaje !== "js") { clearTimeout(reloj); reloj = setTimeout(() => v.dibujar(codigo), 350); } },
    async probar(codigo, decirError) {
      clearTimeout(reloj);
      try {
        const r = await v.probar(codigo, paso.pruebas);
        if (r.error) decirError(ERRORES_WEB[r.error.split(":")[0]] ?? "Algo se ha roto al ejecutarlo.", r.error);
        return { pruebas: r.pruebas, fallo: r.error ?? undefined };
      } catch {
        decirError("La página no contesta. Busca una etiqueta o una llave sin cerrar, o un bucle que no sepa cuándo acabar.");
        return { pruebas: [], fallo: "la página no contesta" };
      }
    },
  });
}

// ---------- Explica: con tus palabras, y luego comparas ----------

function explica(paso, l) {
  const cuerpo = crear(`<div>
    <h1 class="pregunta">${formato(paso.pregunta)}</h1>
    <textarea class="respuesta" rows="6" placeholder="Con tus palabras" aria-label="Tu explicación">${limpiar(datos.respuestas[l.clave] ?? "")}</textarea>
    <div class="modelo" hidden><h2>Una forma de decirlo</h2><p class="texto">${formato(paso.modelo)}</p>
      <button type="button" class="suave" data-claude>${icono("claude")} Que me corrija Claude</button></div>
    <button type="button" class="suave" data-saltar>Ahora no</button>
  </div>`);
  const area = cuerpo.querySelector("textarea");
  let visto = false;
  const mirar = () => l.boton(visto ? "Seguir" : "Comparar", visto || area.value.trim().length >= 12);
  area.oninput = () => { datos.respuestas[l.clave] = area.value; guardar(); mirar(); };
  cuerpo.querySelector("[data-saltar]").onclick = () => l.seguir();
  cuerpo.querySelector("[data-claude]").onclick = () => mandarAClaude(
    `Estoy aprendiendo a programar. Te paso una pregunta y mi respuesta. Dime si hay algo falso o que me falte, en dos frases, y termina con una pregunta que compruebe si lo he entendido de verdad.\n\nPregunta: ${paso.pregunta}\n\nMi respuesta: ${area.value.trim()}`);
  mirar();
  return {
    cuerpo,
    pulsar() {
      if (visto) return l.seguir();
      visto = true;
      cuerpo.querySelector(".modelo").hidden = false;
      cuerpo.querySelector("[data-saltar]").remove();
      mirar();
    },
  };
}

// ---------- Tarea: algo que se hace fuera de la app, en el ordenador ----------

function tarea(paso, l) {
  const cuerpo = crear(`<div>
    <h1>${formato(paso.titulo)}</h1>
    <p class="texto">${formato(paso.texto)}</p>
    ${enlace(paso.enlace)}
    ${paso.comando ? `<div class="comandos">${paso.comando.map((c) => `<button type="button" data-copiar="${limpiar(c)}" aria-label="Copiar: ${limpiar(c)}"><code>${limpiar(c)}</code>${icono("copiar")}</button>`).join("")}</div>` : ""}
    ${paso.compruebo ? `<label class="compruebo"><input type="checkbox"><i>${icono("hecho")}</i><span>${formato(paso.compruebo)}</span></label>` : ""}
    <button type="button" class="suave" data-luego>Lo dejo para luego</button>
  </div>`);
  const casilla = cuerpo.querySelector("input");
  cuerpo.querySelectorAll("[data-copiar]").forEach((b) => { b.onclick = () => copiar(b.dataset.copiar); });
  if (casilla) casilla.onchange = () => l.boton("Hecho", casilla.checked);
  cuerpo.querySelector("[data-luego]").onclick = () => l.dejar();
  l.boton("Hecho", !casilla);
  return { cuerpo, pulsar: () => l.seguir() };
}

export const PASOS = { idea, traza, predice, ordena, caza, escribe, web, explica, tarea };
