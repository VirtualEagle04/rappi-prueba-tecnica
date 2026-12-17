# Disponibilidad de tiendas — prueba técnica Rappi

Este archivo es la fuente de instrucciones para agentes de IA. Si algo no coincide con el código, manda el código: corrige este archivo o repórtalo.

## Cómo trabajar

- **Plan antes de código.** Ante una tarea nueva, propón primero el enfoque y los pasos y espera confirmación. No escribas código en la misma respuesta del plan.
- **Un paso a la vez**, con un criterio de terminado verificable (un test que pasa, un endpoint que responde, una vista que renderiza).
- **Explica brevemente cada decisión técnica** (1-2 frases): por qué esta librería, este patrón o este modelo de datos.
- Lee el código y la configuración actuales antes de asumir contratos, valores o decisiones.
- Mantén cada cambio dentro del área responsable. Nada de refactors no relacionados.
- **No agregues dependencias sin preguntar.** Prefiere la librería estándar o lo que ya está instalado.
- No inventes datos, reglas de negocio, contratos de API ni credenciales. Lo desconocido se marca como `TODO:` o pendiente.
- Si un comando falla por una precondición del entorno, informa la causa; no la ocultes ni la "arregles" en silencio.
- Respuestas concisas: sin introducciones ni resúmenes de relleno.

Fuentes de verdad, en orden: código y configuración actuales; enunciado del reto; este archivo; README; suposiciones (nunca presentadas como hechos).

## Stack y estructura

| Capa | Tecnología |
|---|---|
| Backend | Next.js 16 (App Router) Route Handlers + TypeScript, validación con `zod` |
| Frontend | React 19 + Tailwind 4, gráficas con Recharts |
| Chatbot | Vercel AI SDK (`ai`, `@ai-sdk/react`) con Google Gemini (`@ai-sdk/google`) y tools que calculan sobre `lib/data.ts` |
| Datos | `data/availability.csv` (67.141 puntos cada 10 s, conteo agregado de tiendas visibles), cargado en memoria en `lib/data.ts` |
| Pruebas | Vitest |
| Despliegue | Vercel conectado al repo de GitHub |

- Next 16 tiene cambios respecto a versiones anteriores: consulta `node_modules/next/dist/docs/` (ver `AGENTS.md`). `cacheComponents` está activo.
- Horas siempre en Colombia con offset fijo `-05:00` (`toColombiaIso`, `dayKey`, `hourOfDay`); el servidor corre en UTC.
- No se manda la serie completa al navegador: se agrega en el servidor (por minuto hasta 36 h, por hora en rangos más largos).
- UI: solo modo claro, sin emojis, em-dashes ni bullets como separadores. Estilo de marca Rappi con tokens en `app/globals.css` (`brand` solo identidad, `action` verde para CTAs, neutrales `neutral-10..100`, insignias tono -10 + texto -70, tarjetas `rounded-card` 16 px sobre `neutral-10`, botones y chips en pastilla, Plus Jakarta Sans 400/500/700). Paleta de gráficas en `features/dashboard/components/chartTheme.ts` (rojo reservado para caídas).
- En Route Handlers, leer `request.url` va **fuera** del `try/catch` (lanza una señal interna de prerender).
- Clave de Gemini: `GOOGLE_GENERATIVE_AI_API_KEY` en `.env.local` y en Vercel. Nunca en el repo. Modelo por defecto `gemini-3.5-flash-lite` (`GEMINI_MODEL` para cambiarlo): `gemini-2.5-flash` no está disponible para claves nuevas y `gemini-3.5-flash` devolvía 503.
- Chatbot: las cifras salen solo de herramientas sobre `lib/data.ts`. `graficar` devuelve los datos al navegador y un resumen corto al modelo (`toModelOutput`). Toda regla nueva del agente va en `systemPrompt()` de `lib/chat/agent.ts`. Si existe `GOOGLE_GENERATIVE_AI_API_KEY_FALLBACK`, `lib/chat/model.ts` reintenta con esa clave ante 429/500/503. El historial se recorta a 10 mensajes y se quitan llamadas a herramientas viejas (`pruneMessages`); el log `[chat] tokens` registra el consumo por respuesta, sin contenido.
- En App Router las páginas viven en `app/`; `features/<nombre>/` contiene solo `components`, `services` y `types`.

