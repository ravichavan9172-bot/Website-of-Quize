interface BrandMarkProps {
  subtitle?: string;
  size?: 'sm' | 'md' | 'hero';
  textClassName?: string;
  subtitleClassName?: string;
}

export function BrandMark({
  subtitle,
  size = 'md',
  textClassName = 'text-white',
  subtitleClassName = 'text-cyan-200',
}: BrandMarkProps) {
  const isHero = size === 'hero';
  const frameSize = isHero
    ? 'h-16 w-16 sm:h-20 sm:w-20 rounded-2xl border-2 border-amber-300 shadow-[0_0_26px_rgba(251,146,60,0.55),0_8px_24px_rgba(0,0,0,0.65)]'
    : size === 'sm'
      ? 'h-9 w-9 rounded-xl border border-amber-400/70 shadow-[0_0_16px_rgba(251,146,60,0.32)]'
      : 'h-10 w-10 sm:h-11 sm:w-11 rounded-xl border border-amber-400/70 shadow-[0_0_16px_rgba(251,146,60,0.32)]';
  const titleSize = isHero
    ? 'text-2xl sm:text-5xl font-extrabold tracking-tight [text-shadow:0_0_8px_rgba(0,0,0,0.95),0_2px_16px_rgba(0,12,38,0.95),0_4px_24px_rgba(0,0,0,0.85)] sm:whitespace-nowrap'
    : size === 'sm'
      ? 'text-base font-bold whitespace-nowrap drop-shadow-[0_2px_10px_rgba(0,18,56,0.75)]'
      : 'text-lg sm:text-[19px] font-bold whitespace-nowrap drop-shadow-[0_2px_10px_rgba(0,18,56,0.75)]';
  const gapSize = isHero ? 'gap-4 sm:gap-5' : 'gap-3';

  return (
    <div className={`flex items-center ${gapSize}`}>
      <div className={`${frameSize} shrink-0 overflow-hidden bg-[#0b1320]`}>
        <img
          src="/src/assets/images/swami_vivekananda_icon_1798476709376.jpg"
          alt="Swami Vivekananda"
          className="h-full w-full scale-[1.15] object-cover object-top select-none"
          draggable={false}
        />
      </div>
      <div className="min-w-0 leading-tight">
        <span className={`block font-display tracking-tight ${titleSize} ${textClassName}`}>
          Swami Vivekanand Quiz
        </span>
        {subtitle && (
          <p className={`mt-0.5 truncate text-xs ${subtitleClassName}`}>{subtitle}</p>
        )}
      </div>
    </div>
  );
}
