import Image from "next/image";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b-2 border-brand bg-white">
      <div className="mx-auto flex h-14 w-full max-w-[1600px] items-center gap-3 px-4 sm:h-16 sm:gap-4 sm:px-6">
        <Image src="/brand/rappi-logo.svg" alt="Rappi" width={76} height={32} priority className="h-7 w-auto sm:h-8" />
        <span className="h-6 w-px bg-zinc-200" aria-hidden />
        <p className="text-base font-semibold text-zinc-900 sm:text-lg">Disponibilidad de tiendas</p>
        <p className="ml-auto hidden text-sm text-zinc-500 sm:block">Datos del 1 al 11 de febrero de 2026</p>
      </div>
    </header>
  );
}
