import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Compass,
  Film,
  GraduationCap,
  HelpCircle,
  Home,
  MessageSquare,
  Mic,
  Plus,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { apiFetch, formatTime } from '../api';
import {
  AuroraText,
  BlurReveal,
  FlowButton,
  NumberTicker,
  ParkSegmented,
  PixelStreakBadge,
  ShimmerPill,
  SmoothAccordion,
  SmoothPanel,
  SpotlightCard,
} from '../components/ui/MotionPrimitives';
import type { ActivityItem, Course, Habit, MarketGap, StudentProfile, StudentStage, StudentTask, ViewId } from '../types';

interface HomeData {
  profile: StudentProfile;
  courses: Course[];
  tasks: StudentTask[];
  habits: Habit[];
  gaps: MarketGap[];
  activity: ActivityItem[];
  nextAction?: {
    view: ViewId;
    badge: string;
    title: string;
    detail: string;
    cta: string;
  };
  pinnedCollege?: { id: string; name: string; city: string; total_4yr_cost: number; median_pkg: number } | null;
  pinnedHostel?: { id: string; name: string; near_campus: string; monthly_all_in: number; wifi_mbps: number } | null;
  stats: {
    gpa: number;
    avgPct: number;
    dueCardsCount: number;
    mistakeCount: number;
    focusMinutes: number;
    openTasks: number;
    incumbentsCount: number;
    nodesCount: number;
  };
}

const STAGE_ACTIONS: Record<StudentStage, { id: ViewId; icon: any; label: string; sub: string }[]> = {
  entrance_prep: [
    { id: 'doubts', icon: HelpCircle, label: '60s Doubts & DPPs', sub: 'Instant steps + Mistake Vault' },
    { id: 'study', icon: BookOpen, label: 'Notes & 3D Cards', sub: 'Flip & remember faster' },
    { id: 'reels', icon: Film, label: 'Study Reels', sub: '60s concept swipe cards' },
    { id: 'colleges', icon: Building2, label: 'College Finder', sub: 'Rank vs real ROI' },
  ],
  college_hunt: [
    { id: 'colleges', icon: Building2, label: 'Zero-Spam Colleges', sub: 'Cutoffs & real salaries' },
    { id: 'hostels', icon: Home, label: 'Verified Hostels', sub: 'Live checks & zero broker' },
    { id: 'wallet', icon: Wallet, label: 'Scholarships', sub: 'Grants & budget' },
    { id: 'community', icon: MessageSquare, label: 'Hostel Truth', sub: 'Verified student reviews' },
  ],
  in_college: [
    { id: 'classes', icon: Calendar, label: 'Weekly Timetable', sub: 'Mon-Fri grid & GPA' },
    { id: 'doubts', icon: HelpCircle, label: 'Doubts & DPPs', sub: 'Hinglish / English hints' },
    { id: 'oral', icon: Mic, label: 'Oral Check', sub: '5-min spoken defense' },
    { id: 'hostels', icon: Home, label: 'Hostels & Splits', sub: 'PGs & roommate bills' },
  ],
  job_hunt: [
    { id: 'career', icon: Briefcase, label: 'Portfolio & Skill Link', sub: 'Tamper-proof badge' },
    { id: 'exams', icon: GraduationCap, label: 'Exam & Tech Coach', sub: 'Fix weak spots' },
    { id: 'oral', icon: Mic, label: 'Mock Oral Check', sub: 'Practice defending code' },
    { id: 'community', icon: MessageSquare, label: 'Senior AMAs', sub: 'Honest referrals' },
  ],
};

