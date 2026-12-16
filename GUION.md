# El laboratorio de la alquimista — Guion por sección

Ciclo Brayton en 30 minutos: 27 de exposición y 3 de preguntas. Las secciones siguen el temario de [BRAYTON_MASTER_SPEC.md](../BRAYTON_MASTER_SPEC.md), en su orden y sin agregar ni quitar temas.

**Idea central:** el ciclo es una transmutación del aire en trabajo. Un círculo de transmutación con cuatro sellos (estados 1, 2, 3 y 4) acompaña toda la presentación. Se dibuja en la portada, se recorre en los diagramas y se cierra en las preguntas.

**Caso de referencia (verificado):** aire estándar frío, cₚ = 1,005 kJ/(kg·K), γ = 1,4, R = 0,2871 kJ/(kg·K), T₁ = 300 K, T₃ = 1400 K, p₁ = 100 kPa, rₚ = 8, ṁ = 10 kg/s; el caso real usa ηc = 0,85 y ηt = 0,90.

| Estado | p (kPa) | T ideal (K) | T real (K) | v ideal (m³/kg) | s − s₁ ideal (kJ/kg·K) |
|---|---:|---:|---:|---:|---:|
| 1 | 100 | 300,00 | 300,00 | 0,861 | 0 |
| 2 | 800 | 543,43 | 586,39 | 0,195 | 0 |
| 3 | 800 | 1400,00 | 1400,00 | 0,503 | 0,951 |
| 4 | 100 | 772,86 | 835,58 | 2,219 | 0,951 |

Resultados: η ideal 44,80 %, η real 34,17 %; potencia ideal 3,856 MW, real 2,794 MW; w꜀/wₜ 38,82 % ideal y 50,74 % real. El límite de Carnot entre 300 K y 1400 K es 78,57 %. No encontré errores en las ecuaciones del contexto.

## Distribución del tiempo

| # | Sección | Tramo | Duración |
|---|---|---|---:|
| 0 | Portada | 00:00–00:30 | 0:30 |
| 1 | Fundamentos y límites físicos | 00:30–04:00 | 3:30 |
| 2 | Componentes | 04:00–07:00 | 3:00 |
| 3 | Diagramas (el ciclo paso a paso) | 07:00–11:00 | 4:00 |
| 4 | Eficiencia térmica | 11:00–15:00 | 4:00 |
| 5 | Mejoras | 15:00–19:00 | 4:00 |
| 6 | Aplicaciones | 19:00–22:00 | 3:00 |
| 7 | Ejemplo práctico | 22:00–27:00 | 5:00 |
| 8 | Preguntas | 27:00–30:00 | 3:00 |

La portada forma parte de los 4 minutos del capítulo 1.

## Reglas comunes

- **Calor y color.** Los tonos fríos (marfil y azul) indican aire frío y los cálidos (ámbar, carmesí y oro) mayor temperatura. Nunca se usa solo el color: siempre hay números de estado, etiquetas, unidades y estilo de trazo (discontinuo para isentrópicas, continuo para isóbaras).
- **Calma para leer.** Cuando aparece una fórmula o una tabla, las partículas bajan de intensidad y la cámara se detiene. Los momentos fuertes van antes o después de la lectura, nunca encima.
- **Fórmulas.** Con KaTeX sobre paneles tipo pergamino oscuro, con contraste alto para proyector.
- **Modelo.** Una sola turbina en toda la presentación. Cambian el encuadre, la luz y el estado (armada, explosionada o aislada).
- **Movimiento reducido.** Una tecla lo activa: se mantienen los cortes y los trazos, se quitan el vuelo de cámara y las partículas.

---

## 0 · Portada — «El grimorio sellado» · 0:30

- **Paleta.** Tinta nocturna #0B0912, oro #D8B25C, oro claro #F3DFA2, polvo #FFF4D6.
- **Composición.** Un gran círculo de transmutación a la derecha se dibuja trazo a trazo con tinta dorada. Tiene cuatro sellos con los números 1–4 y la silueta de la turbina en su centro. A la izquierda va el título y debajo los espacios editables: [Institución], [Curso], [Integrantes del equipo], [Docente], [Fecha] y dos huecos para logos, todos marcados «por definir».
- **Animación.** El círculo se traza en unos 3 s; luego gira muy lento con constelaciones de fondo. Hay polvo dorado suspendido.
- **Modelo.** Aparece en silueta, armado y en penumbra, dentro del círculo.
- **Salida.** Un primer soplo de polvo luminoso cruza la pantalla y anticipa el flujo de aire.

