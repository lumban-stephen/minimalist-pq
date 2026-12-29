import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Clock,
  Link2,
  Lock,
  LockOpen,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  Unlink,
  X,
} from 'lucide-react';
import { useSessionStore } from '../store/useSessionStore';
import { buildWaitingQueue } from '../utils/matchmaking';
import { computeWinnerScore, formatElapsed, formatWaitShort } from '../utils/format';
import { PlayerChip } from './PlayerChip';
import type { Court, Match, Player } from '../types';

interface LiveViewProps {
  selectedPlayerId: string | null;
  onTapPlayer: (playerId: string) => void;
}

export function LiveView({ selectedPlayerId, onTapPlayer }: LiveViewProps) {
  const session = useSessionStore((s) => s.session)!;
  const addCourt = useSessionStore((s) => s.addCourt);
  const removeCourt = useSessionStore((s) => s.removeCourt);
  const fillEmptyCourt = useSessionStore((s) => s.fillEmptyCourt);
  const finishMatch = useSessionStore((s) => s.finishMatch);
  const assignOnDeckToCourt = useSessionStore((s) => s.assignOnDeckToCourt);
  const refreshOnDeck = useSessionStore((s) => s.refreshOnDeck);
  const toggleOnDeckLock = useSessionStore((s) => s.toggleOnDeckLock);
  const setPlayerStatus = useSessionStore((s) => s.setPlayerStatus);
  const unpairPlayer = useSessionStore((s) => s.unpairPlayer);

  const [now, setNow] = useState(() => Date.now());
  const [pendingWin, setPendingWin] = useState<{ courtId: number; winner: 'A' | 'B' } | null>(null);
  const [loserScoreInput, setLoserScoreInput] = useState('');
  const [scoreError, setScoreError] = useState('');

  const recordScores = session.settings.recordScores ?? true;
  const targetScore = session.settings.targetScore ?? 11;
  const winByTwo = session.settings.winByTwo ?? true;

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const playersById = useMemo(
    () => new Map(session.players.map((p) => [p.id, p])),
    [session.players]
  );

  const matchesById = useMemo(
    () => new Map(session.matches.map((m) => [m.id, m])),
    [session.matches]
  );

  const onDeckMatches = useMemo(
    () => session.matches.filter((m) => m.status === 'on_deck'),
    [session.matches]
  );

  const queueSlots = useMemo(
    () => buildWaitingQueue(session.players, session.matches, session.settings),
    [session.players, session.matches, session.settings]
  );

  const hasOpenCourt = session.courts.some((c) => !c.currentMatchId);
  const selectedPlayer = selectedPlayerId ? playersById.get(selectedPlayerId) : undefined;
  const selectedPartnerId = selectedPlayer?.partnerId ?? null;

  const isSelected = (id: string) => selectedPlayerId === id;
  const isPairSelected = (id: string) => Boolean(selectedPartnerId && selectedPartnerId === id);

  const handleWinTap = (court: Court, winner: 'A' | 'B') => {
    if (!recordScores) {
      finishMatch(court.id, winner);
      return;
    }
    setPendingWin({ courtId: court.id, winner });
    setLoserScoreInput('');
    setScoreError('');
  };

  const handleConfirmWin = (court: Court, winner: 'A' | 'B', skipScore: boolean) => {
    if (skipScore) {
      finishMatch(court.id, winner);
      setPendingWin(null);
      setLoserScoreInput('');
      setScoreError('');
      return;
    }

    const rawScore = loserScoreInput.trim();
    if (!/^\d+$/.test(rawScore) || Number(rawScore) > 99) {
      setScoreError('Enter a whole number from 0 to 99, or choose Skip.');
      return;
    }

    const loser = Number(rawScore);
    const winScore = computeWinnerScore(loser, targetScore, winByTwo);
    finishMatch(
      court.id,
      winner,
      winner === 'A' ? winScore : loser,
      winner === 'B' ? winScore : loser
    );
    setPendingWin(null);
    setLoserScoreInput('');
    setScoreError('');
  };

  const renderMatchTeams = (match: Match, compact = false) => {
    const teamA = match.teamA.map((id) => playersById.get(id)).filter(Boolean) as Player[];
    const teamB = match.teamB.map((id) => playersById.get(id)).filter(Boolean) as Player[];

    return (
      <div className="grid grid-cols-[1fr_auto_1fr] items-stretch">
        {/* Team A */}
        <div className={`flex flex-col gap-1.5 ${compact ? 'p-2' : 'p-2.5'}`}>
          {teamA.map((p) => (
            <PlayerChip
              key={p.id}
              player={p}
              team="A"
              compact={compact}
              selected={isSelected(p.id)}
              isPairSelected={isPairSelected(p.id)}
              partnerName={p.partnerId ? playersById.get(p.partnerId)?.name : undefined}
              showTier={session.settings.useSkillTiers}
              onTap={() => onTapPlayer(p.id)}
            />
          ))}
        </div>

        <div className="flex flex-col items-center justify-center border-x border-hairline-soft px-1.5">
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-ink-muted">
            vs
          </span>
        </div>

        {/* Team B */}
        <div className={`flex flex-col gap-1.5 bg-seal-soft/50 ${compact ? 'p-2' : 'p-2.5'}`}>
          {teamB.map((p) => (
            <PlayerChip
              key={p.id}
              player={p}
              team="B"
              compact={compact}
              selected={isSelected(p.id)}
              isPairSelected={isPairSelected(p.id)}
              partnerName={p.partnerId ? playersById.get(p.partnerId)?.name : undefined}
              showTier={session.settings.useSkillTiers}
              onTap={() => onTapPlayer(p.id)}
            />
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8 pb-28">
      {/* ACTIVE COURTS */}
      <section>
        <div className="mb-3 flex items-center justify-between border-b border-ink pb-2">
          <h2 className="font-mono-label text-ink">
            Courts · {session.courts.length}
          </h2>
          <button
            type="button"
            onClick={addCourt}
            className="stamp-press inline-flex h-8 items-center gap-1 bg-ink px-3 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-ink-inv hover:opacity-90 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            Court
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {session.courts.map((court, courtIdx) => {
            const match = court.currentMatchId ? matchesById.get(court.currentMatchId) : undefined;
            const staggerStyle = { animationDelay: `${Math.min(courtIdx * 35, 175)}ms` };
            const elapsedMs = match?.startedAt ? now - match.startedAt : 0;
            const elapsedMins = Math.floor(elapsedMs / 60000);
            const timerTone =
              elapsedMins >= 20
                ? 'border-crit-border bg-crit-bg text-crit-ink'
                : elapsedMins >= 15
                  ? 'border-warn-border bg-warn-bg text-warn-ink'
                  : 'border-hairline-soft bg-paper text-ink';

            if (!match) {
              return (
                <div
                  key={court.id}
                  style={staggerStyle}
                  className="plate-enter flex items-center justify-between border border-dashed border-hairline-dashed bg-plate/60 px-4 py-4"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
                      {court.label}
                    </span>
                    <span className="border border-hairline-soft bg-paper px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-ink-muted">
                      Open
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => fillEmptyCourt(court.id)}
                      className="stamp-press inline-flex h-9 items-center gap-1.5 bg-team-b-btn px-3.5 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-team-b-btn-ink hover:opacity-90 cursor-pointer"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      Fill
                    </button>
                    {session.courts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeCourt(court.id)}
                        className="flex h-9 w-9 items-center justify-center border border-hairline bg-plate text-ink-muted transition-colors duration-100 hover:border-crit-border hover:text-crit-ink cursor-pointer"
                        aria-label={`Remove ${court.label}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    )}
                  </div>
                </div>
              );
            }

            const isPending = pendingWin?.courtId === court.id;
            const pendingWinner = isPending ? pendingWin.winner : null;
            const parsedLoserPreview =
              isPending &&
              /^\d+$/.test(loserScoreInput.trim()) &&
              Number(loserScoreInput) <= 99
                ? Number(loserScoreInput)
                : null;
            const computedWinPreview =
              parsedLoserPreview !== null
                ? computeWinnerScore(parsedLoserPreview, targetScore, winByTwo)
                : null;

            return (
              <article
                key={court.id}
                style={staggerStyle}
                className="plate-enter reg-plate border border-hairline bg-plate"
              >
                {/* Court Header */}
                <div className="flex items-center justify-between border-b border-hairline-soft bg-surface-sub px-3 py-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
                      {court.label}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums ${timerTone}`}
                    >
                      <Clock className="h-3 w-3" strokeWidth={1.75} />
                      {formatElapsed(match.startedAt, now)}
                    </span>
                  </div>

                  {session.courts.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeCourt(court.id)}
                      className="flex h-8 w-8 items-center justify-center border border-transparent text-ink-muted transition-colors duration-100 hover:border-crit-border hover:text-crit-ink cursor-pointer"
                      aria-label={`Remove ${court.label}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  )}
                </div>

                {/* Match content is replaced by score entry to avoid repeating player names. */}
                {isPending && pendingWinner ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleConfirmWin(court, pendingWinner, false);
                    }}
                    className="view-enter space-y-3 border-t border-hairline bg-surface-sub p-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <label
                        htmlFor={`loser-score-${court.id}`}
                        className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-ink"
                      >
                        Loser score
                      </label>
                      {computedWinPreview !== null && (
                        <span className="font-mono text-xs font-semibold tabular-nums text-ink-muted">
                          Winner score · {computedWinPreview}
                        </span>
                      )}
                    </div>

                    <input
                      id={`loser-score-${court.id}`}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={99}
                      step={1}
                      autoFocus
                      placeholder="0"
                      value={loserScoreInput}
                      onChange={(e) => {
                        setLoserScoreInput(e.target.value);
                        setScoreError('');
                      }}
                      aria-label="Loser score"
                      className="h-16 w-full border border-hairline bg-plate px-4 text-center font-mono text-3xl font-semibold tabular-nums text-ink focus:border-ink"
                    />

                    {scoreError && (
                      <p role="alert" className="text-xs font-medium text-crit-ink">
                        {scoreError}
                      </p>
                    )}

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPendingWin(null);
                          setLoserScoreInput('');
                          setScoreError('');
                        }}
                        className="flex h-10 items-center gap-1.5 border border-hairline bg-plate px-3 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-ink-muted hover:border-ink hover:text-ink cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Cancel
                      </button>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleConfirmWin(court, pendingWinner, true)}
                          className="stamp-press h-10 border border-hairline bg-plate px-3 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-ink-muted hover:border-ink hover:text-ink cursor-pointer"
                        >
                          Skip
                        </button>
                        <button
                          type="submit"
                          className={`stamp-press h-10 px-4 font-mono text-[10px] font-medium uppercase tracking-[0.1em] cursor-pointer ${
                            pendingWinner === 'A'
                              ? 'bg-ink text-ink-inv hover:opacity-90'
                              : 'bg-team-b-btn text-team-b-btn-ink hover:opacity-90'
                          }`}
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  </form>
                ) : (
                  <>
                    {renderMatchTeams(match)}
                    <div className="grid grid-cols-2 divide-x divide-plate border-t border-hairline">
                      <button
                        type="button"
                        onClick={() => handleWinTap(court, 'A')}
                        className="stamp-press flex h-11 items-center justify-center bg-ink font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-ink-inv hover:opacity-90 cursor-pointer"
                      >
                        A Won
                      </button>
                      <button
                        type="button"
                        onClick={() => handleWinTap(court, 'B')}
                        className="stamp-press flex h-11 items-center justify-center bg-team-b-btn font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-team-b-btn-ink hover:opacity-90 cursor-pointer"
                      >
                        B Won
                      </button>
                    </div>
                  </>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* ON DECK */}
      <section>
        <div className="mb-3 flex items-center justify-between border-b border-ink pb-2">
          <h2 className="font-mono-label text-ink">
            On Deck · {onDeckMatches.length}
          </h2>
          {onDeckMatches.length > 0 && (
            <button
              type="button"
              onClick={() => refreshOnDeck()}
              className="stamp-press inline-flex h-8 items-center gap-1 border border-hairline bg-plate px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-ink hover:border-ink cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" strokeWidth={1.75} />
              Shuffle
            </button>
          )}
        </div>

        {onDeckMatches.length === 0 ? (
          <div className="border border-dashed border-hairline bg-plate/60 px-4 py-5 text-center font-mono text-[11px] uppercase tracking-[0.1em] text-ink-muted">
            Need 4 waiting players
          </div>
        ) : (
          <div className="space-y-3">
            {onDeckMatches.map((match, idx) => (
              <div
                key={match.id}
                className={`border bg-plate transition-colors duration-100 ${
                  match.locked ? 'border-warn-border' : 'border-hairline'
                }`}
              >
                <div
                  className={`flex items-center justify-between border-b px-3 py-2 ${
                    match.locked
                      ? 'border-warn-border/40 bg-warn-bg'
                      : 'border-hairline-soft bg-surface-sub'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-ink">
                      Next {idx + 1}
                    </span>
                    {match.locked && (
                      <span className="border border-warn-border bg-plate px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-warn-ink">
                        Locked
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleOnDeckLock(match.id)}
                      className={`flex h-8 w-8 items-center justify-center border transition-colors duration-100 cursor-pointer ${
                        match.locked
                          ? 'border-warn-border bg-plate text-warn-ink'
                          : 'border-hairline bg-plate text-ink-muted hover:border-ink hover:text-ink'
                      }`}
                      title={match.locked ? 'Unlock' : 'Lock staging'}
                      aria-label={match.locked ? 'Unlock staging' : 'Lock staging'}
                    >
                      {match.locked ? (
                        <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                      ) : (
                        <LockOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
                      )}
                    </button>
                    {!match.locked && (
                      <button
                        type="button"
                        onClick={() => refreshOnDeck(match.id)}
                        className="flex h-8 w-8 items-center justify-center border border-hairline bg-plate text-ink-muted transition-colors duration-100 hover:border-ink hover:text-ink cursor-pointer"
                        title="Shuffle match"
                        aria-label="Shuffle match"
                      >
                        <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!hasOpenCourt}
                      onClick={() => assignOnDeckToCourt(match.id)}
                      className="stamp-press inline-flex h-8 items-center gap-1 bg-team-b-btn px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-team-b-btn-ink hover:opacity-90 disabled:opacity-30 cursor-pointer"
                    >
                      Assign
                      <ArrowUpRight className="h-3 w-3" strokeWidth={2} />
                    </button>
                  </div>
                </div>

                {renderMatchTeams(match, true)}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* WAITING QUEUE */}
      <section>
        <div className="mb-3 flex items-center justify-between border-b border-ink pb-2">
          <h2 className="font-mono-label text-ink">
            Waiting · {queueSlots.reduce((n, s) => n + s.playerIds.length, 0)}
          </h2>
        </div>

        {queueSlots.length === 0 ? (
          <div className="border border-dashed border-hairline bg-plate/60 px-4 py-5 text-center font-mono text-[11px] uppercase tracking-[0.1em] text-ink-muted">
            Everyone is assigned
          </div>
        ) : (
          <div className="divide-y divide-hairline-soft border border-hairline bg-plate">
            {queueSlots.map((slot, idx) => {
              const members = slot.playerIds
                .map((id) => playersById.get(id))
                .filter(Boolean) as Player[];
              const anyRest = members.some((p) => p.status === 'rest');
              const isHeldPair = slot.isHeld;
              const waitLabel = formatWaitShort(slot.waitSince, now);

              if (slot.isPair && members.length === 2) {
                return (
                  <div
                    key={slot.id}
                    className={`p-2 transition-colors ${
                      isHeldPair ? 'bg-paper opacity-75' : 'bg-seal/45'
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between px-0.5">
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-seal-ink">
                        <Link2 className="h-3 w-3" strokeWidth={2} />
                        {isHeldPair ? 'Held Pair' : `Pair · ${idx + 1}`}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-medium tabular-nums text-ink-muted">
                          {Math.round(slot.priorityGames)}G · {waitLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => unpairPlayer(members[0].id)}
                          className="inline-flex items-center gap-1 border border-seal-border bg-plate px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-seal-ink hover:border-crit-border hover:text-crit-ink cursor-pointer"
                          title="Break pair"
                        >
                          <Unlink className="h-2.5 w-2.5" strokeWidth={1.75} />
                          Break
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      {members.map((p) => (
                        <div key={p.id} className="flex items-center gap-1">
                          <div className="min-w-0 flex-1">
                            <PlayerChip
                              player={p}
                              compact
                              selected={isSelected(p.id)}
                              isPairSelected={isPairSelected(p.id)}
                              partnerName={members.find((m) => m.id !== p.id)?.name}
                              showTier={session.settings.useSkillTiers}
                              onTap={() => onTapPlayer(p.id)}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setPlayerStatus(p.id, p.status === 'rest' ? 'active' : 'rest')
                            }
                            className={`flex h-9 w-9 shrink-0 items-center justify-center border transition-colors duration-100 cursor-pointer ${
                              p.status === 'rest'
                                ? 'border-warn-border bg-warn-bg text-warn-ink'
                                : 'border-hairline-soft bg-plate text-ink-muted hover:border-ink hover:text-ink'
                            }`}
                            title={p.status === 'rest' ? 'Resume' : 'Rest'}
                            aria-label={p.status === 'rest' ? `Resume ${p.name}` : `Rest ${p.name}`}
                          >
                            {p.status === 'rest' ? (
                              <Play className="h-3.5 w-3.5 fill-current" />
                            ) : (
                              <Pause className="h-3.5 w-3.5" strokeWidth={1.75} />
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              }

              const p = members[0];
              if (!p) return null;

              return (
                <div
                  key={slot.id}
                  className={`flex items-center gap-2 px-2.5 py-2 ${
                    anyRest ? 'bg-paper opacity-70' : 'bg-plate'
                  }`}
                >
                  <span className="w-5 shrink-0 text-center font-mono text-[11px] font-medium tabular-nums text-ink-muted">
                    {anyRest ? '—' : idx + 1}
                  </span>

                  <div className="min-w-0 flex-1">
                    <PlayerChip
                      player={p}
                      compact
                      selected={isSelected(p.id)}
                      isPairSelected={isPairSelected(p.id)}
                      showTier={session.settings.useSkillTiers}
                      onTap={() => onTapPlayer(p.id)}
                    />
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-ink">
                      {p.gamesPlayed}G
                    </span>
                    <span className="w-8 text-right font-mono text-[11px] tabular-nums text-ink-muted">
                      {waitLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPlayerStatus(p.id, p.status === 'rest' ? 'active' : 'rest')
                      }
                      className={`flex h-9 w-9 items-center justify-center border transition-colors duration-100 cursor-pointer ${
                        p.status === 'rest'
                          ? 'border-warn-border bg-warn-bg text-warn-ink'
                          : 'border-hairline-soft bg-paper text-ink-muted hover:border-ink hover:text-ink'
                      }`}
                      title={p.status === 'rest' ? 'Resume' : 'Rest'}
                      aria-label={p.status === 'rest' ? `Resume ${p.name}` : `Rest ${p.name}`}
                    >
                      {p.status === 'rest' ? (
                        <Play className="h-3.5 w-3.5 fill-current" />
                      ) : (
                        <Pause className="h-3.5 w-3.5" strokeWidth={1.75} />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
