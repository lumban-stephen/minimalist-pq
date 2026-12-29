import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Clock,
  Hash,
  Link2,
  Lock,
  LockOpen,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  Unlink,
} from 'lucide-react';
import { useSessionStore } from '../store/useSessionStore';
import { buildWaitingQueue } from '../utils/matchmaking';
import { formatElapsed, formatWaitShort } from '../utils/format';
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
  const [openScoreCourt, setOpenScoreCourt] = useState<number | null>(null);
  const [scoreInputs, setScoreInputs] = useState<Record<number, { a: string; b: string }>>({});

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

  const handleFinish = (court: Court, winner: 'A' | 'B') => {
    const raw = scoreInputs[court.id];
    const parsedA = raw?.a !== undefined && raw.a.trim() !== '' ? Number(raw.a) : undefined;
    const parsedB = raw?.b !== undefined && raw.b.trim() !== '' ? Number(raw.b) : undefined;
    const validScores =
      parsedA !== undefined &&
      parsedB !== undefined &&
      Number.isFinite(parsedA) &&
      Number.isFinite(parsedB);

    finishMatch(
      court.id,
      winner,
      validScores ? parsedA : undefined,
      validScores ? parsedB : undefined
    );

    setScoreInputs((prev) => {
      const next = { ...prev };
      delete next[court.id];
      return next;
    });
    if (openScoreCourt === court.id) setOpenScoreCourt(null);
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

        <div className="flex flex-col items-center justify-center border-x border-[#DFDDDA] px-1.5">
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[#4F5256]">
            vs
          </span>
        </div>

        {/* Team B */}
        <div className={`flex flex-col gap-1.5 bg-[#F4F5FA]/70 ${compact ? 'p-2' : 'p-2.5'}`}>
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
        <div className="mb-3 flex items-center justify-between border-b border-[#16181A] pb-2">
          <h2 className="font-mono-label text-[#16181A]">
            Courts · {session.courts.length}
          </h2>
          <button
            type="button"
            onClick={addCourt}
            className="inline-flex h-8 items-center gap-1 bg-[#16181A] px-3 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[#FCFCFB] transition-colors duration-100 hover:bg-[#2A2D31] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            Court
          </button>
        </div>

        <div className="space-y-4">
          {session.courts.map((court, courtIdx) => {
            const match = court.currentMatchId ? matchesById.get(court.currentMatchId) : undefined;
            const staggerStyle = { animationDelay: `${Math.min(courtIdx * 35, 175)}ms` };
            const elapsedMs = match?.startedAt ? now - match.startedAt : 0;
            const elapsedMins = Math.floor(elapsedMs / 60000);
            const timerTone =
              elapsedMins >= 20
                ? 'border-[#C66868] bg-[#FCECEC] text-[#8C1D1D]'
                : elapsedMins >= 15
                  ? 'border-[#C97A46] bg-[#FDF1E6] text-[#8A3610]'
                  : 'border-[#DFDDDA] bg-[#F5F4F6] text-[#16181A]';

            if (!match) {
              return (
                <div
                  key={court.id}
                  style={staggerStyle}
                  className="plate-enter flex items-center justify-between border border-dashed border-[#9D9A96] bg-[#FCFCFB]/60 px-4 py-4"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-[15px] font-semibold tracking-[-0.01em] text-[#16181A]">
                      {court.label}
                    </span>
                    <span className="border border-[#DFDDDA] bg-[#F5F4F6] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[#4F5256]">
                      Open
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => fillEmptyCourt(court.id)}
                      className="inline-flex h-9 items-center gap-1.5 bg-[#1E2356] px-3.5 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[#FCFCFB] transition-colors duration-100 hover:bg-[#16181A] cursor-pointer"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      Fill
                    </button>
                    {session.courts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeCourt(court.id)}
                        className="flex h-9 w-9 items-center justify-center border border-[#C9C7C4] bg-[#FCFCFB] text-[#4F5256] transition-colors duration-100 hover:border-[#8C1D1D] hover:text-[#8C1D1D] cursor-pointer"
                        aria-label={`Remove ${court.label}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    )}
                  </div>
                </div>
              );
            }

            const scoreOpen = openScoreCourt === court.id;
            const currentScore = scoreInputs[court.id] ?? { a: '', b: '' };

            return (
              <article
                key={court.id}
                style={staggerStyle}
                className="plate-enter reg-plate border border-[#C9C7C4] bg-[#FCFCFB]"
              >
                {/* Court Header */}
                <div className="flex items-center justify-between border-b border-[#DFDDDA] bg-[#F8F7F8] px-3 py-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-[15px] font-semibold tracking-[-0.01em] text-[#16181A]">
                      {court.label}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums ${timerTone}`}
                    >
                      <Clock className="h-3 w-3" strokeWidth={1.75} />
                      {formatElapsed(match.startedAt, now)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setOpenScoreCourt(scoreOpen ? null : court.id)}
                      className={`inline-flex h-8 items-center gap-1 border px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] transition-colors duration-100 cursor-pointer ${
                        scoreOpen
                          ? 'border-[#16181A] bg-[#16181A] text-[#FCFCFB]'
                          : 'border-[#C9C7C4] bg-[#FCFCFB] text-[#16181A] hover:border-[#16181A]'
                      }`}
                      title="Score"
                    >
                      <Hash className="h-3 w-3" strokeWidth={1.75} />
                      Score
                    </button>
                    {session.courts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeCourt(court.id)}
                        className="flex h-8 w-8 items-center justify-center border border-transparent text-[#4F5256] transition-colors duration-100 hover:border-[#C66868] hover:text-[#8C1D1D] cursor-pointer"
                        aria-label={`Remove ${court.label}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Teams Grid */}
                {renderMatchTeams(match)}

                {/* Optional Score Row */}
                <div className="drawer" data-open={scoreOpen}>
                  <div className="drawer-inner">
                    <div className="flex items-center justify-center gap-3 border-t border-[#DFDDDA] bg-[#F5F4F6] px-3 py-2.5">
                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#4F5256]">
                        A
                      </span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={99}
                        placeholder="0"
                        value={currentScore.a}
                        onChange={(e) =>
                          setScoreInputs((prev) => ({
                            ...prev,
                            [court.id]: { ...currentScore, a: e.target.value },
                          }))
                        }
                        className="h-10 w-16 border border-[#C9C7C4] bg-[#FCFCFB] text-center font-mono text-base font-semibold tabular-nums text-[#16181A] focus:border-[#16181A]"
                      />
                      <span className="font-mono text-xs text-[#4F5256]">–</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={99}
                        placeholder="0"
                        value={currentScore.b}
                        onChange={(e) =>
                          setScoreInputs((prev) => ({
                            ...prev,
                            [court.id]: { ...currentScore, b: e.target.value },
                          }))
                        }
                        className="h-10 w-16 border border-[#9DA2CF] bg-[#FCFCFB] text-center font-mono text-base font-semibold tabular-nums text-[#1E2356] focus:border-[#1E2356]"
                      />
                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#1E2356]">
                        B
                      </span>
                    </div>
                  </div>
                </div>

                {/* Win Action Strip */}
                <div className="grid grid-cols-2 divide-x divide-[#FCFCFB] border-t border-[#C9C7C4]">
                  <button
                    type="button"
                    onClick={() => handleFinish(court, 'A')}
                    className="stamp-press flex h-11 items-center justify-center bg-[#16181A] font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#FCFCFB] hover:bg-[#2A2D31] cursor-pointer"
                  >
                    A Won
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFinish(court, 'B')}
                    className="stamp-press flex h-11 items-center justify-center bg-[#1E2356] font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#FCFCFB] hover:bg-[#2D3476] cursor-pointer"
                  >
                    B Won
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* ON DECK */}
      <section>
        <div className="mb-3 flex items-center justify-between border-b border-[#16181A] pb-2">
          <h2 className="font-mono-label text-[#16181A]">
            On Deck · {onDeckMatches.length}
          </h2>
          {onDeckMatches.length > 0 && (
            <button
              type="button"
              onClick={() => refreshOnDeck()}
              className="inline-flex h-8 items-center gap-1 border border-[#C9C7C4] bg-[#FCFCFB] px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[#16181A] transition-colors duration-100 hover:border-[#16181A] cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" strokeWidth={1.75} />
              Shuffle
            </button>
          )}
        </div>

        {onDeckMatches.length === 0 ? (
          <div className="border border-dashed border-[#C9C7C4] bg-[#FCFCFB]/60 px-4 py-5 text-center font-mono text-[11px] uppercase tracking-[0.1em] text-[#4F5256]">
            Need 4 waiting players
          </div>
        ) : (
          <div className="space-y-3">
            {onDeckMatches.map((match, idx) => (
              <div
                key={match.id}
                className={`border bg-[#FCFCFB] transition-colors duration-100 ${
                  match.locked ? 'border-[#C97A46]' : 'border-[#C9C7C4]'
                }`}
              >
                <div
                  className={`flex items-center justify-between border-b px-3 py-2 ${
                    match.locked
                      ? 'border-[#C97A46]/40 bg-[#FDF1E6]'
                      : 'border-[#DFDDDA] bg-[#F8F7F8]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#16181A]">
                      Next {idx + 1}
                    </span>
                    {match.locked && (
                      <span className="border border-[#C97A46] bg-[#FCFCFB] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#8A3610]">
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
                          ? 'border-[#C97A46] bg-[#FCFCFB] text-[#8A3610]'
                          : 'border-[#C9C7C4] bg-[#FCFCFB] text-[#4F5256] hover:border-[#16181A] hover:text-[#16181A]'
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
                        className="flex h-8 w-8 items-center justify-center border border-[#C9C7C4] bg-[#FCFCFB] text-[#4F5256] transition-colors duration-100 hover:border-[#16181A] hover:text-[#16181A] cursor-pointer"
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
                      className="inline-flex h-8 items-center gap-1 bg-[#1E2356] px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[#FCFCFB] transition-colors duration-100 hover:bg-[#16181A] disabled:opacity-30 cursor-pointer"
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
        <div className="mb-3 flex items-center justify-between border-b border-[#16181A] pb-2">
          <h2 className="font-mono-label text-[#16181A]">
            Waiting · {queueSlots.reduce((n, s) => n + s.playerIds.length, 0)}
          </h2>
        </div>

        {queueSlots.length === 0 ? (
          <div className="border border-dashed border-[#C9C7C4] bg-[#FCFCFB]/60 px-4 py-5 text-center font-mono text-[11px] uppercase tracking-[0.1em] text-[#4F5256]">
            Everyone is assigned
          </div>
        ) : (
          <div className="divide-y divide-[#DFDDDA] border border-[#C9C7C4] bg-[#FCFCFB]">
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
                      isHeldPair ? 'bg-[#F5F4F6] opacity-75' : 'bg-[#DCDDF3]/45'
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between px-0.5">
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#1E2356]">
                        <Link2 className="h-3 w-3" strokeWidth={2} />
                        {isHeldPair ? 'Held Pair' : `Pair · ${idx + 1}`}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-medium tabular-nums text-[#4F5256]">
                          {Math.round(slot.priorityGames)}G · {waitLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => unpairPlayer(members[0].id)}
                          className="inline-flex items-center gap-1 border border-[#9DA2CF] bg-[#FCFCFB] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#1E2356] hover:border-[#8C1D1D] hover:text-[#8C1D1D] cursor-pointer"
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
                                ? 'border-[#C97A46] bg-[#FDF1E6] text-[#8A3610]'
                                : 'border-[#DFDDDA] bg-[#FCFCFB] text-[#4F5256] hover:border-[#16181A] hover:text-[#16181A]'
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
                    anyRest ? 'bg-[#F5F4F6] opacity-70' : 'bg-[#FCFCFB]'
                  }`}
                >
                  <span className="w-5 shrink-0 text-center font-mono text-[11px] font-medium tabular-nums text-[#4F5256]">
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
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-[#16181A]">
                      {p.gamesPlayed}G
                    </span>
                    <span className="w-8 text-right font-mono text-[11px] tabular-nums text-[#4F5256]">
                      {waitLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPlayerStatus(p.id, p.status === 'rest' ? 'active' : 'rest')
                      }
                      className={`flex h-9 w-9 items-center justify-center border transition-colors duration-100 cursor-pointer ${
                        p.status === 'rest'
                          ? 'border-[#C97A46] bg-[#FDF1E6] text-[#8A3610]'
                          : 'border-[#DFDDDA] bg-[#F5F4F6] text-[#4F5256] hover:border-[#16181A] hover:text-[#16181A]'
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