export function TodayView({
  data,
  onRefresh,
  onNavigate,
  onNotify,
  onStartTour,
  onOpenOverview,
}: {
  data: HomeData;
  onRefresh: () => void;
  onNavigate: (view: ViewId) => void;
  onNotify: (msg: string) => void;
  onStartTour?: () => void;
  onOpenOverview?: () => void;
}) {
  const [quickTask, setQuickTask] = useState('');
  const [saving, setSaving] = useState(false);

  async function changeStage(nextStage: StudentStage) {
    await apiFetch('/api/profile/stage', {
      method: 'PATCH',
      body: JSON.stringify({ stage: nextStage }),
    });
    onNotify('Updated your stage');
    onRefresh();
  }

  async function toggleTask(t: StudentTask) {
    const next = t.status === 'done' ? 'todo' : 'done';
    await apiFetch(`/api/classes/tasks/${t.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: next }),
    });
    onNotify(next === 'done' ? `Finished "${t.title}" (+25 XP)` : `Reopened "${t.title}"`);
    onRefresh();
  }

  async function addQuickTask(e: React.FormEvent) {
    e.preventDefault();
    if (!quickTask.trim()) return;
    setSaving(true);
    try {
      await apiFetch('/api/classes/tasks', {
        method: 'POST',
        body: JSON.stringify({ title: quickTask.trim(), kind: 'assignment', priority: 'normal' }),
      });
      setQuickTask('');
      onNotify('Task added');
      onRefresh();
    } finally {
      setSaving(false);
    }
  }

  const { profile, courses, tasks, habits, activity, stats, nextAction, pinnedCollege, pinnedHostel } = data;
  const stage = (profile.stage || 'in_college') as StudentStage;
  const stageActions = STAGE_ACTIONS[stage] || STAGE_ACTIONS.in_college;

  return (
    <SmoothPanel className="space-y-6">
      {/* Focused Daily Command Header + Single Recommended Next Step (DESIGN.md focal point) */}
      <section className="craft-panel p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <ShimmerPill>{profile.campus_token}</ShimmerPill>
              {profile.privacy_shield === 1 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--tone-win-soft)] text-[var(--tone-win)]">
                  <ShieldCheck className="w-3 h-3" /> Zero-spam protected
                </span>
              )}
            </div>
            <BlurReveal>
              <h1 className="text-[24px] sm:text-[28px] font-extrabold tracking-tight leading-tight">
                Ready when you are, <AuroraText>{profile.name.split(' ')[0]}</AuroraText>
              </h1>
            </BlurReveal>
            <p className="text-[14px] text-[var(--ink-secondary)]">
              {profile.school} · {profile.major} · Target: <span className="text-highlight font-medium text-[var(--ink-primary)]">{profile.target_role}</span>
            </p>
          </div>
          <div className="flex flex-col items-start sm:items-end gap-2">
            <PixelStreakBadge streakDays={profile.streak_days} xp={profile.xp_points} />
            {(onStartTour || onOpenOverview) && (
              <div className="flex items-center gap-2">
                {onStartTour && (
                  <button
                    type="button"
                    onClick={onStartTour}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-cyan)] hover:bg-[var(--accent-action)] hover:text-white text-[11.5px] font-semibold cursor-pointer transition-colors"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>Full System Tour</span>
                  </button>
                )}
                {onOpenOverview && (
                  <button
                    type="button"
                    onClick={onOpenOverview}
                    className="px-2.5 py-1 rounded-lg bg-[var(--bg-sunken)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] text-[11.5px] font-semibold cursor-pointer transition-colors"
                  >
                    All Features
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Unmistakable Primary Next Step */}
        {nextAction && (
          <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-[11.5px] font-bold text-[var(--accent-cyan)]">
                <span>Do Next</span>
                <span className="text-[var(--ink-muted)]">·</span>
                <span className="text-[var(--ink-secondary)] font-medium">{nextAction.badge}</span>
              </div>
              <div className="text-[17px] font-bold text-[var(--ink-primary)]">{nextAction.title}</div>
              <p className="text-[13px] text-[var(--ink-secondary)]">{nextAction.detail}</p>
            </div>
            <FlowButton onClick={() => onNavigate(nextAction.view)}>
              <span>{nextAction.cta}</span>
              <ArrowRight className="w-4 h-4" />
            </FlowButton>
          </div>
        )}
      </section>

      {/* Stage Switcher + Connected Campus Pin Summary */}
      <div className="craft-panel p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[13px] font-bold">Your Current Stage</div>
          <div className="text-[12px] text-[var(--ink-muted)]">
            {pinnedCollege || pinnedHostel
              ? `Pinned target: ${pinnedCollege?.name || 'No college'}${pinnedHostel ? ` + ${pinnedHostel.name}` : ''}`
              : 'Tailors shortcuts for where you are right now.'}
          </div>
        </div>
        <ParkSegmented
          label="Student stage"
          value={stage}
          onChange={changeStage}
          options={[
            { value: 'entrance_prep', label: '1. Entrance Prep' },
            { value: 'college_hunt', label: '2. College & Hostel' },
            { value: 'in_college', label: '3. In College' },
            { value: 'job_hunt', label: '4. Job Hunt' },
          ]}
        />
      </div>

      {/* 4 Crisp KPI Figures (flat hairline, restrained accent) */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <SpotlightCard className="p-4" onClick={() => onNavigate('classes')}>
          <div className="flex items-center justify-between text-[12px] text-[var(--ink-muted)] font-medium">
            <span>Current GPA</span>
            <GraduationCap className="w-4 h-4 text-[var(--accent-cyan)]" />
          </div>
          <div className="mt-2 text-[24px] sm:text-[26px] font-extrabold">
            <NumberTicker value={stats.gpa} decimals={2} />
          </div>
          <div className="mt-1 text-[12px] text-[var(--ink-secondary)]">Avg {stats.avgPct}% · {courses.length} classes</div>
        </SpotlightCard>

        <SpotlightCard className="p-4" onClick={() => onNavigate('doubts')}>
          <div className="flex items-center justify-between text-[12px] text-[var(--ink-muted)] font-medium">
            <span>Review Queue</span>
            <BookOpen className="w-4 h-4 text-[var(--tone-warn)]" />
          </div>
          <div className="mt-2 text-[24px] sm:text-[26px] font-extrabold">
            <NumberTicker value={stats.dueCardsCount + stats.mistakeCount} />
          </div>
          <div className="mt-1 text-[12px] text-[var(--ink-secondary)]">{stats.dueCardsCount} cards · {stats.mistakeCount} mistakes</div>
        </SpotlightCard>

        <SpotlightCard className="p-4" onClick={() => onNavigate('focus')}>
          <div className="flex items-center justify-between text-[12px] text-[var(--ink-muted)] font-medium">
            <span>Focus Logged</span>
            <Clock className="w-4 h-4 text-[var(--tone-win)]" />
          </div>
          <div className="mt-2 text-[24px] sm:text-[26px] font-extrabold">
            <NumberTicker value={stats.focusMinutes} suffix="m" />
          </div>
          <div className="mt-1 text-[12px] text-[var(--ink-secondary)]">{profile.reels_unlocked} Study Reels unlocked</div>
        </SpotlightCard>

        <SpotlightCard className="p-4" onClick={() => onNavigate('wallet')}>
          <div className="flex items-center justify-between text-[12px] text-[var(--ink-muted)] font-medium">
            <span>Open Tasks</span>
            <Calendar className="w-4 h-4 text-[var(--accent-action)]" />
          </div>
          <div className="mt-2 text-[24px] sm:text-[26px] font-extrabold">
            <NumberTicker value={stats.openTasks} />
          </div>
          <div className="mt-1 text-[12px] text-[var(--ink-secondary)]">Deadlines &amp; aid</div>
        </SpotlightCard>
      </div>

      {/* 4 Stage Quick Links */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stageActions.map((item) => {
          const Icon = item.icon;
          return (
            <SpotlightCard key={item.id} onClick={() => onNavigate(item.id)} className="p-4 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[var(--accent-soft)] text-[var(--accent-action)]">
                  <Icon className="w-4 h-4" />
                </div>
                <ArrowRight className="w-4 h-4 text-[var(--ink-muted)]" />
              </div>
              <div>
                <div className="text-[14px] font-bold">{item.label}</div>
                <div className="text-[12px] text-[var(--ink-secondary)] mt-0.5">{item.sub}</div>
              </div>
            </SpotlightCard>
          );
        })}
      </div>

      {/* Focused Bottom Row: Actionable To-Dos + Collapsible Habits & Activity (less screen noise) */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-5 items-start">
        <section className="craft-panel p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-bold">Up Next Today</h2>
            <button type="button" onClick={() => onNavigate('classes')} className="text-[12px] text-[var(--accent-cyan)] hover:underline cursor-pointer">
              Timetable →
            </button>
          </div>

          <form onSubmit={addQuickTask} className="flex gap-2">
            <input
              value={quickTask}
              onChange={(e) => setQuickTask(e.target.value)}
              placeholder="Add a homework task, hostel check, or reminder..."
              className="min-w-0 flex-1 rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3.5 py-2 text-[13px]"
            />
            <FlowButton type="submit" disabled={saving}>
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </FlowButton>
          </form>

          <div className="divide-y divide-[var(--border-hairline)]">
            {tasks.map((t) => {
              const done = t.status === 'done';
              return (
                <motion.div key={t.id} layout className="py-2.5 flex items-center justify-between gap-3">
                  <button type="button" onClick={() => toggleTask(t)} className="card-btn flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer">
                    {done ? <CheckCircle2 className="w-4 h-4 text-[var(--tone-win)] shrink-0" /> : <Circle className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />}
                    <div className="min-w-0">
                      <div className={`text-[13px] font-medium truncate ${done ? 'line-through text-[var(--ink-muted)]' : ''}`}>{t.title}</div>
                      <div className="text-[11px] text-[var(--ink-muted)]">{t.course_id ? t.course_id.toUpperCase() : 'Career'} · Due {t.due_date}</div>
                    </div>
                  </button>
                  <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold shrink-0 ${t.priority === 'high' ? 'bg-[var(--tone-warn-soft)] text-[var(--tone-warn)]' : 'bg-[var(--bg-sunken)] text-[var(--ink-secondary)]'}`}>
                    {t.priority}
                  </span>
                </motion.div>
              );
            })}
          </div>
        </section>

        <div className="space-y-3">
          <SmoothAccordion
            title={`Daily Study Habits (${habits.filter((h) => h.checked_today).length}/${habits.length} today)`}
            subtitle="Click to expand & check off (+20 XP)"
            defaultOpen={true}
          >
            <div className="space-y-2">
              {habits.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/focus/habits/${h.id}/toggle`, { method: 'POST' });
                    onRefresh();
                  }}
                  className="card-btn w-full p-2.5 rounded-xl bg-[var(--bg-sunken)] flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[var(--accent-soft)] transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    {h.checked_today ? <CheckCircle2 className="w-4 h-4 text-[var(--tone-win)]" /> : <Circle className="w-4 h-4 text-[var(--ink-muted)]" />}
                    <span className="text-[13px]">{h.title}</span>
                  </div>
                  <span className="num text-[11px] text-[var(--ink-muted)]">{h.done_this_week}/{h.target_per_week}</span>
                </button>
              ))}
            </div>
          </SmoothAccordion>

          <SmoothAccordion title="Recent Activity Log" subtitle="Live events from your database">
            <div className="space-y-2 max-h-[220px] overflow-y-auto scroll-region pr-1">
              {activity.slice(0, 6).map((a) => (
                <div key={a.id} className="text-[12px] flex items-start justify-between gap-2 pb-1.5 border-b border-[var(--border-hairline)] last:border-b-0">
                  <span className="text-[var(--ink-secondary)]">{a.message}</span>
                  <span className="num text-[11px] text-[var(--ink-muted)] shrink-0">{formatTime(a.created_at)}</span>
                </div>
              ))}
            </div>
          </SmoothAccordion>
        </div>
      </div>
    </SmoothPanel>
  );
}
