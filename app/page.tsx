import { Dashboard } from "@/features/dashboard/components/Dashboard";

export default function Home() {
  return (
    <div className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold text-zinc-900">Disponibilidad de tiendas</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Tiendas visibles en la plataforma, medidas cada 10 segundos entre el 1 y el 11 de febrero de 2026.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <main className="min-w-0">
          <Dashboard />
        </main>
        <aside className="h-fit rounded-xl border border-black/10 bg-white p-5 lg:sticky lg:top-6">
          <h2 className="text-base font-semibold text-zinc-900">Asistente de datos</h2>
          <p className="mt-1 text-sm text-zinc-500">Aquí irá el chatbot que responde preguntas sobre estos datos.</p>
        </aside>
      </div>
    </div>
  );
}
