"""Un servidor pequeño: entrega los archivos de esta carpeta y, además, contesta con datos.

Enciéndelo con:   python servidor.py
Apágalo con:      Ctrl+C
"""

import json
from http.server import HTTPServer, SimpleHTTPRequestHandler

PUERTO = 8000

# Tus datos. Añade aquí los tuyos: una ficha por línea, separadas por comas.
ENTRADAS = [
    {"numero": 0, "titulo": "Drop 00"},
    {"numero": 1, "titulo": "Drop 01"},
]


class Servidor(SimpleHTTPRequestHandler):
    def do_GET(self):  # se ejecuta cada vez que alguien pide algo
        if self.path == "/entradas":
            self.mandar_json(ENTRADAS)
        else:
            super().do_GET()  # lo demás son archivos de la carpeta

    def mandar_json(self, datos):
        texto = json.dumps(datos, ensure_ascii=False).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.end_headers()
        self.wfile.write(texto)


print(f"Escuchando en http://localhost:{PUERTO}")
try:
    HTTPServer(("127.0.0.1", PUERTO), Servidor).serve_forever()
except KeyboardInterrupt:
    print("Apagado")
