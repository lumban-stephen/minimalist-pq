import { useEffect, useRef, useState } from 'react';
import { THEME_LIST, type Theme } from '../utils/theme';

interface ThemeOrbPickerProps {
  theme: Theme;
  onSelectTheme: (theme: Theme) => void;
  size?: 'sm' | 'md';
}

// Two concentric quarter-circle arcs keep the eight choices separated.
const ORBS_PER_RING = 4;
const INNER_ARC_RADIUS = 88;
const OUTER_ARC_RADIUS = 160;
const START_ANGLE_DEG = 180; // straight left
const END_ANGLE_DEG = 90; // straight down

export function ThemeOrbPicker({
  theme,
  onSelectTheme,
  size = 'md',
}: ThemeOrbPickerProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const activeMeta = THEME_LIST.find((t) => t.id === theme) ?? THEME_LIST[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handlePick = (next: Theme, buttonEl: HTMLButtonElement) => {
    setOpen(false);
    if (next === theme) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };

    if (!prefersReduced && typeof doc.startViewTransition === 'function') {
      const rect = buttonEl.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      document.documentElement.style.setProperty('--reveal-x', `${x}px`);
      document.documentElement.style.setProperty('--reveal-y', `${y}px`);
      document.documentElement.style.setProperty('--reveal-r', `${endRadius}px`);

      doc.startViewTransition(() => {
        onSelectTheme(next);
      });
    } else {
      onSelectTheme(next);
    }
  };

  const triggerSize = size === 'sm' ? 'h-9 w-9' : 'h-10 w-10';

  return (
    <div ref={rootRef} className="relative z-50 shrink-0">
      {/* Subtle click-away veil while radial menu is open */}
      {open && (
        <div
          aria-hidden="true"
          className="theme-orb-backdrop fixed inset-0 z-40"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Radial Theme Orbs */}
      <div
        className="pointer-events-none absolute right-0 top-0 z-50 h-full w-full"
        role="menu"
        aria-label="Color themes"
        aria-hidden={!open}
      >
        {THEME_LIST.map((item, idx) => {
          const ringIndex = Math.floor(idx / ORBS_PER_RING);
          const positionInRing = idx % ORBS_PER_RING;
          const step = (START_ANGLE_DEG - END_ANGLE_DEG) / (ORBS_PER_RING - 1);
          const angleRad = ((START_ANGLE_DEG - positionInRing * step) * Math.PI) / 180;
          const radius = ringIndex === 0 ? INNER_ARC_RADIUS : OUTER_ARC_RADIUS;
          const tx = Math.round(Math.cos(angleRad) * radius);
          const ty = Math.round(Math.sin(angleRad) * radius);
          const isActive = item.id === theme;

          return (
            <button
              key={item.id}
              type="button"
              role="menuitemradio"
              aria-checked={isActive}
              aria-label={`Theme: ${item.label}`}
              title={item.label}
              tabIndex={open ? 0 : -1}
              onClick={(e) => handlePick(item.id, e.currentTarget)}
              className={`theme-orb absolute right-0 top-0 flex h-8 w-8 items-center justify-center rounded-full border cursor-pointer ${
                open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
              } ${isActive ? 'ring-2 ring-ink ring-offset-2 ring-offset-paper' : ''}`}
              style={{
                borderColor: item.swatchInk,
                background: `linear-gradient(135deg, ${item.swatchBg} 50%, ${item.swatchSeal} 50%)`,
                transform: open ? `translate(${tx}px, ${ty}px) scale(1)` : 'translate(0px, 0px) scale(0.35)',
                transitionDelay: open ? `${idx * 28}ms` : `${(THEME_LIST.length - 1 - idx) * 18}ms`,
              }}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: item.swatchInk }}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>

      {/* Trigger Circle */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Change color theme (current: ${activeMeta.label})`}
        title={`Theme: ${activeMeta.label}`}
        className={`stamp-press stamp-press-icon relative z-50 flex ${triggerSize} items-center justify-center rounded-full border border-hairline bg-plate hover:border-ink cursor-pointer`}
      >
        <span
          className={`flex h-5 w-5 items-center justify-center rounded-full border transition-transform duration-200 ${
            open ? 'scale-90 rotate-45' : 'scale-100 rotate-0'
          }`}
          style={{
            borderColor: activeMeta.swatchInk,
            background: `linear-gradient(135deg, ${activeMeta.swatchBg} 50%, ${activeMeta.swatchSeal} 50%)`,
          }}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: activeMeta.swatchInk }}
          />
        </span>
      </button>
    </div>
  );
}