## 1 · Fundamentos y límites físicos — «El pacto de la energía» · 3:30

- **Paleta.** Medianoche #0E1430, plata #C9D3E6, oro #D8B25C, con un sol ámbar (depósito caliente) y un cristal azul (depósito frío).
- **Contenido, en tres momentos:**
  1. **Origen y transformación de la energía** (1:00). Flujo continuo, calor que entra y trabajo de eje que sale. Se menciona a George Brayton sin fecha en pantalla hasta verificar la fuente.
  2. **Primera y segunda ley; aire estándar** (1:15). La primera ley es un círculo de equivalencia: lo que entra es igual a lo que sale. La segunda ley es una flecha de entropía: polvo que solo se dispersa. Después, las hipótesis del aire estándar frío.
  3. **Límites de Carnot, materiales y temperaturas** (1:15). Entre los dos depósitos se dibuja una balanza geométrica y aparece η_Carnot = 1 − T_L/T_H = 78,57 %. El cristal del álabe se agrieta en luz cuando T₃ se acerca al límite del material, lo que justifica la refrigeración.
- **Transición de entrada.** La tinta se derrama desde el círculo de la portada y revela la escena.
- **Modelo.** Se acerca a la zona caliente, con la cámara de combustión y la turbina iluminadas por dentro. Lo demás queda tenue.

## 2 · Componentes — «Anatomía del artefacto» · 3:00

- **Paleta.** Obsidiana #121014, bronce #B07A3C, líneas de tinta dorada.
- **Contenido:**
  1. **Despiece** (1:45). La turbina se separa sobre su eje en admisión, compresor, cámara de combustión, turbina, eje y escape. Cada pieza recibe una etiqueta caligráfica con su función. El eje permanece visible para entender quién mueve a quién.
  2. **Ciclo abierto frente a cerrado** (1:15). En el ciclo abierto el aire entra y los gases salen al ambiente. En el modelo cerrado equivalente, un anillo de rechazo de calor cierra el recorrido 4→1. Se superponen los sellos 1–4 sobre la máquina.
- **Transición de entrada.** El círculo de transmutación se parte en anillos radiales que se separan, el mismo gesto que el despiece.
- **Modelo.** Vista explosionada. Al final se rearma y quedan marcados los sellos 1–4 en sus posiciones físicas.

## 3 · Diagramas: el ciclo paso a paso — «La transmutación» · 4:00

Es la pieza central. La pantalla se divide en dos: el modelo con el flujo de partículas a la izquierda y los diagramas P–v y T–s a la derecha, sincronizados. En cada paso la cámara vuela a la pieza, la aísla, aparecen sus etiquetas, el tramo correspondiente se traza en los dos diagramas y la atmósfera cambia.

| Paso | Tiempo | Atmósfera | Pieza | Tramo | Qué se dice |
|---|---:|---|---|---|---|
| Introducción | 0:20 | Tinta nocturna | Máquina completa | Ejes vacíos con unidades | P–v y T–s; v es volumen específico; s se mide desde s₁ |
| Admisión · estado 1 | 0:30 | Marfil #F3EDE0 y azul pálido #BFD6EA; partículas de aire lentas | Admisión | Punto 1 (100 kPa, 300 K) | Inicia el recorrido: aire ambiente |
| Compresión · 1→2 | 0:45 | Violeta profundo #2A1240 y lila #C7A8F0; círculos que se cierran | Compresor | Rama isentrópica 1→2 (vertical en T–s) | El trabajo de eje eleva p y T; s constante en el modelo ideal |
| Combustión · 2→3 | 0:45 | Ámbar #FFB347, carmesí #B3122E y oro fundido; el oro se derrite | Cámara | Isóbara 2→3 a 800 kPa | Adición de calor a presión constante |
| Expansión · 3→4 | 0:45 | Dorado radiante #F5C542; geometría que se despliega | Turbina y eje | Rama isentrópica 3→4 | La turbina entrega trabajo; parte vuelve al compresor por el eje |
| Escape · 4→1 | 0:35 | Ceniza #8A8A90 y añil #2E3A78; partículas que se disipan | Escape | Isóbara 4→1 a 100 kPa | Ciclo abierto: se descargan los gases. Modelo cerrado: se rechaza calor |
| Cierre | 0:20 | Las cinco atmósferas en anillo | Máquina completa | Ciclo completo en los dos diagramas | El área encerrada se relaciona con el trabajo neto |

