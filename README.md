# Disponibilidad de tiendas

Dashboard de disponibilidad histórica de tiendas de Rappi con un chatbot que responde preguntas sobre los mismos datos. Prueba técnica.

**Demo en producción:** https://rappi-prueba-tecnica.vercel.app

## Qué resuelve

El dataset (`data/availability.csv`) trae 67.141 mediciones del número total de tiendas visibles en la plataforma, tomadas cada 10 segundos del 1 al 11 de febrero de 2026. La app permite:

- **Ver el comportamiento en el tiempo:** serie con banda mínimo a máximo, caídas marcadas y cortes donde no hay datos.
- **Encontrar patrones:** día típico (promedio por hora) y mapa de calor día por hora, donde una celda fuera de tono indica una hora que rompió el patrón.
- **Detectar incidentes:** caídas de N tiendas o más entre mediciones seguidas (umbral configurable), huecos sin datos y estadísticas por día, en una tabla con pestañas.
- **Filtrar:** todo el periodo, un día o un rango libre; formato de hora 12 h o 24 h.
- **Preguntar en lenguaje natural:** "¿Qué pasó el 8 de febrero a las 18:31?", "Compara el 6 y el 8 de febrero". El asistente consulta los datos con herramientas, muestra qué herramienta usó y puede responder con gráficas.

Todas las horas están en hora de Colombia (UTC-5).

## Cómo correrlo

Requisitos: Node.js 20.9 o superior (desarrollado con Node 24) y una clave de Google AI Studio (gratuita) para el chatbot. El dashboard funciona sin clave.

```bash
npm install
cp .env.example .env.local   # y escribe tu clave en GOOGLE_GENERATIVE_AI_API_KEY
npm run dev                  # http://localhost:3000
```

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm test` | Pruebas (Vitest) |
| `npm run lint` | ESLint |
| `npm run build` | Build de producción |

Variables de entorno (ver `.env.example`):

| Variable | Obligatoria | Uso |
|---|---|---|
| `GOOGLE_GENERATIVE_AI_API_KEY` | Para el chat | Clave de Gemini |
| `GOOGLE_GENERATIVE_AI_API_KEY_FALLBACK` | No | Clave de otro proyecto; se usa si la principal agota su cuota (429) o el modelo está saturado (503) |
| `GEMINI_MODEL` | No | Modelo de Gemini; por defecto `gemini-3.5-flash-lite` |

Despliegue: Vercel conectado al repositorio; cada push a `main` publica en producción. Las claves se configuran en las variables de entorno del proyecto en Vercel, nunca en el repositorio.

## Arquitectura

Un solo proyecto Next.js: el CSV se carga una vez en memoria y `lib/data.ts` es la única fuente de cálculos, tanto para el dashboard como para el chatbot.

```mermaid
flowchart LR
  CSV[data/availability.csv] --> DATA[lib/data.ts<br/>carga y cálculos]
  DATA --> METRICS[GET /api/metrics<br/>resumen, series, caídas, huecos]
  DATA --> TOOLS[lib/chat/tools.ts<br/>herramientas del agente]
  TOOLS --> CHAT[POST /api/chat<br/>Gemini + AI SDK]
  METRICS --> DASH[Dashboard<br/>React + Recharts]
  CHAT --> PANEL[Panel de chat<br/>texto, herramientas y gráficas]
```

| Capa | Tecnología |
|---|---|
| Backend | Next.js 16 (App Router), Route Handlers, TypeScript, validación con zod |
| Frontend | React 19, Tailwind 4, Recharts |
| Chatbot | Vercel AI SDK (`ai`, `@ai-sdk/react`) con Google Gemini |
| Pruebas | Vitest |
| Despliegue | Vercel |

```
app/                 páginas y endpoints (api/metrics, api/chat)
features/dashboard/  componentes, servicio de datos y tipos del dashboard
features/chat/       panel del chat, chips de herramientas y gráficas
lib/                 datos y cálculos, hora de Colombia, formato, errores, agente del chat
data/                CSV original
```

## Decisiones técnicas y trade-offs

**Datos en memoria, sin base de datos.** Son 67 mil filas (unos 2 MB). Cargarlas al iniciar la función y calcular en memoria responde en milisegundos y evita infraestructura. Con datos que crecen o por tienda, iría a una base de series de tiempo.

**Agregación en el servidor.** El navegador nunca recibe la serie completa: se agrega por minuto hasta 36 horas y por hora en rangos más largos, con la banda mínimo a máximo para no esconder las caídas al promediar. El mapa de calor también se calcula en el servidor (240 valores).

**Hora de Colombia con offset fijo.** Colombia no tiene horario de verano y Vercel corre en UTC, así que todas las fechas se convierten con un offset fijo de -5 h. Así el resultado no depende de la zona horaria del servidor ni del navegador.

**Definiciones explícitas de caída y hueco.** Una caída es una bajada de N tiendas o más (100 mil por defecto) entre dos mediciones seguidas. Las bajadas a menos de un minuto entre sí se agrupan en un incidente. Un hueco es un salto de más de un minuto sin mediciones. Las bajadas a través de un hueco no cuentan como caída, porque no se sabe qué pasó en medio.

**Chatbot con herramientas, no con datos en el prompt.** El modelo no ve el CSV: llama a funciones (resumen, perfil horario, comparar días, detectar caídas, huecos, valor en un momento, graficar) que calculan sobre `lib/data.ts`. Toda cifra de una respuesta sale de una herramienta, lo que evita números inventados y mantiene el chat consistente con el dashboard. Las herramientas son funciones puras con pruebas.

**Gráficas en el chat.** La herramienta `graficar` devuelve los puntos al navegador, que los dibuja con los mismos componentes del dashboard. Al modelo solo le llega un resumen corto, lo que ahorra tokens.

**Resiliencia ante la cuota gratuita de Gemini.**
- Historial recortado a 10 mensajes, sin las salidas de herramientas de turnos anteriores.
- Timeouts para que el usuario nunca quede esperando sin respuesta.
- Clave de respaldo automática ante 429 o 503.
- Mensajes de error claros con botón para reintentar.
- Una pregunta típica consume unos 3.500 tokens de entrada.

El modelo es `gemini-3.5-flash-lite`: `gemini-2.5-flash` ya no está disponible para claves nuevas y `gemini-3.5-flash` devolvía 503 por alta demanda.

**Seguridad.**
- Las entradas se validan con zod en los dos endpoints.
- El chat limita el tamaño de la pregunta y del historial.
- Los errores llegan al cliente sin detalles internos.
- Los logs del servidor no guardan el contenido de las conversaciones.

**Sin dependencias extra para la UI.** El mapa de calor es una grilla CSS y los íconos son SVG en línea, en lugar de sumar librerías para algo pequeño.

## Qué falta y qué haría con más tiempo

- Que el chatbot pueda aplicar filtros al dashboard ("muéstrame el 8 de febrero" cambia el rango de las gráficas).
- Guardar el historial del chat entre visitas.
- Límite de peticiones por usuario en `/api/chat` para proteger la cuota del modelo.
- Pruebas de componentes y una prueba end-to-end del flujo principal (hoy las pruebas cubren cálculos, herramientas del chat y el respaldo del modelo).
- Exportar a CSV la tabla de detalle.
- Con datos por tienda, ciudad o categoría: filtros por esas dimensiones y detección de qué segmento explica cada caída.
