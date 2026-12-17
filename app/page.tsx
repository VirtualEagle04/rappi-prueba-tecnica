import { Dashboard } from "@/features/dashboard/components/Dashboard";
import { SiteHeader } from "./_components/SiteHeader";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <div className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6">
        <p className="mb-5 text-sm text-zinc-500">
          Tiendas visibles en la plataforma, medidas cada 10 segundos.
        </p>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <main className="min-w-0">
            <Dashboard />
          </main>
          {/* top-22 deja espacio para el header fijo (64 px) más el margen. */}
          <aside className="h-fit rounded-xl border border-black/10 bg-white p-5 lg:sticky lg:top-22">
            <h2 className="text-base font-semibold text-zinc-900">Asistente de datos</h2>
            <p className="mt-1 text-sm text-zinc-500">Aquí irá el chatbot que responde preguntas sobre estos datos.</p>
          </aside>
        </div>
      </div>
    </>
  );
}
