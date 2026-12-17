import { ChatDock } from "@/features/chat/components/ChatDock";
import { Dashboard } from "@/features/dashboard/components/Dashboard";
import { SiteHeader } from "./_components/SiteHeader";

export default function Home() {
  return (
    <>
      <SiteHeader />
      {/* Gutter de la guía: clamp(1rem, 1.5vw, 1.5rem). pb-24 en móvil deja libre el botón flotante del chat. */}
      <div className="mx-auto grid w-full max-w-[1600px] flex-1 grid-cols-1 gap-6 px-[clamp(1rem,1.5vw,1.5rem)] pt-6 pb-24 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:pb-6">
        <main className="min-w-0">
          <div className="mb-6">
            <h1 className="text-h1 font-bold text-black">Disponibilidad de tiendas</h1>
            <p className="mt-1 text-cap1 text-neutral-80">Tiendas visibles en la plataforma, medidas cada 10 segundos.</p>
          </div>
          <Dashboard />
        </main>
        {/* En escritorio: panel lateral fijo bajo el header (top-22), a la altura del título. En móvil: hoja inferior. */}
        <ChatDock />
      </div>
    </>
  );
}
