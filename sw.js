// Service worker: un ayudante que vive en el navegador y contesta cuando no hay conexión.
// Con conexión pide siempre lo último; si no puede, saca la copia guardada.

const COPIA = "canx-codigo-3";
const PYTHON = "canx-codigo-python"; // Python y la letra del código: no cambian, se bajan una vez

const ARCHIVOS = [
  "./", "index.html", "manifest.webmanifest",
  "css/base.css", "css/pantallas.css", "css/leccion.css",
  "js/app.js", "js/curso.js", "js/editor.js", "js/enlazar.js", "js/instalar.js", "js/leccion.js",
  "js/motor.js", "js/pantallas.js", "js/pasos.js", "js/pegatinas.js", "js/piezas.js", "js/progreso.js",
  "js/python-worker.js", "js/sesiones.js", "js/sincro.js", "js/test.js", "js/vista.js",
  "contenido/curso.json", "contenido/proyectos.json", "contenido/ideas.json", "contenido/m0.json", "contenido/m1.json",
  "contenido/m2.json", "contenido/m3.json", "contenido/m4.json", "contenido/m5.json", "contenido/m6.json",
  "contenido/m7.json", "contenido/m8.json",
  "fuentes/InterTight-latin.woff2", "fuentes/Archivo-latin.woff2", "iconos/icono-192.png", "iconos/icono-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(COPIA).then((c) => c.addAll(ARCHIVOS.map((a) => new Request(a, { cache: "reload" })))));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const nombre of await caches.keys()) {
      if (nombre.startsWith("canx-codigo") && nombre !== COPIA && nombre !== PYTHON) await caches.delete(nombre);
    }
    await self.clients.claim();
  })());
});

// Lo de la app: primero internet (4 segundos como mucho) y si no, la copia.
async function loUltimo(peticion) {
  const copia = await caches.open(COPIA);
  try {
    const r = await fetch(peticion, { cache: "no-cache", signal: AbortSignal.timeout(4000) });
    if (r.ok) copia.put(peticion, r.clone());
    return r;
  } catch (error) {
    const guardada = await copia.match(peticion, { ignoreSearch: true });
    if (guardada) return guardada;
    throw error;
  }
}

// Python pesa unos 12 MB: se guarda la primera vez y no se vuelve a bajar.
async function guardado(peticion) {
  const copia = await caches.open(PYTHON);
  const antes = await copia.match(peticion.url);
  if (antes) return antes;
  const r = await fetch(peticion);
  if (r.ok || r.type === "opaque") copia.put(peticion.url, r.clone());
  return r;
}

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin === location.origin) e.respondWith(loUltimo(e.request));
  else if (url.hostname === "cdn.jsdelivr.net") e.respondWith(guardado(e.request));
});