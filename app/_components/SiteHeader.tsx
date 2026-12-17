import Image from "next/image";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b-2 border-brand bg-white">
      <div className="mx-auto flex h-14 w-full max-w-[1600px] items-center gap-3 px-[clamp(1rem,1.5vw,1.5rem)] sm:h-16 sm:gap-4">
        <Image src="/brand/rappi-logo.svg" alt="Rappi" width={76} height={32} priority className="h-7 w-auto sm:h-8" />
        <span className="h-6 w-px bg-neutral-30" aria-hidden />
        <p className="text-cap1 font-bold text-black sm:text-body">Monitor de tiendas</p>
        {/* Pastilla neutral-10 como el selector de dirección del header de Rappi. */}
        <p className="ml-auto hidden items-center gap-2 rounded-full bg-neutral-10 px-4 py-2 text-cap1 font-medium text-neutral-80 sm:flex">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <rect x="3" y="5" width="18" height="16" rx="3" />
            <path d="M3 10h18M8 3v4M16 3v4" />
          </svg>
          1 al 11 de febrero de 2026
        </p>
      </div>
    </header>
  );
}
