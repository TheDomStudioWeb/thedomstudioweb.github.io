# Manual interno · Web oficial «La ciudad The DOM» (para Claudio)

## Qué es
La web oficial de The DOM Studio Web: https://thedomstudioweb.github.io/
Es una ciudad en miniatura en 3D. Cada edificio es un proyecto de la DOM Store: hay 29. Al bajar por la página se recorren los barrios mientras pasa del día a la noche.

## Para quién
Dueños de negocios y profesionales que quieren ver qué herramientas hace The DOM antes de consultar. La web habla de usted.

## Cómo se usa
1. **Bajar por la página** o tocar la barra de barrios: Estudio, Centros, Herramientas, Apps, Su lote.
2. **Tocar un edificio.** Se abre por dentro y al lado aparece su ficha: precio, qué incluye y botones.
3. **Arrastrar hacia los costados** gira la ciudad.
4. **Siguiente edificio** pasa al próximo sin volver al mapa.

| Lugar | Qué hay |
|---|---|
| Estudio | Demos del Hub comercial, la agenda y Claudio |
| Centros de gestión | Un edificio por rubro: profesionales, veterinarias, bienestar, inmobiliarias, equipos de venta y más |
| Herramientas | Ganancias, Escáner, Ruta, Vector, Ensayo de Voces, Bicisendas y más |
| Aplicaciones | Vital, Tablón, Galería, Cinta Digital, Arriba y más |
| En obra (con grúa) | Los proyectos que todavía no salieron. El botón pide aviso por WhatsApp |
| Lote libre | El negocio del visitante: pide la auditoría comercial, que por ahora es gratuita |

Seis edificios tienen una escena animada: Hub Comercial, Veterinaria, Ganancias, Claudio, Inmobiliaria y Tablón.

## Qué pide ingreso y qué no
- **Las demos** se abren directo, sin cuenta.
- **Las aplicaciones y descargas** pasan por la DOM Store, donde se ingresa con Google.

## Calidad de la ciudad
La página mide cuánto tarda el equipo en dibujar y elige sola. Se cambia a mano al pie.
- **Completa:** texturas, reflejos, sombras suaves y peatones.
- **Liviana:** la misma ciudad en 3D, más simple.
- **Dibujada:** ilustraciones, sin 3D.

## Enlace directo a un edificio
Se agrega `#` y el nombre corto al final de la dirección. Sirve para mandar por privado.
Ejemplo: https://thedomstudioweb.github.io/#veterinaria
Nombres: hub, claudio, redes, simulador, profesional, bienestar, veterinaria, inmobiliaria, padrinos, gestoria, ganancias, servicios, vector, escaner, ruta, ensayo, bici, agenda-excel, correo, cinta, tablon, vital, galeria, arriba, planos, calendario, launcher, vida, ciudad, estudio.

## Preguntas frecuentes
- **«Me anda lenta»:** al pie de la página, elegir Liviana o Dibujada.
- **«¿Cuánto cuesta?»:** cada ficha muestra el precio publicado. Si dice «según su negocio», se cotiza por WhatsApp.
- **«¿La demo tiene datos reales?»:** no, son inventados.
- **«No encuentro lo que necesito»:** se construye a medida y se empieza por la auditoría gratuita.

## Mantenimiento
- Los precios y las capturas se toman de la DOM Store. Si la tienda no responde, se usa la copia de `ciudad/proyectos.json`.
- Las descripciones están en `ciudad/proyectos.json`, en trato de usted.
- Un proyecto nuevo necesita su ficha en `proyectos.json`, su edificio en `ciudad/ciudad.js` y su dibujo en `ciudad/dibujos/`.
- La web anterior quedó guardada en la rama `web-anterior` del repositorio.

**Dirección de arte usada:** concepto, ciudad en maqueta donde cada edificio es un proyecto; estructura, recorrido aéreo por barrios; gesto, el edificio que se abre y cuenta una escena.

Desarrollado por The DOM Studio Web · WhatsApp 261-3431216 · thedomstudioweb@gmail.com
