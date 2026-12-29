import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useSessionStore } from '../store/useSessionStore';

export function SettingsView() {
  const session = useSessionStore((s) => s.session)!;
  const updateSettings = useSessionStore((s) => s.updateSettings);
  const resetSession = useSessionStore((s) => s.resetSession);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="space-y-6 pb-24">
      <section className="space-y-1">
        <h1 className="font-mono-label text-ink">Session settings</h1>
        <p className="text-xs text-ink-muted">Configure how this open-play session runs.</p>
      </section>

      <section className="divide-y divide-hairline-soft border border-hairline bg-plate">
        <SettingRow
          label="Leaderboard charts"
          active={session.settings.showLeaderboardCharts ?? false}
          onToggle={() => updateSettings({ showLeaderboardCharts: !(session.settings.showLeaderboardCharts ?? false) })}
        />
        <SettingRow
          label="Record scores"
          active={session.settings.recordScores ?? true}
          onToggle={() => updateSettings({ recordScores: !(session.settings.recordScores ?? true) })}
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
                      (session.settings.targetScore ?? 11) === pts ? 'bg-ink text-ink-inv' : 'text-ink-muted hover:text-ink'
                    }`}
                  >{pts}</button>
                ))}
              </div>
            </div>
            <SettingRow
              label="Win by 2"
              active={session.settings.winByTwo ?? true}
              onToggle={() => updateSettings({ winByTwo: !(session.settings.winByTwo ?? true) })}
            />
          </div>
        </div>
        <SettingRow
          label="Auto-fill court"
          active={session.settings.autoFillFromOnDeck}
          onToggle={() => updateSettings({ autoFillFromOnDeck: !session.settings.autoFillFromOnDeck })}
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
              className={`px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] cursor-pointer ${session.settings.pairHoldPolicy === 'hold' ? 'bg-ink text-ink-inv' : 'text-ink-muted'}`}
            >Hold</button>
            <button
              type="button"
              onClick={() => updateSettings({ pairHoldPolicy: 'break' })}
              className={`px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] cursor-pointer ${session.settings.pairHoldPolicy === 'break' ? 'bg-ink text-ink-inv' : 'text-ink-muted'}`}
            >Break</button>
          </div>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="font-mono-label text-ink">Session management</h2>
        {confirmReset ? (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setConfirmReset(false)} className="h-11 border border-hairline bg-plate font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-ink cursor-pointer">Cancel</button>
            <button type="button" onClick={resetSession} className="h-11 bg-crit-ink font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-ink-inv cursor-pointer">End &amp; Reset</button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmReset(true)} className="flex h-11 w-full items-center justify-center gap-1.5 border border-hairline bg-plate font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-crit-ink hover:border-crit-border hover:bg-crit-bg cursor-pointer">
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} /> New Session
          </button>
        )}
      </section>
    </div>
  );
}

function SettingRow({ label, active, onToggle }: { label: string; active: boolean; onToggle: () => void }) {
  return (
    <button type="button" onClick={onToggle} className="flex w-full items-center justify-between px-4 py-3 text-left cursor-pointer">
      <span className="text-sm font-medium text-ink">{label}</span>
      <span className={`inline-flex h-7 min-w-[48px] items-center justify-center border font-mono text-[10px] font-medium uppercase tracking-[0.1em] transition-colors duration-100 ${active ? 'border-ink bg-ink text-ink-inv' : 'border-hairline bg-paper text-ink-muted'}`}>
        {active ? 'On' : 'Off'}
      </span>
    </button>
  );
}