- **Partículas.** Su color sigue la temperatura del estado (de 300 K a 1400 K) y su densidad la presión: se aprietan en la compresión y se abren en la expansión.
- **Transición de entrada.** La cámara entra por la boca de admisión y el fondo pasa de oscuro a marfil, como una inspiración de aire.

## 4 · Eficiencia térmica — «La balanza del oro» · 4:00

- **Paleta.** Verdín #163A3A, oro pálido #E9D79A y paneles de pergamino #EFE6D0 con tinta oscura para las fórmulas.
- **Contenido:**
  1. **Balances de energía** (1:00). La máquina se reduce a flechas: qᵢₙ entra, w꜀ entra al compresor, wₜ sale de la turbina y qₒᵤₜ sale. Se definen el volumen de control y los signos.
  2. **Trabajos y calor** (1:00). w꜀ = cₚ(T₂ − T₁), wₜ = cₚ(T₃ − T₄), wₙₑₜ = wₜ − w꜀, qᵢₙ = cₚ(T₃ − T₂). Con números: 244,65 / 630,27 / 385,62 / 860,85 kJ/kg.
  3. **Deducción de η** (1:00). Desde η = wₙₑₜ/qᵢₙ se llega a 1 − qₒᵤₜ/qᵢₙ y luego a 1 − rₚ^(−(γ−1)/γ) = 44,80 %. Cada paso se escribe como trazo de tinta y las hipótesis quedan visibles al margen.
  4. **Ideal frente a real** (1:00). En el T–s, los estados 2 y 4 se desplazan a la derecha. Una barra de oro muestra cuánto del trabajo de la turbina consume el compresor: 38,82 % ideal frente a 50,74 % real, con η de 44,80 % a 34,17 %.
- **Transición de entrada.** Las partículas del escape se condensan en dos platillos de una balanza: la energía se pesa.
- **Modelo.** En segundo plano y translúcido. Brillan el compresor y la turbina cuando se nombran sus trabajos.

## 5 · Mejoras — «El refinamiento del cristal» · 4:00

- **Paleta.** Base #0B1A1E, cristal esmeralda #2FB59A, escarcha #A8E6F0 y una segunda llama ámbar para el recalentamiento.
- **Contenido:**
  1. **Regeneración** (1:00). Un cristal intercambiador devuelve calor del escape al aire comprimido solo si T₄ > T₂. Con ε = 0,80 (ilustrativo), η sube de 44,80 % a 57,01 % y wₙₑₜ se mantiene. Se advierte que no conviene si T₄ ≤ T₂.
  2. **Interenfriamiento y recalentamiento** (1:00). La escarcha reduce w꜀ y una segunda llama eleva wₜ. Sin regeneración aumentan el trabajo pero pueden reducir η.
  3. **T₃ y relación de compresión** (1:00). Una curva de wₙₑₜ y η frente a rₚ muestra el máximo de trabajo en rₚ ≈ 14,8, mientras η sigue subiendo: trabajo específico y eficiencia son metas distintas. T₃ queda limitada por los materiales.
  4. **Ciclo combinado** (1:00). El escape alimenta un segundo círculo, el de vapor. Se dice cualitativamente, sin cifras de fabricantes.
- **Transición de entrada.** La luz se refracta en un prisma y se separa en las variantes.
- **Modelo.** Se le añaden piezas provisionales (regenerador, segunda cámara, intercambiador intermedio) que aparecen como cristales.

## 6 · Aplicaciones — «Constelaciones del mundo» · 3:00

