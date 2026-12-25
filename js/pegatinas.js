// Las pegatinas: una por lección. Cada una dibuja lo que se aprende en ella.
// Son dibujos SVG en una hoja de 128 × 100. Cada pegatina tiene dos partes:
//   silueta  la forma por la que se recorta (de ahí sale sola la orla blanca)
//   dibujo   lo que va impreso encima

const C = { negro: "#121215", blanco: "#fff", azul: "#5f7fd6", cielo: "#b4c3f5", lavanda: "#d4d0e1", acido: "#e9ea62", rosa: "#f3a9b4", rojo: "#d3222e", verde: "#2f9e62", hueso: "#ece8df", oro: "#d3a527" };

// Atajos para no repetir lo mismo en cada dibujo
const letra = (x, y, alto, texto, color = C.negro, mas = "") => `<text x="${x}" y="${y}" text-anchor="middle" fill="${color}" style="font:900 ${alto}px Archivo;font-stretch:68%" ${mas}>${texto}</text>`;
const trazo = (d, color, grosor, mas = "") => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${grosor}" stroke-linecap="round" stroke-linejoin="round" ${mas}/>`;
const caja = (x, y, ancho, alto, r, color = "") => `<rect x="${x}" y="${y}" width="${ancho}" height="${alto}" rx="${r}"${color && ` fill="${color}"`}/>`;
const bola = (x, y, r, color = "") => `<circle cx="${x}" cy="${y}" r="${r}"${color && ` fill="${color}"`}/>`;
const varias = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const girar = (grados, dibujo) => `<g transform="rotate(${grados} 64 50)">${dibujo}</g>`;

