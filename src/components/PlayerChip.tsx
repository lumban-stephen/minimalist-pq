import { Link2 } from 'lucide-react';
import type { Player } from '../types';

interface PlayerChipProps {
  player: Player;
  team?: 'A' | 'B';
  selected?: boolean;
  isPairSelected?: boolean;
  partnerName?: string;
  showTier?: boolean;
  onTap: () => void;
  compact?: boolean;
}

export function PlayerChip({
  player,
  team,
  selected,
  isPairSelected,
  partnerName,
  showTier,
  onTap,
  compact = false,
}: PlayerChipProps) {
  const isLocked = Boolean(player.partnerId);

  const toneClass = selected
    ? 'border-ink bg-ink text-ink-inv'
    : isPairSelected
      ? 'border-seal-border bg-seal text-seal-ink'
      : team === 'A'
        ? 'border-hairline-soft bg-plate text-ink hover:border-ink'
        : team === 'B'
          ? 'border-seal-border/70 bg-seal-soft text-seal-ink hover:border-seal-border'
          : 'border-hairline-soft bg-plate text-ink hover:border-ink';

  return (
    <button
      type="button"
      onClick={onTap}
      className={`stamp-press flex w-full items-center justify-between gap-1.5 border px-2.5 text-left cursor-pointer select-none ${
        compact ? 'min-h-[38px] py-1.5' : 'min-h-[44px] py-2'
      } ${toneClass}`}
    >
      <span className="truncate text-[14px] font-medium leading-tight tracking-[-0.01em]">
        {player.name}
      </span>

      <span className="flex shrink-0 items-center gap-1">
        {showTier && player.tier && (
          <span
            className={`inline-flex h-4 w-4 items-center justify-center border font-mono text-[10px] font-semibold ${
              selected
                ? 'border-ink-inv/40 text-ink-inv'
                : player.tier === 'A'
                  ? 'border-ink bg-ink text-ink-inv'
                  : 'border-hairline bg-paper text-ink'
            }`}
          >
            {player.tier}
          </span>
        )}
        {isLocked && (
          <span
            title={partnerName ? `Paired with ${partnerName}` : 'Paired'}
            className="inline-flex items-center gap-0.5 border border-seal-border bg-seal px-1 py-0.5 font-mono text-[10px] font-semibold text-seal-ink"
          >
            <Link2 className="h-2.5 w-2.5" strokeWidth={2} />
          </span>
        )}
      </span>
    </button>
  );
}
