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
    ? 'border-[#16181A] bg-[#16181A] text-[#FCFCFB]'
    : isPairSelected
      ? 'border-[#1E2356] bg-[#DCDDF3] text-[#1E2356]'
      : team === 'A'
        ? 'border-[#DFDDDA] bg-[#FCFCFB] text-[#16181A] hover:border-[#16181A]'
        : team === 'B'
          ? 'border-[#B9BEE0] bg-[#ECEEF9] text-[#1E2356] hover:border-[#1E2356]'
          : 'border-[#DFDDDA] bg-[#FCFCFB] text-[#16181A] hover:border-[#16181A]';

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
                ? 'border-[#FCFCFB]/40 text-[#FCFCFB]'
                : player.tier === 'A'
                  ? 'border-[#16181A] bg-[#16181A] text-[#FCFCFB]'
                  : 'border-[#C9C7C4] bg-[#F5F4F6] text-[#16181A]'
            }`}
          >
            {player.tier}
          </span>
        )}
        {isLocked && (
          <span
            title={partnerName ? `Paired with ${partnerName}` : 'Paired'}
            className={`inline-flex items-center gap-0.5 px-1 py-0.5 font-mono text-[10px] font-semibold ${
              selected
                ? 'bg-[#DCDDF3] text-[#1E2356]'
                : 'border border-[#9DA2CF] bg-[#DCDDF3] text-[#1E2356]'
            }`}
          >
            <Link2 className="h-2.5 w-2.5" strokeWidth={2} />
          </span>
        )}
      </span>
    </button>
  );
}