- **Paleta.** Cielo nocturno #0A1A33, plata estelar #DDE6F5 y oro.
- **Contenido.** Cuatro constelaciones dibujan la generación eléctrica (generador), la aviación (turbofán), la propulsión naval (eje y hélice) y la industria (accionamiento de compresores y bombas), unos 0:40 cada una. Al final se distinguen la potencia de eje, que se entrega a una carga, y el empuje, que proviene del cambio de cantidad de movimiento.
- **Transición de entrada.** La cámara se aleja de la máquina hasta convertirla en una estrella de un mapa celeste.
- **Modelo.** El núcleo es el mismo; solo cambia la carga acoplada en cada constelación.

## 7 · Ejemplo práctico — «El experimento» · 5:00

- **Paleta.** Pizarra #14181F, tarjetas de pergamino #F1E9D6 y oro sobrio. Es la sección más sobria, para que los números se lean.
- **Contenido:**
  1. Datos e hipótesis (1:00).
  2. Cálculo ideal paso a paso, con la tabla de estados llenándose celda a celda (1:30).
  3. Comparación con ηc = 0,85 y ηt = 0,90 (1:00).
  4. Simulador: un control de rₚ entre 2 y 20 recalcula en vivo los estados, los dos diagramas, η, la potencia y w꜀/wₜ, con avisos de dominio físico (1:00).
  5. Respuesta a la pregunta de la portada: ¿cuánta potencia queda en el eje? (0:30).
- **Transición de entrada.** El círculo de transmutación se asienta y se transforma en la cuadrícula de la tabla de cálculo.
- **Modelo.** Pequeño en una esquina, con el flujo de partículas reaccionando al control de rₚ.

## 8 · Preguntas — «El círculo se cierra» · 3:00

- **Paleta.** La de la portada, pero amaneciendo: el oro se vuelve más cálido.
- **Contenido.** Síntesis en una frase, con los cuatro sellos encendidos y el índice disponible para volver a cualquier sección.
- **Transición de entrada.** Todo lo visto se recoge en espiral hacia el círculo de la portada, que se cierra.
- **Modelo.** Armado y girando lento dentro del círculo completo.

---

## Transiciones (ninguna se repite)

| Hacia | Transición | Fenómeno físico |
|---|---|---|
| 1 | Derrame de tinta desde el círculo | Origen y transformación |
| 2 | Anillos radiales que se separan | Despiece |
| 3 | Entrada de cámara por la admisión | Inicio del flujo |
| 4 | Partículas condensadas en balanza | Balance de energía |
| 5 | Refracción en prisma | Variantes del ciclo |
| 6 | Alejamiento a mapa celeste | Escala de aplicaciones |
| 7 | Círculo que se vuelve cuadrícula | Cálculo ordenado |
| 8 | Espiral de retorno | Ciclo que se cierra |

Dentro de la sección 3, cada proceso tiene su gesto propio: aire que entra, anillos que se cierran, oro que se funde, geometría que se despliega y polvo que se disipa.

## Dirección del modelo 3D (para conseguir el .glb más adelante)

- **Tipo.** Turbina de gas industrial de un solo eje, la que mejor encaja con la potencia de eje del ejemplo.
- **Piezas separadas y con nombre:** `admision`, `compresor` (rotor y estatores), `camara`, `turbina`, `eje` y `escape`. Opcionales: `carcasa` con corte longitudinal y `generador`.
- **Requisitos.** Origen en el eje de giro, eje a lo largo de X, escala en metros, menos de unos 300 000 triángulos y licencia que permita usarlo en clase.
- **Modelo provisional.** Lo genero con código con esas mismas piezas y nombres, para que reemplazarlo solo exija cambiar la ruta del archivo.

## Técnica

- HTML, CSS y JavaScript con Three.js, GSAP y KaTeX por CDN; fondos y partículas hechos con código.
- Navegación con flechas, espacio, clic, Inicio y Fin; un índice (tecla I), pantalla completa (F) y movimiento reducido (M).
- Composición fija 16:9 escalada al proyector.
- Calidad adaptable: si los cuadros por segundo bajan en la computadora con gráficos integrados, se reducen las partículas y la resolución del 3D.
- Carpeta: `presentacion-alquimista/`, independiente de la Fase 1.