```
app/
  layout.tsx, page.tsx, icon.svg (favicon)
  _components/SiteHeader.tsx  # header con logo (public/brand/rappi-logo.svg)
  api/chat/route.ts         # POST: agente Gemini (streamText + tools), validación, timeouts y errores amables
  api/metrics/route.ts      # GET ?from&to&threshold -> resumen, serie agregada, perfiles, caídas y huecos
features/
  dashboard/components/     # Dashboard (contenedor), KPIs, gráficas Recharts, filtro, tabla
  dashboard/services/       # fetchMetrics + useMetrics
  dashboard/types/
  chat/components/          # ChatDock (panel lateral / hoja inferior), ChatPanel (useChat), ToolChip, ChatChart
  chat/services/format.ts   # argumentos de herramientas y mensajes de error legibles
lib/
  data.ts                   # carga del CSV y cálculos (fuente única para dashboard y chatbot)
  data.test.ts
  errors.ts                 # AppError + toErrorResponse
  time.ts                   # hora Colombia (puro: servidor y cliente)
  format.ts                 # números es-CO
  api-client.ts             # apiGet: única función fetch del frontend (el chat usa el transporte de useChat)
  chat/tools.ts             # herramientas del agente como funciones puras (+ tools.test.ts)
  chat/agent.ts             # definición tool() con zod, system prompt y modelo
  chat/model.ts             # modelo Gemini con clave de respaldo ante cuota agotada (+ model.test.ts)
  chat/chart-types.ts       # contrato de la herramienta graficar entre servidor y cliente
data/availability.csv
```

## Comandos

| Acción | Comando |
|---|---|
| Instalar | `npm install` |
| Desarrollo | `npm run dev` |
| Pruebas | `npm test` |
| Lint | `npm run lint` |
| Build | `npm run build` |

Después de cada cambio ejecuta lo que aplique (pruebas del área tocada, lint, build). Si no puedes validar algo, di qué faltó.

## Estilo de código

- Funciones pequeñas con nombres descriptivos. Comentarios solo donde el *porqué* no sea obvio.
- Backend por capas: `routes -> controller -> service`, con validación de entrada en la frontera y errores con un tipo propio (`AppError(status, mensaje)`).
- Frontend organizado por feature (`features/<nombre>/{pages,components,services,types}`). Una sola función cliente para llamar a la API; nada de `fetch` disperso.
- Estados de carga, error y vacío siempre contemplados en la UI.
- Idioma: español para dominio, mensajes de error y documentación. Términos técnicos estándar en inglés.

## Seguridad (mínimos no negociables)

- Puedes leer y editar `.env` cuando la tarea lo requiera, pero nunca expongas sus valores (contraseñas, tokens, claves): no los copies a código, logs, documentación, commits ni respuestas. Para referirte a uno, usa el nombre de la variable. `.env` va en `.gitignore`; `.env.example` lleva solo valores ficticios.
- Valida y sanitiza toda entrada externa. Consultas parametrizadas u ORM; nunca SQL concatenado.
- Todo `JSON.parse` / parseo de datos externos va en `try/catch` y se valida el resultado; una entrada inválida no tumba el proceso.
- Sin secretos hardcodeados, sin CORS `*` en endpoints autenticados, sin stack traces hacia el cliente.

## Pruebas

- Añade o actualiza pruebas cuando cambie el comportamiento, priorizando la lógica de negocio crítica.
- Con poco tiempo: pocas pruebas, pero de lo que se va a mostrar en la demo.

## Git

- Conventional Commits en español: `feat: agrega listado de pedidos`, `fix: corrige cálculo de total`, `docs: actualiza README`.
- **Commit después de cada paso que funcione**: es la red de seguridad para revertir.
- Ramas descriptivas (`feat/...`, `fix/...`) si hay tiempo; en el reto se acepta trabajar en `main` con commits pequeños.

## Documentación y entrega

Mantén `README.md` actualizado durante el trabajo, no al final:

1. Qué resuelve y cómo correrlo (comandos copiables).
2. Arquitectura en una frase o un diagrama.
3. Decisiones técnicas y *trade-offs* (qué se priorizó y por qué).
4. Qué falta y qué se haría con más tiempo.

## Notas específicas de Claude Code

- Al terminar una tarea, resume en 2-3 líneas qué cambió y qué comando lo valida.