// Un sello de puntas: puntos que alternan un radio largo y uno corto
const sello = `<path d="M${varias(32, (i) => {
  const a = (i / 32) * 2 * Math.PI, r = i % 2 ? 39 : 44;
  return `${i ? "L" : ""}${(64 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`;
})}Z"/>`;
const tira = (dx) => varias(4, (i) => caja(dx + i * 12, 31, 5, 5, 1, C.blanco)) + varias(4, (i) => caja(dx + i * 12 - 4, 64, 5, 5, 1, C.blanco));

const DIBUJOS = {
  // ---------- 0. El taller listo ----------
  m0s1: { // una IA siempre suena segura
    silueta: '<path d="M27 10H101A18 18 0 0 1 119 28V50A18 18 0 0 1 101 68H56L33 90V68H27A18 18 0 0 1 9 50V28A18 18 0 0 1 27 10Z"/>',
    fondo: C.rosa, dibujo: letra(64, 48, 25, "¿SEGURO?"),
  },
  m0s2: { // las ramas de Git
    silueta: caja(16, 9, 96, 82, 20), fondo: C.negro,
    dibujo: trazo("M34 68H94M46 68C62 68 58 34 74 34H94", C.blanco, 6) + bola(34, 68, 8.5, C.acido) + bola(66, 68, 8.5, C.blanco) + bola(94, 68, 8.5, C.blanco) + bola(94, 34, 8.5, C.rosa),
  },
  m0s3: { // esta app en el móvil
    silueta: girar(-9, caja(38, 4, 52, 92, 12)), fondo: C.negro,
    dibujo: girar(-9, caja(43, 9, 42, 82, 8, C.azul) + caja(57, 13, 14, 4, 2, C.negro) + `<use href="#firma" x="46" y="39" width="36" height="18" style="color:#fff"/>`),
  },
  m0s4: { // un puerto es una puerta con número
    silueta: caja(33, 5, 62, 90, 7), fondo: C.azul,
    dibujo: caja(41, 13, 46, 27, 4, "#4a68bd") + letra(64, 34, 21, "8000", C.blanco) + caja(41, 47, 46, 40, 4, "#4a68bd") + bola(83, 53, 4.5, C.acido),
  },
  m0s5: { // encender un servidor
    silueta: bola(64, 50, 43), fondo: C.verde,
    dibujo: trazo("M47 33A25 25 0 1 0 81 33", C.blanco, 8.5) + trazo("M64 19V48", C.blanco, 8.5),
  },
  // ---------- 1. Leer código ----------
  m1s1: { // una variable es una etiqueta con nombre
    silueta: caja(8, 12, 112, 76, 10), fondo: C.blanco,
    dibujo: `<path d="M8 22A10 10 0 0 1 18 12H110A10 10 0 0 1 120 22V39H8Z" fill="${C.azul}"/>` + letra(64, 32, 19, "ME LLAMO", C.blanco) + trazo("M55 50C60 57 67 67 75 77M76 49C69 58 61 68 53 78", C.negro, 5),
  },
  m1s2: { // un texto que parece un número
    silueta: '<ellipse cx="64" cy="50" rx="55" ry="40"/>', fondo: C.acido,
    dibujo: letra(36, 61, 33, '"7"') + trazo("M61 44H80M61 56H80M75 36 66 64", C.negro, 5) + letra(96, 61, 33, "7"),
  },
  m1s3: { // tu primera calculadora
    silueta: caja(20, 6, 88, 88, 17), fondo: C.rosa,
    dibujo: caja(29, 15, 70, 23, 5, "#2a2023") + letra(84, 33, 17, "0.5", "#ffdbe0") + varias(12, (i) => caja(29 + (i % 4) * 18.2, 44 + Math.floor(i / 4) * 14.5, 15.4, 11, 3.5, i % 4 === 3 ? C.rojo : C.blanco)),
  },
  m1s4: { // si pasa esto, por aquí; si no, por allí
    silueta: bola(64, 50, 43), fondo: C.azul,
    dibujo: trazo("M64 80V62C64 48 56 41 40 41M64 62C64 48 72 41 88 41M50 29 38 41 50 53M78 29 90 41 78 53", C.blanco, 8),
  },
  m1s5: { // leer antes de ejecutar
    silueta: '<ellipse cx="41" cy="50" rx="29" ry="37"/><ellipse cx="87" cy="50" rx="29" ry="37"/>', fondo: C.negro,
    dibujo: `<ellipse cx="41" cy="50" rx="24" ry="32" fill="#fff"/><ellipse cx="87" cy="50" rx="24" ry="32" fill="#fff"/>` + bola(50, 58, 13, C.negro) + bola(96, 58, 13, C.negro) + bola(54, 52, 4, C.blanco) + bola(100, 52, 4, C.blanco),
  },
  m1s6: { // dónde cortar un vídeo
    silueta: '<path d="M8 25H62L50 75H8Z"/><path d="M74 25H120V75H62Z" transform="rotate(6 92 50) translate(2 -5)"/>', fondo: C.negro,
    dibujo: `<path d="M8 41H58L54 59H8Z" fill="${C.cielo}"/>` + tira(13) + `<g transform="rotate(6 92 50) translate(2 -5)"><path d="M70 41H120V59H66Z" fill="${C.acido}"/>${tira(78)}</g>`,
  },
  // ---------- 2. Repetir y encontrar el error ----------
  m2s1: { // una lista guarda varias cosas
    silueta: caja(6, 21, 116, 58, 29), fondo: C.lavanda,
    dibujo: trazo("M31 35H23V65H31M97 35H105V65H97", C.negro, 6) + bola(43, 50, 9, C.rojo) + caja(56, 41, 17, 18, 2, C.azul) + `<path d="M87 40 97 59H77Z" fill="${C.negro}"/>`,
  },
  m2s2: { // un bucle da vueltas, como un vinilo
    silueta: bola(64, 50, 44), fondo: C.negro,
    dibujo: [37, 31, 25].map((r) => `<circle cx="64" cy="50" r="${r}" fill="none" stroke="#3b3c42" stroke-width="1.5"/>`).join("") + '<path d="M64 50 92 16A44 44 0 0 1 104 32ZM64 50 36 84A44 44 0 0 1 24 68Z" fill="#fff" opacity=".17"/>' + bola(64, 50, 17, C.rosa) + bola(64, 50, 3.5, C.negro),
  },
  m2s3: { // repetir lo mismo sin escribirlo tres veces
    silueta: caja(13, 6, 102, 88, 9), fondo: C.rojo,
    dibujo: varias(3, (i) => `<text x="22" y="${34 + i * 26.5}" textLength="84" lengthAdjust="spacingAndGlyphs" style="font:900 31px Archivo;font-stretch:110%" ${i ? 'fill="none" stroke="#fff" stroke-width="1.7"' : 'fill="#fff"'}>OTRA</text>`),
  },
  m2s4: { // un error es un mensaje
    silueta: '<path d="M64 13 114 88H14Z" stroke-linejoin="round"/>', fondo: C.acido,
    dibujo: trazo("M64 21 104.5 82.500H23.500Z", C.negro, 4) + `<path d="M58 37H70L67.5 61H60.500Z" fill="${C.negro}"/>` + bola(64, 71, 5.2, C.negro),
  },
  m2s5: { // a la caza del bicho
    silueta: girar(24, '<ellipse cx="64" cy="56" rx="26" ry="31"/>' + bola(64, 24, 14) + '<path class="patas" d="M42 44 24 34M38 58H18M42 72 26 84M86 44 104 34M90 58H110M86 72 102 84"/>'), fondo: C.negro,
    dibujo: girar(24, trazo("M42 44 24 34M38 58H18M42 72 26 84M86 44 104 34M90 58H110M86 72 102 84", C.negro, 5.5) + `<ellipse cx="64" cy="57" rx="24" ry="28" fill="${C.rojo}"/>` + trazo("M64 30V84", C.negro, 3.5) + bola(52, 47, 5, C.negro) + bola(76, 47, 5, C.negro) + bola(51, 65, 5, C.negro) + bola(77, 65, 5, C.negro) + bola(58, 20, 3, C.blanco) + bola(70, 20, 3, C.blanco)),
  },
  m2s6: { // tu Snake
    silueta: caja(15, 7, 98, 86, 14), fondo: C.negro,
    dibujo: [[0, 1], [1, 1], [2, 1], [2, 2], [2, 3], [3, 3], [4, 3], [4, 2], [5, 2]].map(([c, f], i) => caja(22 + c * 12.3, 14.5 + f * 12.3, 11, 11, 2, i === 8 ? C.acido : C.verde)).join("") + caja(22 + 5 * 12.3, 14.5 + 4 * 12.3, 11, 11, 5.5, C.rojo),
  },
  // ---------- 3. Funciones y pruebas ----------
  m3s1: { // una función es una receta con nombre
    silueta: '<path d="M26 39H102V72A18 18 0 0 1 84 90H44A18 18 0 0 1 26 72Z"/><path d="M22 41C22 25 42 21 64 21S106 25 106 41Z"/><path class="patas" d="M26 54H15M102 54H113"/>' + bola(64, 15, 7), fondo: C.negro,
    dibujo: trazo("M26 54H15M102 54H113", C.negro, 8) + `<path d="M26 43H102V72A18 18 0 0 1 84 90H44A18 18 0 0 1 26 72Z" fill="${C.azul}"/><path d="M25 38C27 27 44 24.5 64 24.500S101 27 103 38Z" fill="${C.cielo}"/>` + letra(64, 77, 32, "def", C.blanco),
  },
  m3s2: { // return: sale y vuelve
    silueta: '<path d="M15 80C19 44 42 16 78 11C101 8 117 14 119 24C121 34 107 35 94 37C67 41 49 60 41 85C37 95 13 94 15 80Z"/>', fondo: C.acido,
    dibujo: trazo("M22 63 45 71M27 50 51 59M88 11 93 36M101 11 105 34", C.rojo, 5, 'stroke-linecap="butt"'),
  },
  m3s3: { // escribir, a boli
    silueta: girar(-30, '<path d="M4 50 18 45 32 39H88V36H122V64H88V61H32L18 55Z"/>'), fondo: C.hueso,
    dibujo: girar(-30, `<path d="M32 39 18 45V55L32 61Z" fill="${C.oro}"/><path d="M18 46.5 6 50 18 53.500Z" fill="${C.negro}"/>` + caja(32, 47, 52, 6, 3, "#182c8a") + trazo("M34 42.500H84", C.blanco, 2.5) + caja(86, 36, 36, 28, 5, "#182c8a") + caja(76, 40, 36, 6, 3, "#3f56c4")),
  },
  m3s4: { // la prueba pasa
    silueta: sello, fondo: C.verde,
    dibujo: '<circle cx="64" cy="50" r="31" fill="none" stroke="#fff" stroke-width="2.5"/>' + trazo("M49 51 59.5 61.5 80 39", C.blanco, 8.5),
  },
  m3s5: { // la prueba falla y se cura
    silueta: girar(-26, caja(6, 32, 116, 36, 18)), fondo: C.rosa,
    dibujo: girar(-26, caja(43, 32, 42, 36, 0, "#fbdce0") + [[20, 43], [20, 57], [31, 50], [97, 50], [108, 43], [108, 57]].map(([x, y]) => bola(x, y, 2.4, "#c97a88")).join("") + letra(64, 60, 27, "FAIL", C.rojo)),
  },
  m3s6: { // un partido, tiro a tiro
    silueta: '<path d="M8 12H120V90H108V24H20V90H8Z"/><path d="M8 12H120V90H8Z"/>', fondo: C.negro,
    dibujo: trazo(varias(7, (i) => `M${27 + i * 12.3} 22V90`) + varias(5, (i) => `M16 ${33 + i * 12}H112`), "#5a5c66", 1.3) + trazo("M14 90V18H114V90", C.blanco, 11, 'stroke-linecap="butt" style="stroke-linecap:butt;stroke-linejoin:miter"') + trazo("M14 90V18H114V90", C.rojo, 11, 'stroke-dasharray="12.4" style="stroke-linecap:butt;stroke-linejoin:miter"') + bola(76, 63, 18, C.acido) + trazo("M59.5 56C68 62 72 70 71 80M66 48C78 52 88 60 92 71M84 47C80 54 73 60 60 71", C.negro, 2.6),
  },
  // ---------- 4. La web por dentro ----------
  m4s1: { // lo que contesta el servidor cuando eso no está
    silueta: caja(6, 21, 116, 58, 16), fondo: C.negro,
    dibujo: letra(30, 70, 56, "4", C.blanco) + bola(64, 50, 20, C.rosa) + trazo("M56 45V47M72 45V47M56 60C60 55 68 55 72 60", C.negro, 4.5) + letra(98, 70, 56, "4", C.blanco),
  },
  m4s2: { // una etiqueta, como las de la ropa
    silueta: '<path d="M8 50 34 17H112A8 8 0 0 1 120 25V75A8 8 0 0 1 112 83H34Z"/>', fondo: C.rojo,
    dibujo: bola(29, 50, 6, C.blanco) + letra(78, 62, 35, "&lt;h1&gt;", C.blanco),
  },
  m4s3: { // las llaves de JavaScript
    silueta: caja(19, 7, 90, 86, 10), fondo: C.acido,
    dibujo: trazo("M52 24C40 24 47 45 35 50C47 55 40 76 52 76M76 24C88 24 81 45 93 50C81 55 88 76 76 76", C.negro, 8) + bola(64, 50, 5.5, C.rojo),
  },
  m4s4: { // un botón y quien lo toca
    silueta: caja(6, 14, 108, 50, 25) + '<path d="M74 44V94L86 83 94 98 104 93 96 78H112Z"/>', fondo: C.rosa,
    dibujo: letra(52, 49, 27, "DALE") + `<path d="M74 44V94L86 83 94 98 104 93 96 78H112Z" fill="${C.negro}"/>`,
  },
  m4s5: { // los datos viajan en maleta
    silueta: '<path class="patas" d="M47 28V17A5 5 0 0 1 52 12H76A5 5 0 0 1 81 17V28"/>' + caja(9, 26, 110, 64, 12), fondo: C.azul,
    dibujo: trazo("M47 28V17A5 5 0 0 1 52 12H76A5 5 0 0 1 81 17V28", C.negro, 7) + caja(22, 26, 8, 64, 0, "#4a68bd") + caja(98, 26, 8, 64, 0, "#4a68bd") + letra(64, 71, 36, "{ : }", C.blanco),
  },
  m4s6: { // un servidor sirve
    silueta: '<path d="M16 70A48 48 0 0 1 112 70Z"/>' + bola(64, 17, 7) + caja(6, 71, 116, 15, 7.5), fondo: C.lavanda,
    dibujo: caja(6, 71, 116, 15, 7.5, C.negro) + bola(64, 17, 7, C.negro) + letra(64, 62, 33, "200", C.verde) + trazo("M27 58C30 47 37 39 45 34", C.blanco, 4),
  },
  m4s7: { // esperar
    silueta: '<path d="M28 6H100V20C100 38 78 42 78 50S100 62 100 80V94H28V80C28 62 50 58 50 50S28 38 28 20Z"/>', fondo: C.negro,
    dibujo: `<path d="M37 17H91V20C91 33 69 38 69 50S91 67 91 80V83H37V80C37 67 59 62 59 50S37 33 37 20Z" fill="#fff"/><path d="M43 29H85C79 36 69 40 66 50V68C76 70 84 76 86 83H42C44 76 52 70 62 68V50C59 40 49 36 43 29Z" fill="${C.oro}"/>`,
  },
  m4s8: { // tu archivo, que es un cosmos
    silueta: bola(64, 50, 35) + `<g transform="rotate(-18 64 50)"><ellipse cx="64" cy="50" rx="58" ry="17"/></g>`, fondo: C.negro,
    dibujo: bola(47, 27, 1.6, C.blanco) + bola(82, 74, 1.6, C.blanco) + bola(76, 24, 1.2, C.blanco) + `<g transform="rotate(-18 64 50)"><ellipse cx="64" cy="50" rx="52" ry="12" fill="none" stroke="${C.rojo}" stroke-width="4"/></g>` + caja(42, 32, 44, 36, 8, C.negro) + letra(64, 65, 40, "00", C.blanco),
  },
  // ---------- 5. Ordenar ----------
  m5s1: { // la clave de un diccionario
    silueta: girar(-24, bola(34, 50, 25) + caja(50, 42, 70, 16, 3) + caja(88, 50, 11, 24, 2) + caja(106, 50, 11, 20, 2)), fondo: C.oro,
    dibujo: girar(-24, bola(31, 50, 10, C.negro) + trazo("M60 47H112", "#f0cd68", 3.5)),
  },
  m5s2: { // el molde y la pieza
    silueta: caja(4, 17, 120, 66, 14), fondo: C.hueso,
    dibujo: [[34, "none", C.azul, 'stroke-dasharray="5 6"'], [94, C.rojo, C.rojo, ""]].map(([x, dentro, borde, mas]) => `<path transform="translate(${x} 51)" d="M0-24 6.8-8.600 23.500-7 10.800 4 14.700 20.500 0 11.700-14.700 20.500-10.800 4-23.500-7-6.800-8.600Z" fill="${dentro}" stroke="${borde}" stroke-width="3.5" stroke-linejoin="round" ${mas}/>`).join("") + trazo("M60 50H70M66 45 71 50 66 55", C.negro, 3.5),
  },
  m5s3: { // un archivo para cada cosa
    silueta: '<path d="M30 6H78L100 28V94H30Z"/>', fondo: C.blanco,
    dibujo: `<path d="M78 6V28H100Z" fill="${C.cielo}"/>` + trazo("M41 24H64M41 35H70", "#b9bdc9", 4) + letra(65, 78, 40, ".py", C.azul),
  },
  m5s4: { // copiar y pegar sale caro
    silueta: caja(7, 20, 55, 60, 12) + caja(66, 20, 55, 60, 12), fondo: C.negro,
    dibujo: caja(12, 23, 45, 46, 9, C.hueso) + caja(71, 23, 45, 46, 9, C.hueso) + letra(34.5, 59, 36, "C") + letra(93.5, 59, 36, "V") + trazo("M18 77 110 23", C.rojo, 7),
  },
  m5s5: { // carpetas
    silueta: '<path d="M8 24A8 8 0 0 1 16 16H48L58 27H112A8 8 0 0 1 120 35V78A8 8 0 0 1 112 86H16A8 8 0 0 1 8 78Z"/>', fondo: "#c4c545",
    dibujo: caja(24, 23, 78, 40, 3, C.blanco) + trazo("M33 32H70", "#b9bdc9", 3.5) + `<path d="M8 42H120V78A8 8 0 0 1 112 86H16A8 8 0 0 1 8 78Z" fill="${C.acido}"/>` + letra(64, 74, 26, "VÍDEOS"),
  },
  m5s6: { // la huella de un archivo
    silueta: '<ellipse cx="64" cy="50" rx="34" ry="44"/>', fondo: C.rosa,
    dibujo: trazo("M41 66C38 38 48 22 64 22S91 36 88 62M49 77C46 54 48 34 64 34S80 48 78 72M59 83C57 66 56 46 64 46S71 62 68 84M46 25C56 12 74 12 84 26", C.rojo, 4.5),
  },
  // ---------- Proyectos para después de la ruta ----------
  cortador: {
    silueta: '<path class="patas" d="M88 38 16 70M88 62 16 30"/>' + bola(98, 31, 19) + bola(98, 69, 19), fondo: C.negro,
    dibujo: trazo("M88 37 17 69.500M88 63 17 30.5", C.lavanda, 8) + bola(98, 31, 19, C.rojo) + bola(98, 69, 19, C.rojo) + bola(98, 31, 8.5, C.blanco) + bola(98, 69, 8.5, C.blanco) + bola(58, 50, 3.5, C.negro),
  },
  lanzamiento: {
    silueta: '<path d="M44 9C50 19 78 19 84 9L118 24 107 47 95 42V92H33V42L21 47 10 24Z"/>', fondo: C.lavanda,
    dibujo: trazo("M45 11C52 23 76 23 83 11", C.negro, 3.5) + letra(64, 65, 24, "DROP", C.rojo),
  },
  piano: {
    silueta: caja(8, 12, 112, 76, 8), fondo: C.blanco,
    dibujo: `<path d="M56 12H72V88H56Z" fill="${C.cielo}"/>` + trazo(varias(6, (i) => `M${24 + i * 16} 12V88`), C.negro, 2) + [24, 40, 72, 88, 104].map((x) => `<path d="M${x - 5.5} 12H${x + 5.5}V57A3 3 0 0 1 ${x + 2.5} 60H${x - 2.5}A3 3 0 0 1 ${x - 5.5} 57Z" fill="${C.negro}"/>`).join(""),
  },
  juego: {
    silueta: '<path d="M36 24H92C110 24 117 44 119 64C121 84 105 90 95 76L88 68H40L33 76C23 90 7 84 9 64C11 44 18 24 36 24Z"/>', fondo: C.azul,
    dibujo: trazo("M38 36V56M28 46H48", C.negro, 8) + bola(84, 53, 5.5, C.acido) + bola(96, 41, 5.5, C.rosa) + caja(56, 42, 16, 6, 3, C.negro),
  },
  app: {
    silueta: [-22, 0, 22].map((g) => `<g transform="rotate(${g} 64 112)">${caja(45, 10, 38, 70, 9)}</g>`).join(""), fondo: C.negro,
    dibujo: [[-22, C.rosa], [22, C.acido], [0, C.azul]].map(([g, color]) => `<g transform="rotate(${g} 64 112)">${caja(45, 10, 38, 70, 9, C.negro)}${caja(49, 14, 30, 62, 6, color)}</g>`).join("") + '<use href="#firma" x="51" y="38" width="26" height="13" style="color:#fff"/>',
  },
};

// Cada una se pega un poco torcida. Siempre igual, para que no baile al volver a la pantalla.
const giro = (id) => [...id].reduce((suma, c) => suma * 7 + c.charCodeAt(0), 3) % 11 - 5;

export function pegatina(id, clase = "") {
  const { silueta, fondo, dibujo } = DIBUJOS[id] ?? DIBUJOS.m0s2;
  return `<svg class="pegatina ${clase}" viewBox="0 0 128 100" style="--giro:${giro(id)}deg" aria-hidden="true">
    <g class="orla">${silueta}</g><g fill="${fondo}">${silueta}</g>${dibujo}<g class="brillo" fill="url(#brillo)">${silueta}</g></svg>`;
}
