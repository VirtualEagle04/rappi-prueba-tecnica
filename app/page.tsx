import { Dashboard } from "@/features/dashboard/components/Dashboard";
import { SiteHeader } from "./_components/SiteHeader";

export default function Home() {
  return (
    <>
      <SiteHeader />
      {/* Gutter de la guía: clamp(1rem, 1.5vw, 1.5rem); 1.5rem entre secciones. */}
      <div className="mx-auto w-full max-w-[1600px] flex-1 px-[clamp(1rem,1.5vw,1.5rem)] py-6">
        <div className="mb-6">
          <h1 className="text-h1 font-bold text-black">Disponibilidad de tiendas</h1>
          <p className="mt-1 text-cap1 text-neutral-80">Tiendas visibles en la plataforma, medidas cada 10 segundos.</p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <main className="min-w-0">
            <Dashboard />
          </main>
          {/* top-22 deja espacio para el header fijo (64 px) más el margen. */}
          <aside className="h-fit rounded-card bg-neutral-10 p-5 lg:sticky lg:top-22">
            <h2 className="text-body font-bold text-black">Asistente de datos</h2>
            <p className="mt-1 text-cap1 text-neutral-80">Aquí irá el chatbot que responde preguntas sobre estos datos.</p>
          </aside>
        </div>
      </div>
    </>
  );
}
