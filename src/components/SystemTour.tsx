import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Database,
  DollarSign,
  FileEdit,
  Film,
  GraduationCap,
  HelpCircle,
  Home,
  Layers,
  LayoutGrid,
  Map,
  MessageSquare,
  Mic,
  Wallet,
  X,
} from 'lucide-react';
import { FLOW_EASE, ParkProgress, PlanesModal } from './ui/MotionPrimitives';
import type { ViewId } from '../types';

export interface TourStop {
  id: string;
  section: string;
  title: string;
  summary: string;
  primaryRoute: ViewId;
  highlights: string[];
  screens: { id: ViewId; label: string; desc: string; icon: any }[];
}

export const TOUR_STOPS: TourStop[] = [
  {
    id: 'home',
    section: '1 · Daily Home',
    title: 'Today Command & Next-Action Desk',
    summary:
      'Starts every session with one clear priority pulled straight from your missed questions, due flashcards, or upcoming exam deadlines.',
    primaryRoute: 'today',
    highlights: [
      'Auto-prioritized Do-Next action banner',
      '4-stage switcher (Entrance → College → In College → Job Hunt)',
      'Live GPA ticker, streak & XP bar, tasks, and daily habits',
    ],
    screens: [
      { id: 'today', label: 'Today Hub', desc: 'Daily priority card, stage shortcuts & quick tasks', icon: Home },
    ],
  },
  {
    id: 'learn-core',
    section: '2 · Learn Core',
    title: '60s Doubts, Timetable, 3D Cards & Focus',
    summary:
      'Replaces scattered doubt groups, paper timetables, and flashcard apps with one connected study loop.',
    primaryRoute: 'doubts',
    highlights: [
      'Step-by-step hints in Simple English or Hinglish',
      'Wrong DPP practice auto-creates 1d flashcards in Study',
      'Mon–Fri timetable grid + Final Exam Score Calculator',
      'Pomodoro sprints unlock +3 Study Reels when finished',
    ],
    screens: [
      { id: 'doubts', label: 'Doubts & Vault', desc: 'PW rival: 60s hints & Mistake Vault', icon: HelpCircle },
      { id: 'classes', label: 'Timetable & GPA', desc: 'Weekly schedule grid & grade math', icon: Calendar },
      { id: 'study', label: 'Notes & Cards', desc: 'Rich notes & 3D spaced-recall cards', icon: BookOpen },
      { id: 'focus', label: 'Focus Timer', desc: '25/50/10m timer + Reel unlock', icon: Clock },
    ],
  },
  {
    id: 'learn-integrity',
    section: '3 · Prep & Integrity',
    title: 'Exams, Oral Check & Honest Writing Studio',
    summary:
      'Proves what you actually know through short spoken or typed defenses and a clear writing edit history instead of guesswork detectors.',
    primaryRoute: 'exams',
    highlights: [
      'Weak-topic practice coach (NCLEX, Systems, CPA)',
      '5-minute Oral Check Q&A with speech or text input',
      'Document revision log proving student-verified authorship',
    ],
    screens: [
      { id: 'exams', label: 'Exam Coach', desc: 'Adaptive drills on weakest topics', icon: GraduationCap },
      { id: 'oral', label: 'Oral Check', desc: 'Spoken defense & score breakdown', icon: Mic },
      { id: 'writing', label: 'Writing Desk', desc: 'Transparent edit timeline & citations', icon: FileEdit },
    ],
  },
  {
    id: 'campus',
    section: '4 · Campus & Money',
    title: 'Zero-Spam Colleges, Verified Hostels & Budget',
    summary:
      'Compare true 4-year ROI and broker-free hostels without ever leaking your phone number to spam call centers.',
    primaryRoute: 'colleges',
    highlights: [
      'Rank & budget slider + verified student pros/cons',
      'Live hostel Wi-Fi Mbps, curfew rules, roommate & bill splits',
      'Pin any college + hostel to calculate net monthly cost minus aid',
    ],
    screens: [
      { id: 'colleges', label: 'Colleges', desc: 'Zero-spam ROI & real placement reality', icon: Building2 },
      { id: 'hostels', label: 'Hostels & Bills', desc: 'Verified PGs, roommates & split ledger', icon: Home },
      { id: 'wallet', label: 'Scholarships & Budget', desc: 'Synced college/hostel monthly estimator', icon: Wallet },
    ],
  },
  {
    id: 'community',
    section: '5 · Community',
    title: 'Verified Campus Rooms & Study Reels',
    summary:
      'Ask honest questions behind verified college badges—and earn short, swipeable Study Reels only by completing Focus Sprints.',
    primaryRoute: 'community',
    highlights: [
      'College-verified anonymous badges keep trolls and spam out',
      'Rooms for Prof Reviews, Hostel Truth, Old Papers & Buy/Sell',
      '60-second English/Hinglish Reels save directly to Class Notes',
    ],
    screens: [
      { id: 'community', label: 'Campus Rooms', desc: 'Reddit rival with verified campus tokens', icon: MessageSquare },
      { id: 'reels', label: 'Study Reels', desc: 'Focus-unlocked swipe cards to save', icon: Film },
    ],
  },
  {
    id: 'career',
    section: '6 · Career Proof',
    title: 'Portfolio, Job Scenarios & Verifiable Links',
    summary:
      'Combines real projects, interview troubleshooting checks, Oral Check scores, and Writing Timelines into one employer-trusted link.',
    primaryRoute: 'career',
    highlights: [
      'Project showcase + real-world debugging scenarios',
      'Unified ledger pulling Oral Check & Writing Desk proof',
      'SHA-256 verifiable share code lookup for recruiters',
    ],
    screens: [
      { id: 'career', label: 'Career Proof', desc: 'Projects, oral scores & share verification', icon: Briefcase },
    ],
  },
  {
    id: 'blueprint',
    section: '7 · Blueprint Mode',
    title: 'Full Ecosystem Map, 22 Competitors, Money & DB',
    summary:
      'Toggle Blueprint mode anytime from the header to inspect market openings, interactive architecture blocks, unit economics, and live SQLite data.',
    primaryRoute: 'architecture',
    highlights: [
      '8-pillar product chain & 22-competitor comparison table',
      'Full-screen 24-block System Map with directional In/Out wires',
      'Editable 3-year Money Planner & live 36-table SQLite explorer',
    ],
    screens: [
      { id: 'picture', label: 'Whole Picture', desc: 'End-to-end A–Z ecosystem overview', icon: Map },
      { id: 'competitors', label: '22 Competitors', desc: 'Gaps across PW, Reddit, IG & Campus sites', icon: Building2 },
      { id: 'architecture', label: 'System Map', desc: 'Full-screen 24-block diagram & inspector', icon: Layers },
      { id: 'money', label: 'Money Plan', desc: 'Interactive pricing & 3-yr revenue sliders', icon: DollarSign },
      { id: 'backend', label: 'Live Backend', desc: 'Live SQLite table & API endpoint inspector', icon: Database },
    ],
  },
];

