# El laboratorio de la alquimista · Ciclo Brayton

Presentación web del ciclo Brayton (30 minutos). El guion aprobado está en [GUION.md](GUION.md).

**Estado:** las nueve secciones del guion están construidas (portada, 1 a 7 y preguntas). Falta ensayar con cronómetro y probar en el proyector.

## Abrir

Necesita un servidor local, porque usa módulos de JavaScript, y conexión a internet para Three.js, GSAP, KaTeX y las fuentes:

```
python -m http.server 8732 --directory presentacion-alquimista
```

Luego abre http://localhost:8732 en Chrome o Edge.

## Controles

| Tecla | Acción |
|---|---|
| → · Espacio · Av Pág · clic | Siguiente |
| ← · Re Pág | Anterior |
| Inicio / Fin | Primera / última diapositiva |
| I | Índice |
| F | Pantalla completa |
| M | Reducir movimiento |
| L | Modo libre del modelo (arrastrar para girar, rueda para acercar) |
| E | Armar o desarmar (en modo libre) |
| R | Control desde el teléfono (código QR) |
| 1–6 · clic en una etiqueta | En el despiece: ver de cerca admisión, compresor, cámara, turbina, escape o eje (0 o Esc vuelve) |
| Esc | Cerrar índice, modo libre o panel del teléfono |

Un clicker de diapositivas funciona porque envía Av Pág y Re Pág.

## Control desde el teléfono

Publicada en https://ciclo-brayton-alquimista.vercel.app. Pulsa R (o el botón ▣) y escanea el QR con el teléfono; también sirve abrir `/control.html` y escribir el código de sala.

El mando muestra la misma turbina en 3D, sincronizada con el proyector:

- **Arrastrar** gira la cámara; **pellizcar** acerca o aleja. El proyector se mueve igual.
- **Tocar** una pieza (o su etiqueta) la muestra de cerca con su ficha; en ese modo Siguiente y Anterior recorren las piezas en el orden del aire.
- **Mantener pulsado** y mover el dedo es un puntero láser: aparece en el proyector sobre el punto del modelo que tocas.
- **Doble toque** o **Centrar** vuelve al encuadre de la diapositiva.
- Botones Siguiente/Anterior, índice, modo calma y un cronómetro que arranca al salir de la portada (tocar: pausa; mantener: reiniciar).

La conexión es WebRTC directa (PeerJS); los dos equipos necesitan internet. El visor del teléfono usa siempre el modelo provisional. Para volver a publicar: `vercel deploy --prod` dentro de esta carpeta.

## Portada

Los datos y los logos se editan en `index.html`, en el bloque marcado «Datos de la portada».

## Cambiar el modelo 3D

1. Copia el archivo a `presentacion-alquimista/modelos/turbina.glb`.
2. En `js/main.js`, cambia `const MODELO_URL = null;` por `const MODELO_URL = "modelos/turbina.glb";`.
3. El archivo debe tener nodos llamados `admision`, `compresor`, `camara`, `turbina`, `eje` y `escape`, con el eje de giro sobre X. Si falta alguno, se usa el modelo provisional y la consola lo indica.

## Estructura

- `js/termo.js`: motor del ciclo (aire estándar frío) y trayectorias de los diagramas.
- `js/diagramas.js`: diagramas P–v y T–s en SVG, trazados desde el motor.
- `js/modelo.js`: turbina provisional y carga del .glb.
- `js/particulas.js`: flujo de aire; el color sigue la temperatura.
- `js/gestos.js`: gestos visuales de cada proceso.
- `js/fondo.js`: polvo luminoso y constelaciones.
- `js/laminas.js`: láminas de cada sección (balance, Carnot, curvas, constelaciones, sello final).
- `js/transiciones.js`: transición de entrada de cada sección (tinta, anillos, balanza, prisma, alejamiento, cuadrícula, espiral) y un barrido para los saltos desde el índice.
- `js/detalles.js`: acabado: títulos letra por letra, cifras que cuentan, fórmulas que se escriben, esquinas, barra de tiempo, numerales e indicador de fase.
- `js/main.js`: guion de pasos (`PASOS`), cámaras, atmósferas, simulador y navegación. Para cambiar un texto, busca el paso por su título.
