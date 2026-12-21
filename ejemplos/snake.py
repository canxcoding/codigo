# Snake con turtle. Las líneas con `def` son bloques con nombre
# (funciones, módulo 3): léelas como "cuando pase esto, haz esto".
import random
import turtle

# --- Lo que puedes cambiar ---
COLOR_FONDO = "black"
COLOR_CUERPO = "#7B98FF"
COLOR_COMIDA = "#FF4D4D"
VELOCIDAD = 120   # milisegundos entre pasos: menos es más rápido
CASILLA = 20      # lado de cada cuadrado, en píxeles
LADO = 15         # casillas por lado del tablero
MITAD = LADO // 2

# --- El estado del juego ---
cuerpo = [[0, 0], [1, 0], [2, 0]]  # pares [x, y]; la cabeza es el último
direccion = [1, 0]                 # hacia dónde avanza: [1, 0] = derecha
pedida = [1, 0]                    # la última tecla que ha pulsado el jugador
comida = [5, 5]

# --- La ventana ---
pantalla = turtle.Screen()
pantalla.bgcolor(COLOR_FONDO)
pantalla.setup(LADO * CASILLA + 60, LADO * CASILLA + 60)
pantalla.tracer(0)  # dibujamos nosotros, de golpe, en cada paso
lapiz = turtle.Turtle()  # sella un cuadrado por cada trozo de serpiente
lapiz.shape("square")
lapiz.shapesize(CASILLA / 20 * 0.9)  # el cuadrado base mide 20 px
lapiz.penup()
lapiz.hideturtle()

def dibujar():
    lapiz.clearstamps()
    lapiz.color(COLOR_COMIDA)
    lapiz.goto(comida[0] * CASILLA, comida[1] * CASILLA)
    lapiz.stamp()
    lapiz.color(COLOR_CUERPO)
    for trozo in cuerpo:
        lapiz.goto(trozo[0] * CASILLA, trozo[1] * CASILLA)
        lapiz.stamp()
    pantalla.title(f"Snake - puntos: {len(cuerpo) - 3}")
    pantalla.update()

def poner_comida():
    libre = False
    while not libre:  # repite hasta que caiga fuera de la serpiente
        comida[0] = random.randint(-MITAD, MITAD)
        comida[1] = random.randint(-MITAD, MITAD)
        libre = comida not in cuerpo

def paso():
    direccion[0] = pedida[0]
    direccion[1] = pedida[1]
    cabeza = cuerpo[-1]
    nueva = [cabeza[0] + direccion[0], cabeza[1] + direccion[1]]

    # Chocar: la cabeza nueva ya está en el cuerpo, o fuera del tablero
    fuera = abs(nueva[0]) > MITAD or abs(nueva[1]) > MITAD
    if nueva in cuerpo or fuera:
        pantalla.title(f"Fin - puntos: {len(cuerpo) - 3}")
        return  # no volvemos a llamar a paso(): el juego se para

    cuerpo.append(nueva)  # avanzar: cabeza nueva delante...
    if nueva == comida:
        poner_comida()  # crecer: si comes, no quitamos la cola
    else:
        cuerpo.pop(0)  # ...y cola fuera
    dibujar()
    pantalla.ontimer(paso, VELOCIDAD)

def girar(dx, dy):
    # No vale dar la media vuelta: chocarías contigo
    if [dx, dy] != [-direccion[0], -direccion[1]]:
        pedida[0] = dx
        pedida[1] = dy

# Cada tecla llama a girar con su dirección ("lambda:" = "cuando pulses...")
pantalla.listen()
pantalla.onkeypress(lambda: girar(0, 1), "Up")
pantalla.onkeypress(lambda: girar(0, -1), "Down")
pantalla.onkeypress(lambda: girar(-1, 0), "Left")
pantalla.onkeypress(lambda: girar(1, 0), "Right")

dibujar()
pantalla.ontimer(paso, VELOCIDAD)
pantalla.mainloop()
