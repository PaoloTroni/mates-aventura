# Mates Aventura — documento de diseño

Juego web para que una niña de 7 años entrene cálculo mental. Se hace para aprender, no para vender.

## Decisiones
- **Plataforma:** web solo front, sin backend ni BBDD. Se sube a Vercel (cuenta gratuita). Uso en ordenador y móvil Android (Samsung/Xiaomi, Chrome).
- **Stack:** JS vanilla + HTML + CSS, módulos ES, sin build. Sin TypeScript, Angular ni Python. React/Next/Astro descartados por exceso; Svelte queda como proyecto de aprendizaje aparte.
- **Animación:** DOM + CSS (sin canvas). Gráficos iniciales con emojis/SVG; imágenes propias después (ver `ASSETS.md`).
- **Teclado:** teclado numérico propio en pantalla (el del sistema tapa media pantalla).
- **Persistencia:** `localStorage` + exportar/importar `.json` (descargar y cargar en otro dispositivo). PWA (`manifest.json` + `sw.js`) para instalar y jugar sin conexión.
- **Contenido:** todo original y neutro. Nada de personajes con copyright (Mario, Disney, etc.).

## Operaciones
| Tipo | Regla |
|---|---|
| Expresión | 3-5 términos de una cifra, sumas y restas. Acumulado siempre entre 0 y 15. Ej.: `2+2+3-1+0=` |
| Suma vertical | Hasta centenas. Niveles 1-2: 2 cifras sin llevadas. Nivel 3: 3 cifras sin llevadas. Nivel 4+: con llevadas. |
| Resta vertical | Máx. decenas, **sin pedir prestado** (cada cifra de b ≤ cifra de a). 99-21 vale; 50-4 no. Niveles 1-2: solo restar unidades. |
| Tablas | Tablas del 0, 1 y 2, factor 0-10. |

Las 4 operaciones salen en todos los escenarios y niveles. Salen más las que más falla (peso = 1 + 3 × proporción de fallos).

## Mecánica
- **Temporizador = monstruo que se acerca.** Si se agota el tiempo, el monstruo da un paso y el reloj se reinicia; al tercer paso golpea.
- **Tiempo por paso (el golpe llega al 3.er paso, así que la ronda dura 3 veces esto):** expresión 20 s, suma 30 s, resta 25 s, tabla 12 s en el nivel 1; baja un 7 % por nivel (mínimo 8 s). Se ajusta en `TIEMPO_BASE` (`generators.js`). Se propuso ~15-20 s en vez de 1-2 min porque un minuto es demasiado para "2+2+3-1".
- **Niveles 1-8:** suben cada 5 aciertos. Hasta el nivel 3 hay 3 opciones de respuesta; después hay que escribir.
- **Operaciones verticales:** una casilla por columna, se rellenan de derecha a izquierda (unidades primero).
- **Premios:** 10 puntos + bonus de racha; escudo cada 3 aciertos seguidos; vida extra cada 10 (máx. 5).
- **Castigo suave:** un fallo gasta un escudo; sin escudo, pierde una vida. **Los puntos y la colección no se pierden.** Sin vidas = fin de ronda (no pierde lo acumulado).
- **Dos ejes independientes:** *escenarios* (bosque, hielo, volcán, mar) son solo estéticos y se desbloquean con puntos; *dificultad* es aparte.
- **Distractores:** resultado de la operación contraria, ±1, ±10, cifras invertidas.

## Estructura
```
index.html, manifest.json, sw.js, package.json
css/style.css
js/generators.js  funciones puras que generan las preguntas
js/game.js        lógica de ronda (vidas, escudos, tiempo, nivel); emite eventos
js/ui.js          DOM, teclado, casillas, efectos
js/storage.js     localStorage + export/import JSON
js/main.js        conecta todo
img/              (vacío) imágenes futuras
```

## Estado
- Hecho: los 5 módulos JS, interfaz básica con emojis, guardado, exportar/importar, PWA. Generadores verificados con 64.000 preguntas (sin negativos, sin préstamo, opciones válidas).
- Pendiente: escenarios y colección desbloqueable (`coleccion` ya reservado en los datos), imágenes, sonido, iconos PWA.
- Orden previsto: probar con ella → ajustar tiempos → imágenes → sonido → escenarios/colección.
- Para probar en local: `npx serve .` (los módulos ES no funcionan abriendo el archivo con doble clic).
