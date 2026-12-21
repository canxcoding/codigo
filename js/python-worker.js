// Este archivo corre en un "worker": un hilo aparte de la página.
// Si tu código se queda en un bucle infinito, la app no se congela:
// motor.js espera unos segundos y apaga este hilo.

const BASE = "https://cdn.jsdelivr.net/pyodide/v0.29.3/full/";
importScripts(BASE + "pyodide.js");

// Pyodide es Python de verdad, preparado para que lo entienda el navegador.
const arranque = loadPyodide({ indexURL: BASE });

// Este trozo es Python. Por cada prueba ejecuta tu código desde cero, con los datos
// que "escribiría" una persona, y apunta qué ha salido.
const CORRECTOR = `
import builtins, io, json, math, sys, traceback

def _error(e):
    linea = e.lineno if isinstance(e, SyntaxError) else None
    if linea is None:
        for t in traceback.extract_tb(e.__traceback__):
            if t.filename == "tu_codigo.py":
                linea = t.lineno
    return {"tipo": type(e).__name__, "texto": getattr(e, "msg", None) or str(e), "linea": linea}

def _igual(a, b):
    if isinstance(a, bool) != isinstance(b, bool):
        return False
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return math.isclose(a, b, abs_tol=1e-9)
    if isinstance(a, tuple):
        a = list(a)
    return a == b

def _una(objeto, entradas):
    cola, salida, espacio = list(entradas), io.StringIO(), {"__name__": "tu_codigo"}
    def escrito(mensaje=""):
        if not cola:
            raise EOFError("el programa pregunta más veces de las previstas")
        return cola.pop(0)
    antes, sys.stdout = sys.stdout, salida
    original, builtins.input = builtins.input, escrito
    error = None
    try:
        exec(objeto, espacio)
    except Exception as e:
        error = _error(e)
    finally:
        sys.stdout, builtins.input = antes, original
    return salida.getvalue().rstrip("\\n"), error, espacio

def _corregir(codigo, pruebas_json):
    try:
        objeto = compile(codigo, "tu_codigo.py", "exec")
    except SyntaxError as e:
        return json.dumps({"error": _error(e), "pruebas": []})
    hechas = []
    for p in json.loads(pruebas_json):
        salida, error, espacio = _una(objeto, p.get("entradas", []))
        ok, sale = error is None, None
        if ok and "salida" in p:
            ok, sale = salida == p["salida"], salida
        if ok and "llama" in p:
            antes, sys.stdout = sys.stdout, io.StringIO()
            try:
                valor = eval(p["llama"], espacio)
                ok, sale = _igual(valor, p["espera"]), repr(valor)
            except Exception as e:
                ok, error = False, _error(e)
            finally:
                sys.stdout = antes
        hechas.append({"ok": ok, "sale": None if sale is None else sale[:400], "error": error, "salida": salida[:2000]})
    return json.dumps({"error": None, "pruebas": hechas})
`;

const listo = arranque.then((py) => {
  py.runPython(CORRECTOR);
  postMessage({ tipo: "listo" });
  return py;
});
listo.catch((e) => postMessage({ tipo: "fallo", texto: String(e) }));

onmessage = async ({ data }) => {
  const py = await listo;
  const corregir = py.globals.get("_corregir");
  const resultado = JSON.parse(corregir(data.codigo, JSON.stringify(data.pruebas)));
  corregir.destroy();
  postMessage({ tipo: "resultado", id: data.id, resultado });
};
