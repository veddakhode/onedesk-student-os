import React, { useEffect, useState } from 'react';
import { CheckCircle2, Circle, Pause, Play, RotateCcw } from 'lucide-react';
import { apiFetch, formatTime } from '../api';
import { AuroraText, BlurReveal, FlowButton, ParkProgress, ParkSegmented, PixelStreakBadge, SmoothPanel } from '../components/ui/MotionPrimitives';
import type { Habit, StudentProfile } from '../types';

export function FocusView({
  timerSeconds,
  timerRunning,
  timerLabel,
  onSetPreset,
  onSetLabel,
  onToggleTimer,
  onResetTimer,
  onLogComplete,
  onNotify,
}: {
  timerSeconds: number;
  timerRunning: boolean;
  timerLabel: string;
  onSetPreset: (minutes: number) => void;
  onSetLabel: (label: string) => void;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  onLogComplete: (minutes: number) => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [sessions, setSessions] = useState<any[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [totalMinutes, setTotalMinutes] = useState(0);
  const [preset, setPreset] = useState<'25' | '50' | '10'>('25');

  async function load() {
    const res = await apiFetch<any>('/api/focus');
    setSessions(res.sessions);
    setHabits(res.habits);
    setProfile(res.profile);
    setTotalMinutes(res.totalMinutes);
  }

  useEffect(() => {
    load();
  }, []);

  const mins = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
  const secs = String(timerSeconds % 60).padStart(2, '0');

  return (
    <SmoothPanel className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
        <div>
          <BlurReveal>
            <h1 className="text-[24px] font-extrabold"><AuroraText>Focus Timer</AuroraText> &amp; Study Habits</h1>
          </BlurReveal>
          <p className="text-[14px] text-[var(--ink-secondary)]">
            Run distraction-free sprints. Every 25-min sprint unlocks 3 Study Reels.
          </p>
        </div>
        {profile && <PixelStreakBadge streakDays={profile.streak_days} xp={profile.xp_points} />}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-5">
        <section className="craft-panel p-6 space-y-5 flex flex-col items-center text-center">
          <ParkSegmented
            label="Session length"
            value={preset}
            onChange={(val) => {
              setPreset(val);
              onSetPreset(Number(val));
            }}
            options={[
              { value: '25', label: '25 min Sprint' },
              { value: '50', label: '50 min Deep Study' },
              { value: '10', label: '10 min Quick Review' },
            ]}
          />

          <div className="num text-[68px] font-extrabold tracking-tight leading-none py-2 aurora-text">
            {mins}:{secs}
          </div>

          <input
            value={timerLabel}
            onChange={(e) => onSetLabel(e.target.value)}
            placeholder="What are you working on?"
            className="w-full max-w-md text-center rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2 text-[14px]"
          />

          <div className="flex flex-wrap items-center justify-center gap-3">
            <FlowButton onClick={onToggleTimer}>
              {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{timerRunning ? 'Pause' : 'Start Timer'}</span>
            </FlowButton>
            <button
              type="button"
              onClick={onResetTimer}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-[13px] font-medium bg-[var(--bg-sunken)] border border-[var(--border-hairline)] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                await onLogComplete(Number(preset));
                load();
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-[13px] font-medium bg-[var(--tone-win-soft)] text-[var(--tone-win)] border border-[var(--tone-win)]/30 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Finish &amp; Log +{Number(preset) * 2} XP</span>
            </button>
          </div>
        </section>

        <div className="space-y-4">
          <section className="craft-panel p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold">Daily Study Goal</h2>
              <span className="num text-[13px] font-bold">{totalMinutes} / {profile?.daily_goal_minutes || 120} min</span>
            </div>
            <ParkProgress value={(totalMinutes / (profile?.daily_goal_minutes || 120)) * 100} tone="win" />
          </section>

          <section className="craft-panel p-4 space-y-3">
            <h2 className="text-[15px] font-semibold">Weekly Habits</h2>
            <div className="space-y-2">
              {habits.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/focus/habits/${h.id}/toggle`, { method: 'POST' });
                    onNotify('Habit updated (+20 XP)');
                    load();
                  }}
                  className="card-btn w-full p-2.5 rounded-xl bg-[var(--bg-sunken)] flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[var(--accent-soft)] transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    {h.checked_today ? <CheckCircle2 className="w-4 h-4 text-[var(--tone-win)]" /> : <Circle className="w-4 h-4 text-[var(--ink-muted)]" />}
                    <span className="text-[13px]">{h.title}</span>
                  </div>
                  <span className="num text-[12px] text-[var(--ink-muted)]">{h.done_this_week}/{h.target_per_week}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="craft-panel p-4 space-y-2.5">
            <h2 className="text-[14px] font-semibold">Logged Study Sprints</h2>
            <div className="divide-y divide-[var(--border-hairline)]">
              {sessions.slice(0, 6).map((s) => (
                <div key={s.id} className="py-2 flex items-center justify-between text-[13px]">
                  <span>{s.task_label}</span>
                  <span className="num text-[12px] text-[var(--ink-muted)]">
                    {s.minutes} min · {formatTime(s.completed_at)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </SmoothPanel>
  );
}
