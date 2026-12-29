import { useMemo, useState } from 'react';
import { Link2, Plus, RotateCcw, Unlink, UserPlus } from 'lucide-react';
import { useSessionStore } from '../store/useSessionStore';
import { getMedianGamesPlayed } from '../utils/matchmaking';
import { parsePlayerList } from '../utils/parser';
import type { PlayerStatus } from '../types';

export function RosterView() {
  const session = useSessionStore((s) => s.session)!;
  const addPlayer = useSessionStore((s) => s.addPlayer);
  const addBulkPlayers = useSessionStore((s) => s.addBulkPlayers);
  const setPlayerStatus = useSessionStore((s) => s.setPlayerStatus);
  const setPlayerTier = useSessionStore((s) => s.setPlayerTier);
  const pairPlayers = useSessionStore((s) => s.pairPlayers);
  const unpairPlayer = useSessionStore((s) => s.unpairPlayer);
  const updateSettings = useSessionStore((s) => s.updateSettings);
  const resetSession = useSessionStore((s) => s.resetSession);

  const [newName, setNewName] = useState('');
  const [joinMode, setJoinMode] = useState<'zero' | 'median'>('zero');
  const [showBulk, setShowBulk] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [pairingId, setPairingId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const medianGames = useMemo(() => getMedianGamesPlayed(session.players), [session.players]);
  const playersById = useMemo(
    () => new Map(session.players.map((p) => [p.id, p])),
    [session.players]
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addPlayer(newName, joinMode);
    setNewName('');
  };

  const handleBulkAdd = () => {
    const names = parsePlayerList(bulkText);
    if (names.length > 0) {
      addBulkPlayers(names, joinMode);
      setBulkText('');
      setShowBulk(false);
    }
  };

  const handlePairTap = (playerId: string) => {
    if (!pairingId) {
      setPairingId(playerId);
      return;
    }
    if (pairingId === playerId) {
      setPairingId(null);
      return;
    }
    pairPlayers(pairingId, playerId);
    setPairingId(null);
  };

  return (
    <div className="space-y-6 pb-24">
      {/* Add Player Plate */}
      <div className="border border-hairline bg-plate">
        <form onSubmit={handleAdd} className="flex border-b border-hairline-soft">
          <input
            type="text"
            aria-label="Add player name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Add player..."
            className="min-w-0 flex-1 bg-transparent px-3.5 py-3 text-sm font-medium text-ink placeholder:text-ink-muted/70 focus:bg-surface-input"
          />
          <button
            type="submit"
            disabled={!newName.trim()}
            className="stamp-press inline-flex h-11 shrink-0 items-center gap-1 border-l border-hairline bg-ink px-4 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-ink-inv disabled:opacity-35 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            Add
          </button>
        </form>

        <div className="flex items-center justify-between bg-surface-sub px-3 py-2">
          <div className="flex items-stretch divide-x divide-hairline border border-hairline bg-plate">
            <button
              type="button"
              onClick={() => setJoinMode('zero')}
              className={`min-h-[30px] px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] cursor-pointer ${
                joinMode === 'zero'
                  ? 'bg-ink text-ink-inv'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              0G
            </button>
            <button
              type="button"
              onClick={() => setJoinMode('median')}
              className={`min-h-[30px] px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] cursor-pointer ${
                joinMode === 'median'
                  ? 'bg-ink text-ink-inv'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Median ({medianGames}G)
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowBulk((v) => !v)}
            className={`inline-flex min-h-[30px] items-center gap-1 border px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] cursor-pointer ${
              showBulk
                ? 'border-ink bg-ink text-ink-inv'
                : 'border-hairline bg-plate text-ink hover:border-ink'
            }`}
          >
            <UserPlus className="h-3 w-3" strokeWidth={1.75} />
            Paste List
          </button>
        </div>

        <div className="drawer" data-open={showBulk}>
          <div className="drawer-inner">
            <div className="space-y-2 border-t border-hairline-soft p-3">
              <textarea
                aria-label="Paste player names"
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                rows={4}
                placeholder="Paste names (one per line)..."
                className="w-full resize-none border border-hairline bg-surface-input px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-ink focus:bg-plate"
              />
              <button
                type="button"
                disabled={!bulkText.trim()}
                onClick={handleBulkAdd}
                className="stamp-press h-10 w-full bg-team-b-btn font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-team-b-btn-ink disabled:opacity-35 cursor-pointer"
              >
                Import Names
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Pairing banner */}
      {pairingId && (
        <div className="flex items-center justify-between border border-seal-border bg-seal px-3.5 py-2.5 font-mono text-[11px] font-medium text-seal-ink">
          <span>
            Tap partner for <strong className="underline">{playersById.get(pairingId)?.name}</strong>
          </span>
          <button
            type="button"
            onClick={() => setPairingId(null)}
            className="border border-seal-border bg-plate px-2 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-seal-ink cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Player List */}
      <section>
        <div className="mb-3 flex items-center justify-between border-b border-ink pb-2">
          <h2 className="font-mono-label text-ink">
            Roster · {session.players.length}
          </h2>
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
            {session.players.filter((p) => p.status === 'active').length} active
          </span>
        </div>

        <div className="divide-y divide-hairline-soft border border-hairline bg-plate">
          {session.players.map((p) => {
            const partner = p.partnerId ? playersById.get(p.partnerId) : null;
            const isPairingSource = pairingId === p.id;

            return (
              <div
                key={p.id}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 ${
                  isPairingSource ? 'bg-seal/55' : p.status === 'left' ? 'opacity-50' : ''
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium text-ink">
                      {p.name}
                    </span>
                    <span className="font-mono text-[11px] font-medium tabular-nums text-ink-muted">
                      {p.gamesPlayed}G
                    </span>
                  </div>
                  {partner && (
                    <div className="mt-0.5 flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.08em] text-seal-ink">
                      <Link2 className="h-3 w-3" strokeWidth={1.75} />
                      {partner.name}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {session.settings.useSkillTiers && (
                    <button
                      type="button"
                      onClick={() => setPlayerTier(p.id, p.tier === 'A' ? 'B' : 'A')}
                      className={`flex h-8 w-8 items-center justify-center border font-mono text-[11px] font-semibold cursor-pointer ${
                        p.tier === 'A'
                          ? 'border-ink bg-ink text-ink-inv'
                          : 'border-hairline bg-paper text-ink'
                      }`}
                    >
                      {p.tier ?? 'B'}
                    </button>
                  )}

                  {partner ? (
                    <button
                      type="button"
                      onClick={() => unpairPlayer(p.id)}
                      className="flex h-8 w-8 items-center justify-center border border-seal-border bg-seal text-seal-ink hover:border-crit-border hover:bg-crit-bg hover:text-crit-ink cursor-pointer"
                      title="Unpair"
                      aria-label={`Unpair ${p.name}`}
                    >
                      <Unlink className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handlePairTap(p.id)}
                      className={`flex h-8 w-8 items-center justify-center border transition-colors duration-100 cursor-pointer ${
                        isPairingSource
                          ? 'border-team-b-btn bg-team-b-btn text-team-b-btn-ink'
                          : pairingId
                            ? 'border-seal-border bg-seal text-seal-ink'
                            : 'border-hairline-soft bg-paper text-ink-muted hover:border-ink hover:text-ink'
                      }`}
                      title="Pair"
                      aria-label={`Pair ${p.name}`}
                    >
                      <Link2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  )}

                  {/* Status Segmented Control */}
                  <div className="flex items-stretch divide-x divide-hairline border border-hairline bg-paper">
                    {(
                      [
                        { id: 'active', label: 'In' },
                        { id: 'rest', label: 'Rest' },
                        { id: 'left', label: 'Left' },
                      ] as Array<{ id: PlayerStatus; label: string }>
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setPlayerStatus(p.id, st.id)}
                        className={`min-h-[32px] min-w-[36px] px-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] transition-colors duration-100 cursor-pointer ${
                          p.status === st.id
                            ? st.id === 'active'
                              ? 'bg-ink text-ink-inv'
                              : st.id === 'rest'
                                ? 'bg-warn-bg text-warn-ink'
                                : 'bg-ink-muted text-ink-inv'
                            : 'text-ink-muted hover:text-ink'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Settings Toggles */}
      <section className="divide-y divide-hairline-soft border border-hairline bg-plate">
        <SettingRow
          label="Leaderboard charts"
          active={session.settings.showLeaderboardCharts ?? false}
          onToggle={() =>
            updateSettings({
              showLeaderboardCharts: !(session.settings.showLeaderboardCharts ?? false),
            })
          }
        />
        <SettingRow
          label="Record scores"
          active={session.settings.recordScores ?? true}
          onToggle={() =>
            updateSettings({ recordScores: !(session.settings.recordScores ?? true) })
          }
        />
        <div className="drawer" data-open={session.settings.recordScores ?? true}>
          <div className="drawer-inner divide-y divide-hairline-soft bg-surface-sub">
            <div className="flex items-center justify-between px-4 py-3">
              <span className="text-sm font-medium text-ink">Play to</span>
              <div className="flex items-stretch divide-x divide-hairline border border-hairline bg-plate">
                {[11, 15, 21].map((pts) => (
                  <button
                    key={pts}
                    type="button"
                    onClick={() => updateSettings({ targetScore: pts })}
                    className={`min-w-[40px] px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums cursor-pointer ${
                      (session.settings.targetScore ?? 11) === pts
                        ? 'bg-ink text-ink-inv'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {pts}
                  </button>
                ))}
              </div>
            </div>
            <SettingRow
              label="Win by 2"
              active={session.settings.winByTwo ?? true}
              onToggle={() =>
                updateSettings({ winByTwo: !(session.settings.winByTwo ?? true) })
              }
            />
          </div>
        </div>
        <SettingRow
          label="Auto-fill court"
          active={session.settings.autoFillFromOnDeck}
          onToggle={() =>
            updateSettings({ autoFillFromOnDeck: !session.settings.autoFillFromOnDeck })
          }
        />
        <SettingRow
          label="Skill tiers (A / B)"
          active={session.settings.useSkillTiers}
          onToggle={() => updateSettings({ useSkillTiers: !session.settings.useSkillTiers })}
        />
        <div className="flex items-center justify-between px-4 py-3">
          <span className="text-sm font-medium text-ink">On partner rest</span>
          <div className="flex items-stretch divide-x divide-hairline border border-hairline bg-paper">
            <button
              type="button"
              onClick={() => updateSettings({ pairHoldPolicy: 'hold' })}
              className={`px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] cursor-pointer ${
                session.settings.pairHoldPolicy === 'hold'
                  ? 'bg-ink text-ink-inv'
                  : 'text-ink-muted'
              }`}
            >
              Hold
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ pairHoldPolicy: 'break' })}
              className={`px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] cursor-pointer ${
                session.settings.pairHoldPolicy === 'break'
                  ? 'bg-ink text-ink-inv'
                  : 'text-ink-muted'
              }`}
            >
              Break
            </button>
          </div>
        </div>
      </section>

      {/* Reset Session */}
      <div>
        {confirmReset ? (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="h-11 border border-hairline bg-plate font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-ink cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={resetSession}
              className="h-11 bg-crit-ink font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-ink-inv cursor-pointer"
            >
              End &amp; Reset
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="flex h-11 w-full items-center justify-center gap-1.5 border border-hairline bg-plate font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-crit-ink transition-colors duration-100 hover:border-crit-border hover:bg-crit-bg cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            New Session
          </button>
        )}
      </div>
    </div>
  );
}

function SettingRow({
  label,
  active,
  onToggle,
}: {
  label: string;
  active: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex w-full items-center justify-between px-4 py-3 text-left cursor-pointer"
    >
      <span className="text-sm font-medium text-ink">{label}</span>
      <span
        className={`inline-flex h-7 min-w-[48px] items-center justify-center border font-mono text-[10px] font-medium uppercase tracking-[0.1em] transition-colors duration-100 ${
          active
            ? 'border-ink bg-ink text-ink-inv'
            : 'border-hairline bg-paper text-ink-muted'
        }`}
      >
        {active ? 'On' : 'Off'}
      </span>
    </button>
  );
}
