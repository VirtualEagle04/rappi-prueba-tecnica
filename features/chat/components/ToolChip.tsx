import { describeToolInput } from "../services/format";

type Props = { name: string; input: unknown; state: string; failed: boolean };

/** Muestra qué herramienta usó el agente y con qué argumentos: en la demo, la prueba de que consulta los datos. */
export function ToolChip({ name, input, state, failed }: Props) {
  const running = state === "input-streaming" || state === "input-available";
  const tone = failed ? "bg-red-10 text-red-70" : running ? "bg-yellow-10 text-yellow-70" : "bg-bluesky-10 text-bluesky-80";
  const args = describeToolInput(input);

  return (
    <div className={`inline-flex max-w-full items-start gap-1.5 rounded-2xl px-3 py-1.5 text-cap2 ${tone}`}>
      <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-current ${running ? "animate-pulse" : ""}`} aria-hidden />
      <span className="min-w-0">
        <span className="font-mono font-bold">{name}</span>
        {args && <span className="ml-1 break-words">{args}</span>}
        {running && <span className="ml-1">consultando</span>}
        {failed && <span className="ml-1">sin resultado</span>}
      </span>
    </div>
  );
}
