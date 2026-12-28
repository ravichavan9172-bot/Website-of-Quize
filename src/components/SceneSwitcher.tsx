import { useEffect, useRef, useState } from 'react';
import { Check, Pause, Play } from 'lucide-react';
import { SCENE_OPTIONS } from '../data/seedData';
import type { MotionSpeed, SceneId, ScenePreferences } from '../types/portal';

interface SceneSwitcherProps {
  preferences: ScenePreferences;
  onChange: (next: ScenePreferences) => void;
}

const SPEED_OPTIONS: Array<{ value: MotionSpeed; label: string }> = [
  { value: 'calm', label: 'Calm' },
  { value: 'live', label: 'Live' },
  { value: 'turbo', label: 'Fast' },
];

export function SceneSwitcher({ preferences, onChange }: SceneSwitcherProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const selectScene = (sceneId: SceneId) => {
    onChange({ ...preferences, sceneId });
  };

  const selectSpeed = (speed: MotionSpeed) => {
    onChange({ ...preferences, speed, paused: false });
  };

  const togglePaused = () => {
    onChange({ ...preferences, paused: !preferences.paused });
  };

  return (
    <div
      ref={containerRef}
      className="fixed bottom-4 right-5 z-40 flex flex-col items-end sm:bottom-6 sm:right-6"
    >
      {open && (
        <div
          role="dialog"
          aria-label="Live background scene settings"
          className="animate-modal-enter mb-3 w-[300px] max-w-[calc(100vw-2.5rem)] rounded-2xl border border-cyan-400/25 bg-[#061329]/92 p-4 shadow-2xl shadow-black/50 backdrop-blur-xl"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold tracking-wide text-white">
              Live Background
            </h2>
            <button
              type="button"
              onClick={togglePaused}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/70 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:border-cyan-400/50 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              {preferences.paused ? (
                <>
                  <Play className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Resume</span>
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5 text-cyan-300" />
                  <span>Pause</span>
                </>
              )}
            </button>
          </div>

          <div className="space-y-1.5" role="radiogroup" aria-label="Background scene">
            {SCENE_OPTIONS.map((option) => {
              const active = preferences.sceneId === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => selectScene(option.id)}
                  className={`flex w-full items-start justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    active
                      ? 'border-cyan-400/60 bg-cyan-500/12 text-white'
                      : 'border-transparent bg-slate-900/45 text-slate-300 hover:border-slate-700 hover:bg-slate-800/60 hover:text-white'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: option.accentHex }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{option.name}</span>
                    </div>
                    <p className="mt-0.5 text-xs leading-snug text-slate-400">
                      {option.description}
                    </p>
                  </div>
                  {active && <Check className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />}
                </button>
              );
            })}
          </div>

          <div className="mt-3.5 border-t border-slate-800/90 pt-3">
            <span className="mb-2 block text-xs font-medium text-slate-400">
              Motion speed
            </span>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-950/70 p-1">
              {SPEED_OPTIONS.map((opt) => {
                const active = !preferences.paused && preferences.speed === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => selectSpeed(opt.value)}
                    className={`whitespace-nowrap rounded-md px-2 py-1.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-1 ${
                      active
                        ? 'bg-cyan-500/20 text-cyan-200'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Scene trigger button matching reference placement and styling */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Open Scene switcher"
        className="ml-auto inline-flex min-h-[44px] items-center gap-2.5 rounded-2xl border border-cyan-300/20 bg-[#051a3c]/88 px-4 py-2.5 font-display text-sm font-semibold tracking-wide text-white shadow-[0_8px_28px_rgba(0,10,36,0.55)] backdrop-blur-md transition duration-200 hover:border-cyan-300/50 hover:bg-[#072452]/95 focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.98]"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 18 18"
          fill="none"
          aria-hidden="true"
          className="text-cyan-400"
        >
          <rect x="1.5" y="1.5" width="3.5" height="3.5" rx="0.8" fill="currentColor" />
          <rect x="7.25" y="1.5" width="3.5" height="3.5" rx="0.8" fill="currentColor" />
          <rect x="13" y="1.5" width="3.5" height="3.5" rx="0.8" fill="currentColor" />
          <rect x="1.5" y="7.25" width="3.5" height="3.5" rx="0.8" fill="currentColor" />
          <rect x="7.25" y="7.25" width="3.5" height="3.5" rx="0.8" fill="currentColor" />
          <rect x="13" y="7.25" width="3.5" height="3.5" rx="0.8" fill="currentColor" />
          <rect x="1.5" y="13" width="3.5" height="3.5" rx="0.8" fill="currentColor" />
          <rect x="7.25" y="13" width="3.5" height="3.5" rx="0.8" fill="currentColor" />
          <rect x="13" y="13" width="3.5" height="3.5" rx="0.8" fill="currentColor" />
        </svg>
        <span className="whitespace-nowrap">Scene</span>
      </button>
    </div>
  );
}
