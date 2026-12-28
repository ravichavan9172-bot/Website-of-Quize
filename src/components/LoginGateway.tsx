import { GraduationCap, TerminalSquare } from 'lucide-react';
import type { UserRole } from '../types/portal';
import { BrandMark } from './BrandMark';

interface LoginGatewayProps {
  onSelectRole: (role: UserRole) => void;
}

export function LoginGateway({ onSelectRole }: LoginGatewayProps) {
  return (
    <main className="relative z-10 flex min-h-screen flex-col items-center justify-center px-5 py-12">
      {/* Centered large hero brand mark positioned at the top */}
      <header className="fixed inset-x-0 top-6 z-20 flex justify-center px-4 sm:top-10">
        <BrandMark size="hero" />
      </header>

      {/* Frosted glassmorphism square portal cards styled after the reference */}
      <div
        className="grid w-full max-w-[590px] grid-cols-1 gap-6 pt-12 sm:grid-cols-2 sm:gap-8 sm:pt-14"
        role="group"
        aria-label="Portal login options"
      >
        <button
          type="button"
          onClick={() => onSelectRole('admin')}
          className="group relative flex min-h-[246px] flex-col items-center justify-between overflow-hidden rounded-[30px] border border-white/50 bg-white/[0.12] px-7 py-7 text-center backdrop-blur-md shadow-[0_24px_48px_rgba(20,34,44,0.34),inset_0_2px_14px_rgba(255,255,255,0.52),inset_0_-10px_28px_rgba(255,255,255,0.28)] transition duration-250 hover:-translate-y-1 hover:border-white/80 hover:bg-white/[0.17] hover:shadow-[0_28px_56px_rgba(20,34,44,0.42),inset_0_2px_18px_rgba(255,255,255,0.68),inset_0_-12px_32px_rgba(255,255,255,0.36)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white active:scale-[0.985] sm:min-h-[272px]"
        >
          {/* Soft upper glass sheen */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/22 via-white/[0.06] to-transparent"
          />

          {/* Frosted circular icon medallion */}
          <span className="relative flex h-[74px] w-[74px] items-center justify-center rounded-full border-2 border-white/70 bg-white/20 shadow-[0_8px_20px_rgba(26,42,54,0.22),inset_0_1px_6px_rgba(255,255,255,0.55)] transition duration-250 group-hover:scale-105 group-hover:bg-white/28">
            <TerminalSquare
              className="h-9 w-9 text-white drop-shadow-[0_2px_6px_rgba(20,34,44,0.35)]"
              strokeWidth={2}
              aria-hidden="true"
            />
          </span>

          {/* Underlined heading matching reference card layout */}
          <span className="relative flex flex-col items-center">
            <span className="font-display text-2xl font-bold tracking-[0.03em] text-white drop-shadow-[0_1px_6px_rgba(20,34,44,0.32)]">
              ADMIN
            </span>
            <span
              aria-hidden="true"
              className="mt-2 h-[2px] w-14 rounded-full bg-white/75"
            />
          </span>

          {/* Signature crisp white pill button */}
          <span className="relative inline-flex w-full max-w-[168px] items-center justify-center rounded-full bg-white px-6 py-2.5 font-display text-sm font-bold tracking-[0.06em] text-[#3d505d] shadow-[0_6px_18px_rgba(20,34,44,0.22)] transition duration-200 group-hover:bg-[#f7fafc] group-hover:shadow-[0_8px_22px_rgba(20,34,44,0.3)]">
            LOGIN
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectRole('student')}
          className="group relative flex min-h-[246px] flex-col items-center justify-between overflow-hidden rounded-[30px] border border-white/50 bg-white/[0.12] px-7 py-7 text-center backdrop-blur-md shadow-[0_24px_48px_rgba(20,34,44,0.34),inset_0_2px_14px_rgba(255,255,255,0.52),inset_0_-10px_28px_rgba(255,255,255,0.28)] transition duration-250 hover:-translate-y-1 hover:border-white/80 hover:bg-white/[0.17] hover:shadow-[0_28px_56px_rgba(20,34,44,0.42),inset_0_2px_18px_rgba(255,255,255,0.68),inset_0_-12px_32px_rgba(255,255,255,0.36)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white active:scale-[0.985] sm:min-h-[272px]"
        >
          {/* Soft upper glass sheen */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/22 via-white/[0.06] to-transparent"
          />

          {/* Frosted circular icon medallion */}
          <span className="relative flex h-[74px] w-[74px] items-center justify-center rounded-full border-2 border-white/70 bg-white/20 shadow-[0_8px_20px_rgba(26,42,54,0.22),inset_0_1px_6px_rgba(255,255,255,0.55)] transition duration-250 group-hover:scale-105 group-hover:bg-white/28">
            <GraduationCap
              className="h-9 w-9 text-white drop-shadow-[0_2px_6px_rgba(20,34,44,0.35)]"
              strokeWidth={2}
              aria-hidden="true"
            />
          </span>

          {/* Underlined heading matching reference card layout */}
          <span className="relative flex flex-col items-center">
            <span className="whitespace-nowrap font-display text-2xl font-bold tracking-[0.02em] text-white drop-shadow-[0_1px_6px_rgba(20,34,44,0.32)]">
              EXAM PORTAL
            </span>
            <span
              aria-hidden="true"
              className="mt-2 h-[2px] w-14 rounded-full bg-white/75"
            />
          </span>

          {/* Signature crisp white pill button */}
          <span className="relative inline-flex w-full max-w-[168px] items-center justify-center rounded-full bg-white px-6 py-2.5 font-display text-sm font-bold tracking-[0.06em] text-[#3d505d] shadow-[0_6px_18px_rgba(20,34,44,0.22)] transition duration-200 group-hover:bg-[#f7fafc] group-hover:shadow-[0_8px_22px_rgba(20,34,44,0.3)]">
            LOGIN
          </span>
        </button>
      </div>
    </main>
  );
}
