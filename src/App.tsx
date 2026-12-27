import React, { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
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
  Map,
  MessageSquare,
  Mic,
  Search,
  Wallet,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';
import { apiFetch } from './api';
import {
  AppearanceMenu,
  AuroraBackdrop,
  CraftSkeleton,
  DynamicFocusIsland,
  FLOW_EASE,
  FloatingMagnifyDock,
  PlanesModal,
  SearchField,
} from './components/ui/MotionPrimitives';
import type { AppearanceId, ArchMapState, ThemeMode, ViewId } from './types';
import { SystemTour, TOUR_STOPS } from './components/SystemTour';
import { TodayView } from './views/TodayView';
import { ClassesView } from './views/ClassesView';
import { StudyView } from './views/StudyView';
import { DoubtsView } from './views/DoubtsView';
import { FocusView } from './views/FocusView';
import { IntegrityStudioView } from './views/IntegrityStudioView';
import { CollegesView } from './views/CollegesView';
import { HostelsView } from './views/HostelsView';
import { WalletView } from './views/WalletView';
import { CommunityView } from './views/CommunityView';
import { ReelsView } from './views/ReelsView';
import { CareerView } from './views/CareerView';
import { EcosystemMapView } from './views/EcosystemMapView';
import { MarketMapView } from './views/MarketMapView';
import { ArchitectureView } from './views/ArchitectureView';
import { MoneyPlanView } from './views/MoneyPlanView';
import { BackendView } from './views/BackendView';

type ModeKey = 'home' | 'learn' | 'campus' | 'community' | 'career' | 'builder';

interface SubScreen {
  id: ViewId;
  label: string;
  mode: ModeKey;
  icon: any;
  hint: string;
  groupParent?: ViewId;
}

const SCREENS: SubScreen[] = [
  { id: 'today', label: 'Today', mode: 'home', icon: Home, hint: 'Next study step & daily desk' },

  { id: 'doubts', label: 'Doubts & Vault', mode: 'learn', icon: HelpCircle, hint: 'PW rival: 60s hints & Mistake Vault' },
  { id: 'classes', label: 'Timetable & GPA', mode: 'learn', icon: Calendar, hint: 'Mon-Fri grid & grade math' },
  { id: 'study', label: 'Notes & Cards', mode: 'learn', icon: BookOpen, hint: '3D flashcards & notes' },
  { id: 'focus', label: 'Focus Timer', mode: 'learn', icon: Clock, hint: 'Sprints & Study Reel unlocks' },
  { id: 'exams', label: 'Exams & Integrity', mode: 'learn', icon: GraduationCap, hint: 'Exam Coach, Oral Check & Writing Desk' },
  { id: 'writing', label: 'Writing Desk', mode: 'learn', icon: FileEdit, hint: 'Honest edit history', groupParent: 'exams' },
  { id: 'oral', label: 'Oral Check', mode: 'learn', icon: Mic, hint: '5-min spoken defense', groupParent: 'exams' },

  { id: 'colleges', label: 'Colleges', mode: 'campus', icon: Building2, hint: 'College Dekho rival: zero spam' },
  { id: 'hostels', label: 'Hostels & Bills', mode: 'campus', icon: Home, hint: 'Hostel Dekho rival: verified PGs' },
  { id: 'wallet', label: 'Scholarships & Budget', mode: 'campus', icon: Wallet, hint: 'College costs & monthly aid' },

  { id: 'community', label: 'Campus Rooms', mode: 'community', icon: MessageSquare, hint: 'Reddit rival: verified anonymous' },
  { id: 'reels', label: 'Study Reels', mode: 'community', icon: Film, hint: 'Instagram rival: focus-unlocked' },

  { id: 'career', label: 'Career Proof', mode: 'career', icon: Briefcase, hint: 'Projects, oral scores & verified links' },

  { id: 'picture', label: 'Whole Picture', mode: 'builder', icon: Map, hint: 'Complete A-to-Z visual map' },
  { id: 'competitors', label: '22 Competitors', mode: 'builder', icon: Building2, hint: 'PW, Reddit, IG, Hostels, Colleges' },
  { id: 'architecture', label: 'System Map', mode: 'builder', icon: Layers, hint: '24-block modular v2 blueprint' },
  { id: 'money', label: 'Money Plan', mode: 'builder', icon: DollarSign, hint: 'Editable pricing & growth math' },
  { id: 'backend', label: 'Live Backend', mode: 'builder', icon: Database, hint: '36 SQLite tables & API tester' },
];

const STUDENT_MODES: { key: ModeKey; label: string; icon: any; defaultView: ViewId }[] = [
  { key: 'home', label: 'Today', icon: Home, defaultView: 'today' },
  { key: 'learn', label: 'Learn', icon: BookOpen, defaultView: 'doubts' },
  { key: 'campus', label: 'Campus', icon: Compass, defaultView: 'colleges' },
  { key: 'community', label: 'Rooms', icon: MessageSquare, defaultView: 'community' },
  { key: 'career', label: 'Career', icon: Briefcase, defaultView: 'career' },
];

export default function App() {
  const [view, setView] = useState<ViewId>(() => {
    const hash = window.location.hash.replace(/^#\/?/, '') as ViewId;
    return SCREENS.some((s) => s.id === hash) ? hash : 'today';
  });
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = window.localStorage.getItem('onedesk-theme');
    return saved === 'light' ? 'light' : 'dark';
  });
  const [appearance, setAppearance] = useState<AppearanceId>(() => {
    const saved = window.localStorage.getItem('onedesk-appearance');
    return saved === 'obsidian' || saved === 'sapphire' || saved === 'playful' ? saved : 'carbon';
  });
  const [homeData, setHomeData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdIndex, setCmdIndex] = useState(0);
  const [tourMode, setTourMode] = useState<'off' | 'guided' | 'overview'>('off');
  const [tourStep, setTourStep] = useState(0);
  const [archState, setArchState] = useState<ArchMapState>({
    selectedId: 'gw-vault',
    phaseFilter: 'all',
    query: '',
    zoom: 1,
    panX: 0,
    panY: 0,
    fullscreen: false,
  });
  const [toast, setToast] = useState<string | null>(null);
  const [sseOnline, setSseOnline] = useState(false);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [liveEvents, setLiveEvents] = useState<any[]>([]);

  const [timerPresetSec, setTimerPresetSec] = useState(25 * 60);
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerLabel, setTimerLabel] = useState('SQL indexing lab');

  const updateArchState = useCallback((patch: Partial<ArchMapState>) => {
    setArchState((prev) => ({ ...prev, ...patch }));
  }, []);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((c) => (c === msg ? null : c)), 2600);
  }, []);

  const startTour = useCallback(
    (targetMode: 'guided' | 'overview' = 'guided') => {
      setCmdOpen(false);
      if (targetMode === 'guided') {
        setTourStep(0);
        setTourMode('guided');
        setView(TOUR_STOPS[0].primaryRoute);
      } else {
        setTourMode('overview');
      }
    },
    []
  );

  const loadHome = useCallback(async () => {
    try {
      setHomeData(await apiFetch('/api/home'));
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Could not reach backend server.');
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-appearance', appearance);
    window.localStorage.setItem('onedesk-theme', theme);
    window.localStorage.setItem('onedesk-appearance', appearance);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      const darkHex =
        appearance === 'obsidian'
          ? '#0c0d10'
          : appearance === 'sapphire'
          ? '#080c17'
          : appearance === 'playful'
          ? '#120914'
          : '#0d1017';
      const lightHex =
        appearance === 'obsidian'
          ? '#faf9f5'
          : appearance === 'sapphire'
          ? '#f2f5fb'
          : appearance === 'playful'
          ? '#fff7fb'
          : '#f6f7f9';
      meta.setAttribute('content', theme === 'dark' ? darkHex : lightHex);
    }
  }, [theme, appearance]);

  useEffect(() => {
    const targetHash = `#/${view}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  }, [view]);

  useEffect(() => {
    function onHashChange() {
      const next = window.location.hash.replace(/^#\/?/, '') as ViewId;
      if (SCREENS.some((s) => s.id === next)) {
        setView((prev) => {
          if (prev !== next && next !== 'architecture') {
            setArchState((a) => (a.fullscreen ? { ...a, fullscreen: false } : a));
          }
          return next;
        });
      }
    }
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    loadHome();
  }, [loadHome]);

  useEffect(() => {
    const onNet = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', onNet);
    window.addEventListener('offline', onNet);
    return () => {
      window.removeEventListener('online', onNet);
      window.removeEventListener('offline', onNet);
    };
  }, []);

  useEffect(() => {
    const es = new EventSource('/api/events');
    es.onopen = () => setSseOnline(true);
    es.onmessage = (m) => {
      try {
        setLiveEvents((prev) => [JSON.parse(m.data), ...prev].slice(0, 20));
      } catch {
        // ignore keepalive
      }
    };
    es.onerror = () => setSseOnline(false);
    return () => es.close();
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((s) => {
        if (s <= 1) {
          setTimerRunning(false);
          apiFetch('/api/focus/sessions', {
            method: 'POST',
            body: JSON.stringify({ minutes: Math.round(timerPresetSec / 60), task_label: timerLabel }),
          }).then(() => {
            notify('Sprint done! +3 Study Reels unlocked');
            loadHome();
          });
          return timerPresetSec;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerPresetSec, timerLabel, loadHome, notify]);

  function navigateTo(next: ViewId) {
    if (next !== 'architecture') {
      setArchState((prev) => (prev.fullscreen ? { ...prev, fullscreen: false } : prev));
    }
    setView(next);
    setCmdOpen(false);
  }

  const activeScreen = SCREENS.find((s) => s.id === view) || SCREENS[0];
  const activeMode = activeScreen.mode;
  const activeGroupId = activeScreen.groupParent || activeScreen.id;
  const modeTabs = SCREENS.filter((s) => s.mode === activeMode && !s.groupParent);
  const filteredCmd = SCREENS.filter(
    (s) => !cmdQuery.trim() || `${s.label} ${s.hint}`.toLowerCase().includes(cmdQuery.trim().toLowerCase())
  );

  useEffect(() => {
    setCmdIndex((idx) => (filteredCmd.length === 0 ? 0 : Math.min(idx, filteredCmd.length - 1)));
  }, [filteredCmd.length]);

  useEffect(() => {
    if (!cmdOpen) return;
    function onCmdKey(e: KeyboardEvent) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setCmdIndex((i) => (filteredCmd.length ? (i + 1) % filteredCmd.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setCmdIndex((i) => (filteredCmd.length ? (i - 1 + filteredCmd.length) % filteredCmd.length : 0));
      } else if (e.key === 'Enter' && filteredCmd[cmdIndex]) {
        const target = document.activeElement as HTMLElement | null;
        if (!target || target.tagName === 'INPUT') {
          e.preventDefault();
          navigateTo(filteredCmd[cmdIndex].id);
        }
      }
    }
    window.addEventListener('keydown', onCmdKey);
    return () => window.removeEventListener('keydown', onCmdKey);
  }, [cmdOpen, filteredCmd, cmdIndex]);

  return (
    <div className="min-h-screen relative text-[var(--ink-primary)] flex flex-col overflow-x-clip">
      {/* Aceternity Aurora + Magic UI Grid Atmosphere */}
      <AuroraBackdrop />

      {/* Top Glass Bar */}
      <header className="sticky top-0 z-30 liquid-glass border-b border-[var(--border-hairline)]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 min-h-14 py-1.5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigateTo('today')}
            className="card-btn flex items-center gap-2.5 text-left cursor-pointer shrink-0 rounded-xl px-1 py-0.5"
          >
            <div
              className="w-8 h-8 rounded-xl text-white flex items-center justify-center shrink-0"
              style={{ background: 'linear-gradient(135deg, var(--accent-action), var(--accent-cyan))' }}
            >
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[15px] font-extrabold tracking-tight leading-none">OneDesk</div>
              <div className="text-[11px] text-[var(--ink-muted)] mt-0.5">Student OS</div>
            </div>
          </button>

          {/* Desktop Smooth UI Sliding Student Mode Switcher */}
          <nav aria-label="Primary modes" className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-hairline)]">
            {STUDENT_MODES.map((m) => {
              const Icon = m.icon;
              const active = m.key === activeMode;
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => navigateTo(m.defaultView)}
                  className={`relative px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 text-[12.5px] cursor-pointer transition-colors ${
                    active ? 'text-white font-semibold' : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="top-mode-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg ease-gradient"
                    />
                  )}
                  <Icon className="relative z-10 w-3.5 h-3.5" />
                  <span className="relative z-10">{m.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Utilities: Tour, Blueprint Toggle, Search, Live Status, Appearance */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => (tourMode === 'off' ? startTour('guided') : setTourMode('off'))}
              aria-pressed={tourMode !== 'off'}
              aria-label="Start Full System Tour"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[12px] font-semibold cursor-pointer transition-colors ${
                tourMode !== 'off'
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-action)] text-[var(--accent-cyan)]'
                  : 'bg-[var(--bg-sunken)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:border-[var(--accent-action)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{tourMode !== 'off' ? 'Tour On' : 'Tour'}</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo(activeMode === 'builder' ? 'today' : 'picture')}
              aria-pressed={activeMode === 'builder'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[12px] font-semibold cursor-pointer transition-colors ${
                activeMode === 'builder'
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-action)] text-[var(--accent-cyan)]'
                  : 'bg-[var(--bg-sunken)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:border-[var(--accent-action)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{activeMode === 'builder' ? 'Student OS' : 'Blueprint'}</span>
            </button>
            <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[var(--bg-sunken)] border border-[var(--border-hairline)] text-[var(--ink-secondary)]">
              {isOnline ? <Wifi className="w-3 h-3 text-[var(--tone-win)]" /> : <WifiOff className="w-3 h-3 text-[var(--tone-warn)]" />}
              {isOnline ? (sseOnline ? 'Live' : 'Online') : 'Offline'}
            </span>
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-hairline)] hover:border-[var(--accent-action)] text-[12px] text-[var(--ink-secondary)] cursor-pointer transition-colors"
            >
              <Search className="w-3.5 h-3.5 text-[var(--accent-cyan)]" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden sm:inline num text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-surface-solid)] border border-[var(--border-hairline)]">
                Ctrl K
              </kbd>
            </button>
            <AppearanceMenu
              theme={theme}
              appearance={appearance}
              onChangeTheme={setTheme}
              onChangeAppearance={setAppearance}
            />
          </div>
        </div>

        {/* Sub-tab Ribbon inside current Mode */}
        {modeTabs.length > 1 && (
          <nav aria-label="Section tabs" className="max-w-[1320px] mx-auto px-4 sm:px-6 pb-2.5 pt-1 flex items-center gap-1.5 overflow-x-auto scroll-region">
            {modeTabs.map((t) => {
              const Icon = t.icon;
              const active = t.id === activeGroupId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => navigateTo(t.id)}
                  className={`relative inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[12px] whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
                    active ? 'text-[var(--ink-primary)] font-bold' : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="sub-tab-bg"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-action)]/40"
                    />
                  )}
                  <Icon className={`relative z-10 w-3.5 h-3.5 ${active ? 'text-[var(--accent-cyan)]' : ''}`} />
                  <span className="relative z-10">{t.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Main Fluid Stage */}
      <main className="relative z-10 flex-1 max-w-[1260px] w-full mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeGroupId}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: FLOW_EASE }}
          >
            {error ? (
              <div className="craft-panel p-6 space-y-2 border-[var(--tone-risk)]/40">
                <h2 className="text-[16px] font-bold text-[var(--tone-risk)]">Server not running</h2>
                <p className="text-[13px] text-[var(--ink-secondary)]">
                  {error}. Start the app with <code className="num">npm run server</code> or <code className="num">npm run dev</code>.
                </p>
              </div>
            ) : !homeData && view === 'today' ? (
              <CraftSkeleton rows={4} />
            ) : (
              <>
                {view === 'today' && homeData && (
                  <TodayView
                    data={homeData}
                    onRefresh={loadHome}
                    onNavigate={navigateTo}
                    onNotify={notify}
                    onStartTour={() => startTour('guided')}
                    onOpenOverview={() => startTour('overview')}
                  />
                )}
                {view === 'classes' && <ClassesView onNotify={notify} />}
                {view === 'study' && <StudyView onNotify={notify} />}
                {view === 'doubts' && <DoubtsView onNotify={notify} />}
                {view === 'focus' && (
                  <FocusView
                    timerSeconds={timerSeconds}
                    timerRunning={timerRunning}
                    timerLabel={timerLabel}
                    onSetPreset={(m) => {
                      setTimerRunning(false);
                      setTimerPresetSec(m * 60);
                      setTimerSeconds(m * 60);
                    }}
                    onSetLabel={setTimerLabel}
                    onToggleTimer={() => setTimerRunning((r) => !r)}
                    onResetTimer={() => {
                      setTimerRunning(false);
                      setTimerSeconds(timerPresetSec);
                    }}
                    onLogComplete={async (mins) => {
                      await apiFetch('/api/focus/sessions', {
                        method: 'POST',
                        body: JSON.stringify({ minutes: mins, task_label: timerLabel }),
                      });
                      notify(`Logged ${mins} min sprint (+3 Study Reels)`);
                      loadHome();
                    }}
                    onNotify={notify}
                  />
                )}
                {(view === 'exams' || view === 'oral' || view === 'writing') && (
                  <IntegrityStudioView subView={view} onSelectSubView={navigateTo} onNotify={notify} />
                )}
                {view === 'colleges' && <CollegesView onNotify={notify} />}
                {view === 'hostels' && <HostelsView onNotify={notify} />}
                {view === 'wallet' && <WalletView onNotify={notify} />}
                {view === 'community' && <CommunityView onNotify={notify} />}
                {view === 'reels' && <ReelsView onNotify={notify} onOpenFocus={() => navigateTo('focus')} />}
                {view === 'career' && <CareerView onNotify={notify} />}
                {view === 'picture' && homeData && <EcosystemMapView facts={homeData.facts} gaps={homeData.gaps} counts={homeData.stats} onNavigate={navigateTo} />}
                {view === 'competitors' && <MarketMapView onNotify={notify} />}
                {view === 'architecture' && <ArchitectureView mapState={archState} onChangeMapState={updateArchState} />}
                {view === 'money' && <MoneyPlanView onNotify={notify} />}
                {view === 'backend' && <BackendView liveEvents={liveEvents} />}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Cult UI Floating Focus Island (above dock) */}
      {(timerRunning || (timerSeconds !== timerPresetSec && view !== 'focus')) && (
        <DynamicFocusIsland
          secondsLeft={timerSeconds}
          running={timerRunning}
          taskLabel={timerLabel}
          onToggle={() => setTimerRunning((r) => !r)}
          onReset={() => {
            setTimerRunning(false);
            setTimerSeconds(timerPresetSec);
          }}
          onOpenFocus={() => navigateTo('focus')}
        />
      )}

      {/* Mobile Magnification Bottom Dock (hidden on md+ desktop where sticky header lives) */}
      <FloatingMagnifyDock
        items={STUDENT_MODES.map((m) => ({ id: m.key, label: m.label, icon: m.icon }))}
        activeId={activeMode}
        onSelect={(mKey: ModeKey) => {
          const mode = STUDENT_MODES.find((m) => m.key === mKey);
          if (mode) navigateTo(mode.defaultView);
        }}
      />

      {toast && (
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          role="status"
          className="fixed bottom-20 md:bottom-5 right-4 z-50 px-4 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--accent-action)]/40 text-[13px] font-medium flex items-center gap-2"
          style={{ boxShadow: 'var(--shadow-float)' }}
        >
          <CheckCircle2 className="w-4 h-4 text-[var(--tone-win)] shrink-0" />
          <span>{toast}</span>
        </motion.div>
      )}

      <PlanesModal
        open={cmdOpen}
        title="Jump Anywhere in OneDesk"
        size="command"
        onClose={() => {
          setCmdOpen(false);
          setCmdQuery('');
          setCmdIndex(0);
        }}
        topSlot={
          <SearchField
            autoFocus
            label="Search screens and tools"
            value={cmdQuery}
            onChange={(v) => {
              setCmdQuery(v);
              setCmdIndex(0);
            }}
            placeholder="Search colleges, hostels, doubts, flashcards, reels, map..."
          />
        }
      >
        <div role="listbox" aria-label="OneDesk screens" className="space-y-1">
          {(!cmdQuery.trim() || 'full system tour overview guide sections features'.includes(cmdQuery.trim().toLowerCase()) || 'tour overview guide'.split(' ').some((w) => w.includes(cmdQuery.trim().toLowerCase()))) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pb-2 mb-2 border-b border-[var(--border-hairline)]">
              <button
                type="button"
                onClick={() => startTour('guided')}
                className="card-btn px-3 py-2 rounded-xl bg-[var(--accent-soft)] hover:bg-[var(--accent-action)] hover:text-white flex items-center gap-2.5 text-left text-[12.5px] font-semibold text-[var(--accent-cyan)] cursor-pointer transition-colors"
              >
                <Compass className="w-4 h-4 shrink-0" />
                <div>
                  <div>Start Interactive Tour</div>
                  <div className="text-[11px] opacity-80 font-normal">7-step guided walkthrough</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => startTour('overview')}
                className="card-btn px-3 py-2 rounded-xl bg-[var(--bg-sunken)] hover:bg-[var(--accent-soft)] flex items-center gap-2.5 text-left text-[12.5px] font-semibold text-[var(--ink-primary)] cursor-pointer transition-colors"
              >
                <Layers className="w-4 h-4 text-[var(--accent-cyan)] shrink-0" />
                <div>
                  <div>All 19 Features Overview</div>
                  <div className="text-[11px] text-[var(--ink-muted)] font-normal">Bird&apos;s-eye section map</div>
                </div>
              </button>
            </div>
          )}
          {filteredCmd.length === 0 ? (
            <div className="py-10 text-center text-[13px] text-[var(--ink-muted)]">
              No matching screen for &ldquo;{cmdQuery}&rdquo;. Try colleges, doubts, wallet, or map.
            </div>
          ) : (
            filteredCmd.map((item, idx) => {
              const Icon = item.icon;
              const selected = idx === cmdIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onMouseEnter={() => setCmdIndex(idx)}
                  onClick={() => navigateTo(item.id)}
                  className={`card-btn w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                    selected
                      ? 'bg-[var(--accent-soft)] border border-[var(--accent-action)]/45'
                      : 'border border-transparent hover:bg-[var(--accent-soft)]/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 text-[var(--accent-cyan)] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-semibold truncate">{item.label}</div>
                      <div className="text-[11.5px] text-[var(--ink-muted)] truncate">{item.hint}</div>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-[var(--ink-muted)] capitalize shrink-0">{item.mode}</span>
                </button>
              );
            })
          )}
        </div>
      </PlanesModal>

      <SystemTour
        mode={tourMode}
        stepIndex={tourStep}
        activeView={view}
        onChangeMode={setTourMode}
        onChangeStep={setTourStep}
        onJump={navigateTo}
      />
    </div>
  );
}