interface SystemTourProps {
  mode: 'off' | 'guided' | 'overview';
  stepIndex: number;
  activeView: ViewId;
  onChangeMode: (next: 'off' | 'guided' | 'overview') => void;
  onChangeStep: (idx: number) => void;
  onJump: (view: ViewId) => void;
}

export function SystemTour({
  mode,
  stepIndex,
  activeView,
  onChangeMode,
  onChangeStep,
  onJump,
}: SystemTourProps) {
  const safeIndex = Math.max(0, Math.min(stepIndex, TOUR_STOPS.length - 1));
  const stop = TOUR_STOPS[safeIndex];
  const progressPct = Math.round(((safeIndex + 1) / TOUR_STOPS.length) * 100);

  useEffect(() => {
    if (mode !== 'guided') return;
    function onKey(e: KeyboardEvent) {
      const target = document.activeElement as HTMLElement | null;
      const inInput =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');
      if (inInput) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        onChangeMode('off');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        const nextIdx = (safeIndex + 1) % TOUR_STOPS.length;
        onChangeStep(nextIdx);
        onJump(TOUR_STOPS[nextIdx].primaryRoute);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const prevIdx = (safeIndex - 1 + TOUR_STOPS.length) % TOUR_STOPS.length;
        onChangeStep(prevIdx);
        onJump(TOUR_STOPS[prevIdx].primaryRoute);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, safeIndex, onChangeStep, onJump, onChangeMode]);

  function goToStep(idx: number) {
    const wrapped = (idx + TOUR_STOPS.length) % TOUR_STOPS.length;
    onChangeStep(wrapped);
    onJump(TOUR_STOPS[wrapped].primaryRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const guidedCard = (
    <AnimatePresence>
      {mode === 'guided' && (
        <div className="fixed bottom-20 md:bottom-5 right-3 sm:right-5 z-[60] w-[min(94vw,430px)]">
          <motion.aside
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.97 }}
            transition={{ duration: 0.24, ease: FLOW_EASE }}
            aria-label="Interactive System Tour"
            style={{ background: 'var(--bg-elevated)', boxShadow: 'var(--shadow-float)' }}
            className="liquid-glass magic-beam-border max-h-[calc(100dvh-110px)] overflow-y-auto scroll-region rounded-2xl p-4 sm:p-5 space-y-3.5"
          >
            {/* Header & Progress */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 min-w-0">
                  <Compass className="w-4 h-4 text-[var(--accent-cyan)] shrink-0" />
                  <span className="text-[12px] font-bold text-[var(--accent-cyan)] truncate">{stop.section}</span>
                  <span className="num text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--bg-sunken)] text-[var(--ink-secondary)] shrink-0">
                    {safeIndex + 1} / {TOUR_STOPS.length}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onChangeMode('overview')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] hover:border-[var(--accent-action)] text-[11.5px] font-semibold text-[var(--ink-primary)] cursor-pointer transition-colors"
                  >
                    <LayoutGrid className="w-3 h-3 text-[var(--accent-cyan)]" />
                    <span>All 19 Features</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeMode('off')}
                    aria-label="Close system tour"
                    className="p-1.5 rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[var(--ink-secondary)] cursor-pointer transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <ParkProgress value={progressPct} tone="accent" />
            </div>

            {/* Active Chapter Content */}
            <div className="space-y-2">
              <h2 className="text-[16px] font-bold text-[var(--ink-primary)] leading-snug">{stop.title}</h2>
              <p className="text-[12.5px] text-[var(--ink-secondary)] leading-relaxed">{stop.summary}</p>
              <ul className="space-y-1 pt-0.5">
                {stop.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2 text-[12px] text-[var(--ink-primary)]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[var(--tone-win)] shrink-0 mt-0.5" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Direct Screen Pills inside Current Chapter */}
            <div className="pt-2 border-t border-[var(--border-hairline)] space-y-1.5">
              <div className="text-[11px] font-semibold text-[var(--ink-muted)]">Jump within this section</div>
              <div className="flex flex-wrap gap-1.5">
                {stop.screens.map((scr) => {
                  const Icon = scr.icon;
                  const active = scr.id === activeView;
                  return (
                    <button
                      key={scr.id}
                      type="button"
                      onClick={() => onJump(scr.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11.5px] font-semibold cursor-pointer transition-colors ${
                        active
                          ? 'bg-[var(--accent-action)] text-white'
                          : 'bg-[var(--bg-sunken)] text-[var(--ink-secondary)] hover:bg-[var(--accent-soft)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      <Icon className="w-3 h-3 shrink-0" />
                      <span>{scr.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Chapter Stepper Controls */}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
              <button
                type="button"
                onClick={() => goToStep(safeIndex - 1)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-sunken)] hover:bg-[var(--accent-soft)] text-[12px] font-semibold text-[var(--ink-primary)] cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>

              <div className="flex items-center gap-1" aria-label="Tour step indicators">
                {TOUR_STOPS.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Go to ${s.section}`}
                    onClick={() => goToStep(idx)}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === safeIndex ? 'w-5 bg-[var(--accent-action)]' : 'w-1.5 bg-[var(--border-strong)] hover:bg-[var(--ink-muted)]'
                    }`}
                  />
                ))}
              </div>

              {safeIndex < TOUR_STOPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => goToStep(safeIndex + 1)}
                  className="ease-gradient inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[12px] font-semibold text-white cursor-pointer hover:opacity-95 transition-opacity"
                >
                  <span>Next</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onChangeMode('off')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[var(--tone-win)] text-white text-[12px] font-semibold cursor-pointer hover:opacity-95 transition-opacity"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Finish Tour</span>
                </button>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      {typeof document !== 'undefined' ? createPortal(guidedCard, document.body) : guidedCard}

      {/* Full Bird's-Eye Directory Modal of All 7 Sections & 19 Features */}
      <PlanesModal
        open={mode === 'overview'}
        title="Complete OneDesk System Overview (All 19 Features)"
        size="lg"
        onClose={() => onChangeMode('off')}
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[var(--bg-sunken)] text-[12.5px]">
            <span className="text-[var(--ink-secondary)]">
              Click any feature below to open it live, or start the guided step-by-step walkthrough.
            </span>
            <button
              type="button"
              onClick={() => {
                onChangeMode('guided');
                onChangeStep(0);
                onJump(TOUR_STOPS[0].primaryRoute);
              }}
              className="ease-gradient inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold text-white cursor-pointer shrink-0"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Run Step-by-Step Tour</span>
            </button>
          </div>

          <div className="space-y-4">
            {TOUR_STOPS.map((group, gIdx) => (
              <section key={group.id} className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold text-[var(--accent-cyan)]">{group.section}</div>
                    <h4 className="text-[14px] font-bold text-[var(--ink-primary)]">{group.title}</h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeMode('guided');
                      goToStep(gIdx);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-cyan)] text-[11.5px] font-semibold cursor-pointer hover:bg-[var(--accent-action)] hover:text-white transition-colors shrink-0"
                  >
                    Guide Step {gIdx + 1} →
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {group.screens.map((scr) => {
                    const Icon = scr.icon;
                    const active = scr.id === activeView;
                    return (
                      <button
                        key={scr.id}
                        type="button"
                        onClick={() => {
                          onChangeMode('off');
                          onJump(scr.id);
                        }}
                        className={`card-btn p-3 rounded-xl flex items-start justify-between gap-3 text-left cursor-pointer transition-colors ${
                          active
                            ? 'bg-[var(--accent-soft)] border border-[var(--accent-action)]'
                            : 'bg-[var(--bg-sunken)] hover:bg-[var(--accent-soft)]/60'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <Icon className="w-4 h-4 text-[var(--accent-cyan)] shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold text-[var(--ink-primary)]">{scr.label}</div>
                            <div className="text-[11.5px] text-[var(--ink-muted)] mt-0.5">{scr.desc}</div>
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[var(--ink-muted)] shrink-0 mt-1" />
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </div>
      </PlanesModal>
    </>
  );
}
