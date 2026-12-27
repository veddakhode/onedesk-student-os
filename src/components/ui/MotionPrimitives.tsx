import React, { useEffect, useId, useRef, useState } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from 'motion/react';
import { Check, ChevronDown, Flame, Mic, Moon, Palette, Pause, Play, RotateCcw, Search, Sparkles, Sun, X } from 'lucide-react';
import type { AppearanceId, ThemeMode } from '../../types';

export const FLOW_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** 01 · Aceternity UI + Magic UI: AuroraBackdrop */
export function AuroraBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="aurora-layer absolute -inset-[12%]" />
      <div className="magic-grid-bg absolute inset-0" />
    </div>
  );
}

/** 02 · Magic UI: AuroraText */
export function AuroraText({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <span className={`aurora-text ${className}`}>{children}</span>;
}

/** 03 · Spell UI: BlurReveal */
export function BlurReveal({
  children,
  delay = 0,
  className = '',
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.34, delay, ease: FLOW_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** 04 · Magic UI: NumberTicker */
export function NumberTicker({
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
}) {
  const [display, setDisplay] = useState(value);
  useEffect(() => {
    const start = display;
    const diff = value - start;
    if (Math.abs(diff) < 0.01) {
      setDisplay(value);
      return;
    }
    let frame = 0;
    const totalFrames = 18;
    let raf = 0;
    const tick = () => {
      frame += 1;
      const progress = 1 - Math.pow(1 - frame / totalFrames, 3);
      setDisplay(start + diff * progress);
      if (frame < totalFrames) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  const formatted = decimals > 0 ? display.toFixed(decimals) : Math.round(display).toLocaleString();
  return (
    <span className="num">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

/** 05 · Aceternity UI: SpotlightCard (GPU lift + subtle radial glow, no heavy 3D reflow on scroll) */
export function SpotlightCard({
  children,
  className = '',
  onClick,
  beam = false,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  beam?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0, active: false });

  return (
    <motion.div
      ref={ref}
      onClick={onClick}
      whileHover={onClick ? { y: -2 } : undefined}
      whileTap={onClick ? { scale: 0.99 } : undefined}
      transition={{ duration: 0.22, ease: FLOW_EASE }}
      onMouseMove={(e) => {
        const rect = ref.current?.getBoundingClientRect();
        if (!rect) return;
        setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top, active: true });
      }}
      onMouseLeave={() => setPos((p) => ({ ...p, active: false }))}
      className={`craft-panel relative overflow-hidden ${beam ? 'magic-beam-border' : ''} ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity: pos.active ? 1 : 0,
          background: `radial-gradient(240px circle at ${pos.x}px ${pos.y}px, var(--spotlight-glow), transparent 72%)`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
}

/** 06 · Smooth UI: Ease-Gradient FlowButton */
export function FlowButton({
  children,
  onClick,
  type = 'button',
  disabled = false,
  className = '',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  className?: string;
}) {
  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={disabled}
      whileHover={{ y: -1, scale: 1.02 }}
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.18, ease: FLOW_EASE }}
      className={`ease-gradient whitespace-nowrap inline-flex items-center justify-center gap-2 px-4 h-10 rounded-xl text-[13px] font-semibold text-white cursor-pointer disabled:opacity-50 ${className}`}
    >
      {children}
    </motion.button>
  );
}

/** Shared Search Box (fixed height, clear button, zero corner/width overflow) */
export function SearchField({
  value,
  onChange,
  placeholder,
  label,
  className = '',
  autoFocus = false,
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
  label: string;
  className?: string;
  autoFocus?: boolean;
}) {
  return (
    <div className={`relative flex items-center w-full min-w-[180px] h-10 ${className}`}>
      <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 pointer-events-none shrink-0" />
      <input
        type="text"
        role="searchbox"
        autoFocus={autoFocus}
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full h-full rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-hairline)] focus:border-[var(--accent-action)] pl-10 pr-9 text-[13px] font-medium text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition-colors"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 w-6 h-6 rounded-md flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

/** 07 · Aceternity UI: FlipCard3D */
export function FlipCard3D({
  front,
  back,
  flipped,
  onToggle,
}: {
  front: React.ReactNode;
  back: React.ReactNode;
  flipped: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="perspective-1000 w-full">
      <button
        type="button"
        onClick={onToggle}
        className="card-btn relative w-full min-h-[240px] text-left focus-visible:outline-2 cursor-pointer"
        aria-label={flipped ? 'Show question front' : 'Reveal flashcard answer'}
      >
        <motion.div
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ duration: 0.45, ease: FLOW_EASE }}
          className="preserve-3d relative w-full min-h-[240px]"
        >
          <div className="backface-hidden craft-panel magic-beam-border absolute inset-0 p-6 flex flex-col justify-between">
            <span className="text-[12px] font-semibold text-[var(--accent-cyan)]">Question · tap to flip</span>
            <div className="text-[19px] font-bold text-[var(--ink-primary)] leading-snug">{front}</div>
            <span className="text-[12px] font-medium text-[var(--ink-muted)]">3D Recall Card</span>
          </div>
          <div
            className="backface-hidden rotate-y-180 craft-panel absolute inset-0 p-6 flex flex-col justify-between border-[var(--tone-win)]"
            style={{ background: 'linear-gradient(155deg, var(--bg-surface-solid), var(--tone-win-soft))' }}
          >
            <span className="text-[12px] font-semibold text-[var(--tone-win)]">Answer</span>
            <div className="text-[16px] text-[var(--ink-primary)] leading-relaxed">{back}</div>
            <span className="text-[12px] font-medium text-[var(--ink-muted)]">Rate below to schedule review</span>
          </div>
        </motion.div>
      </button>
    </div>
  );
}

/** 08 · Spell UI: VoiceOrbPulse + GPU-only scaleY Equalizer + ShimmerPill */
export function VoiceOrbPulse({ listening, label }: { listening: boolean; label: string }) {
  return (
    <div className="inline-flex items-center gap-3">
      <div className="relative w-11 h-11 flex items-center justify-center shrink-0">
        <motion.span
          aria-hidden="true"
          animate={listening ? { scale: [1, 1.45, 1], opacity: [0.6, 0.1, 0.6] } : { scale: 1, opacity: 0.2 }}
          transition={{ duration: 1.4, repeat: listening ? Infinity : 0, ease: 'easeInOut' }}
          className="absolute inset-0 rounded-full ease-gradient"
        />
        <span className="relative z-10 w-9 h-9 rounded-full flex items-center justify-center text-white ease-gradient">
          <Mic className="w-4 h-4" />
        </span>
      </div>
      <div className="space-y-1">
        <div className="text-[13px] font-semibold text-[var(--ink-primary)]">{label}</div>
        <div className="flex items-end gap-1 h-3">
          {[0.4, 0.9, 0.6, 1, 0.5, 0.8].map((s, i) => (
            <motion.span
              key={i}
              style={{ originY: 1 }}
              animate={listening ? { scaleY: [0.35, s, 0.35] } : { scaleY: 0.35 }}
              transition={{ duration: 0.65, delay: i * 0.08, repeat: listening ? Infinity : 0, ease: 'easeInOut' }}
              className="w-1 h-3 rounded-full bg-[var(--accent-cyan)]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function ShimmerPill({ children }: { children: React.ReactNode }) {
  return (
    <span className="spell-shimmer inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold bg-[var(--accent-soft)] text-[var(--accent-action)] border border-[var(--accent-action)]/25 whitespace-nowrap">
      <Sparkles className="w-3 h-3 shrink-0" />
      <span>{children}</span>
    </span>
  );
}

/** 09 · Restraint Streak Pill (JetBrains Mono, replaces novelty pixel font) */
export function PixelStreakBadge({ streakDays, xp }: { streakDays: number; xp: number }) {
  const level = Math.floor(xp / 500) + 1;
  const pct = Math.round(((xp % 500) / 500) * 100);
  return (
    <div className="inline-flex items-center gap-3 px-3 py-1.5 rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-hairline)] text-[11.5px] font-semibold text-[var(--ink-primary)] whitespace-nowrap num">
      <span className="inline-flex items-center gap-1 text-[var(--tone-warn)] font-bold">
        <Flame className="w-3.5 h-3.5" />
        <span>{streakDays}d streak</span>
      </span>
      <span className="text-[var(--ink-muted)]">·</span>
      <span className="text-[var(--accent-cyan)] font-bold">Lv.{level}</span>
      <div className="w-12 h-1.5 rounded-full bg-[var(--bg-surface-solid)] overflow-hidden">
        <div className="h-full rounded-full bg-[var(--tone-win)]" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-[var(--ink-secondary)]">{xp} XP</span>
    </div>
  );
}

/** 10 · Smooth UI + Park UI: SlidingTabs */
export function ParkSegmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (val: T) => void;
  label: string;
}) {
  const uid = useId();
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex flex-wrap p-1 rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-hairline)] gap-1"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            aria-pressed={active}
            className={`relative px-3.5 py-1.5 rounded-lg text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
              active ? 'text-white font-semibold' : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {active && (
              <motion.span
                layoutId={`seg-pill-${uid}`}
                transition={{ duration: 0.28, ease: FLOW_EASE }}
                className="absolute inset-0 rounded-lg ease-gradient"
              />
            )}
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function ParkProgress({
  value,
  tone = 'accent',
}: {
  value: number;
  tone?: 'accent' | 'win' | 'warn' | 'risk';
}) {
  const clamped = Math.min(100, Math.max(0, value));
  const bg =
    tone === 'win'
      ? 'linear-gradient(90deg, #059669 0%, #10b981 55%, #0ea5e9 100%)'
      : tone === 'warn'
      ? 'linear-gradient(90deg, #d97706 0%, #f59e0b 60%, #fbbf24 100%)'
      : tone === 'risk'
      ? 'var(--tone-risk)'
      : 'linear-gradient(90deg, #2563eb 0%, #3b82f6 55%, #0ea5e9 100%)';
  return (
    <div className="w-full h-2.5 rounded-full bg-[var(--bg-sunken)] border border-[var(--border-hairline)] overflow-hidden">
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: clamped / 100 }}
        style={{ originX: 0, background: bg }}
        transition={{ duration: 0.45, ease: FLOW_EASE }}
        className="w-full h-full rounded-full"
      />
    </div>
  );
}

/** 11 · Smooth UI: GPU-friendly CSS Grid Accordion with contained internal scroll */
export function SmoothAccordion({
  title,
  subtitle,
  defaultOpen = false,
  children,
}: {
  title: string;
  subtitle?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="craft-panel overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="card-btn w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[var(--bg-sunken)]/60 transition-colors"
      >
        <div className="min-w-0">
          <div className="text-[14px] font-semibold text-[var(--ink-primary)]">{title}</div>
          {subtitle && <div className="text-[12px] font-medium text-[var(--ink-muted)]">{subtitle}</div>}
        </div>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.22, ease: FLOW_EASE }} className="shrink-0">
          <ChevronDown className="w-4 h-4 text-[var(--ink-muted)]" />
        </motion.span>
      </button>
      <div className="accordion-grid" data-open={open}>
        <div className="accordion-inner">
          <div className="px-4 pb-4 pt-2 border-t border-[var(--border-hairline)] max-h-[280px] overflow-y-auto scroll-region">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

/** 12 · Cult UI: DynamicFocusIsland */
export function DynamicFocusIsland({
  secondsLeft,
  running,
  taskLabel,
  onToggle,
  onReset,
  onOpenFocus,
}: {
  secondsLeft: number;
  running: boolean;
  taskLabel: string;
  onToggle: () => void;
  onReset: () => void;
  onOpenFocus: () => void;
}) {
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <motion.div
      layout
      initial={{ y: 20, opacity: 0, scale: 0.94 }}
      animate={{ y: 0, opacity: 1, scale: 1 }}
      transition={{ duration: 0.28, ease: FLOW_EASE }}
      className="liquid-glass fixed bottom-20 left-1/2 -translate-x-1/2 z-40 rounded-full px-4 py-2 flex items-center gap-3 max-w-[calc(100vw-24px)]"
    >
      <span className={`w-2 h-2 rounded-full shrink-0 ${running ? 'bg-[var(--tone-win)] animate-pulse' : 'bg-[var(--tone-warn)]'}`} />
      <button type="button" onClick={onOpenFocus} className="text-[12px] font-semibold hover:underline truncate max-w-[140px] cursor-pointer">
        {taskLabel}
      </button>
      <span className="num text-[14px] font-extrabold text-[var(--accent-cyan)] shrink-0">
        {mins}:{secs}
      </span>
      <button
        type="button"
        onClick={onToggle}
        aria-label={running ? 'Pause focus timer' : 'Start focus timer'}
        className="w-7 h-7 rounded-full text-white flex items-center justify-center cursor-pointer ease-gradient shrink-0"
      >
        {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
      </button>
      <button
        type="button"
        onClick={onReset}
        aria-label="Reset timer"
        className="w-7 h-7 rounded-full bg-[var(--bg-sunken)] border border-[var(--border-hairline)] flex items-center justify-center cursor-pointer shrink-0"
      >
        <RotateCcw className="w-3.5 h-3.5" />
      </button>
    </motion.div>
  );
}

/** 13 · Magic UI: FloatingMagnifyDock */
function DockIcon({
  item,
  active,
  mouseX,
  onSelect,
}: {
  item: { id: string; label: string; icon: any };
  active: boolean;
  mouseX: any;
  onSelect: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const distance = useTransform(mouseX, (val: number) => {
    const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
    return val - bounds.x - bounds.width / 2;
  });
  const widthSync = useTransform(distance, [-110, 0, 110], [42, 58, 42]);
  const width = useSpring(widthSync, { mass: 0.12, stiffness: 240, damping: 18 });
  const Icon = item.icon;

  return (
    <motion.button
      ref={ref}
      type="button"
      onClick={onSelect}
      style={{ width }}
      whileTap={{ scale: 0.92 }}
      aria-label={item.label}
      className={`group relative h-[42px] rounded-xl flex items-center justify-center cursor-pointer transition-colors ${
        active
          ? 'text-white'
          : 'bg-[var(--bg-sunken)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] border border-[var(--border-hairline)]'
      }`}
    >
      {active && <motion.span layoutId="dock-active-bg" transition={{ duration: 0.28, ease: FLOW_EASE }} className="absolute inset-0 rounded-xl ease-gradient" />}
      <Icon className="relative z-10 w-4 h-4 shrink-0" />
      <span className="pointer-events-none absolute -top-9 px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[11px] font-semibold text-[var(--ink-primary)] opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-md">
        {item.label}
      </span>
    </motion.button>
  );
}

export function FloatingMagnifyDock({
  items,
  activeId,
  onSelect,
}: {
  items: { id: string; label: string; icon: any }[];
  activeId: string;
  onSelect: (id: any) => void;
}) {
  const mouseX = useMotionValue(Infinity);

  return (
    <motion.nav
      aria-label="Floating mobile navigation"
      onMouseMove={(e) => mouseX.set(e.pageX)}
      onMouseLeave={() => mouseX.set(Infinity)}
      className="md:hidden liquid-glass fixed bottom-3 left-1/2 -translate-x-1/2 z-40 px-2.5 py-2 rounded-2xl flex items-end gap-2 max-w-[calc(100vw-24px)] overflow-x-auto scroll-region"
    >
      {items.map((item) => (
        <DockIcon
          key={item.id}
          item={item}
          active={item.id === activeId}
          mouseX={mouseX}
          onSelect={() => onSelect(item.id)}
        />
      ))}
    </motion.nav>
  );
}

/** 14 · Smooth UI + Planes: SmoothPanel, CraftSkeleton, & Hardened PlanesModal */
export function SmoothPanel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: FLOW_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function CraftSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="craft-panel p-6 space-y-3" aria-busy="true">
      <div className="h-6 w-52 rounded-lg bg-[var(--bg-sunken)] animate-pulse" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-14 w-full rounded-xl bg-[var(--bg-sunken)] animate-pulse" />
      ))}
    </div>
  );
}

export function PlanesModal({
  open,
  title,
  onClose,
  size = 'md',
  topSlot,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  size?: 'md' | 'lg' | 'command';
  topSlot?: React.ReactNode;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onEsc, true);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onEsc, true);
    };
  }, [open, onClose]);

  const sizeClasses =
    size === 'command'
      ? 'w-[min(94vw,600px)] h-[min(78dvh,520px)] min-h-[340px]'
      : size === 'lg'
      ? 'w-[min(94vw,680px)] max-h-[85dvh] min-h-[260px]'
      : 'w-[min(94vw,540px)] max-h-[85dvh] min-h-[240px]';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: FLOW_EASE }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
        >
          <motion.div
            initial={{ scale: 0.96, y: 10 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.97, y: 6 }}
            transition={{ duration: 0.24, ease: FLOW_EASE }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            style={{ background: 'var(--bg-elevated)' }}
            className={`liquid-glass magic-beam-border rounded-2xl flex flex-col overflow-hidden ${sizeClasses}`}
          >
            {/* Fixed Non-Scrolling Modal Header */}
            <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between gap-3 shrink-0">
              <h3 className="text-[16px] font-bold text-[var(--ink-primary)] truncate">{title}</h3>
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-lg text-[12px] font-semibold border border-[var(--border-hairline)] hover:bg-[var(--bg-sunken)] cursor-pointer shrink-0"
              >
                Close
              </button>
            </div>

            {/* Optional Fixed Search / Control Bar */}
            {topSlot && (
              <div className="px-5 py-3 border-b border-[var(--border-hairline)] shrink-0 bg-[var(--bg-sunken)]/50">
                {topSlot}
              </div>
            )}

            {/* Dedicated Internal Scroll Body — cleanly inset from rounded edges */}
            <div className="flex-1 min-h-0 overflow-y-auto scroll-region px-5 py-4 space-y-4">
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const APPEARANCE_PRESETS: {
  id: AppearanceId;
  name: string;
  note: string;
  swatches: string[];
}[] = [
  {
    id: 'carbon',
    name: 'Studio Carbon',
    note: 'Calm carbon & cobalt workspace (Default)',
    swatches: ['#0d1017', '#2f6fed', '#1fa971'],
  },
  {
    id: 'obsidian',
    name: 'Obsidian & Paper',
    note: 'Warm ivory reading & indigo focus',
    swatches: ['#faf9f5', '#4f46e5', '#10b981'],
  },
  {
    id: 'sapphire',
    name: 'Refined Sapphire',
    note: 'Crisp ocean frost & sky accents',
    swatches: ['#080c17', '#3b82f6', '#0ea5e9'],
  },
  {
    id: 'playful',
    name: 'Playful UI',
    note: 'Electric blue, pink, lime, burgundy & orange',
    swatches: ['#0096FF', '#FF69B4', '#CCFF00', '#800020', '#FF5733'],
  },
];

/** 15 · Bounded Appearance Switcher (4 Palettes × Dark / Light) */
export function AppearanceMenu({
  theme,
  appearance,
  onChangeTheme,
  onChangeAppearance,
}: {
  theme: ThemeMode;
  appearance: AppearanceId;
  onChangeTheme: (t: ThemeMode) => void;
  onChangeAppearance: (a: AppearanceId) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const activePreset = APPEARANCE_PRESETS.find((p) => p.id === appearance) || APPEARANCE_PRESETS[0];

  useEffect(() => {
    if (!open) return;
    function onDocDown(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onDocDown);
    window.addEventListener('keydown', onEsc, true);
    return () => {
      document.removeEventListener('mousedown', onDocDown);
      window.removeEventListener('keydown', onEsc, true);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Appearance and theme settings"
        className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-hairline)] hover:border-[var(--accent-action)] text-[12px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
      >
        <Palette className="w-3.5 h-3.5 text-[var(--accent-action)]" />
        <span className="hidden lg:inline font-medium">{activePreset.name}</span>
        {theme === 'dark' ? (
          <Moon className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
        ) : (
          <Sun className="w-3.5 h-3.5 text-[var(--tone-warn)]" />
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.18, ease: FLOW_EASE }}
            role="dialog"
            aria-label="Choose appearance and mode"
            style={{ background: 'var(--bg-elevated)' }}
            className="liquid-glass absolute right-0 top-full mt-2 z-50 w-[min(92vw,328px)] max-h-[75dvh] overflow-y-auto scroll-region rounded-2xl p-3.5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-hairline)]">
              <span className="text-[12.5px] font-bold text-[var(--ink-primary)]">Appearance</span>
              <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={() => onChangeTheme('dark')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11.5px] font-semibold cursor-pointer transition-colors ${
                    theme === 'dark'
                      ? 'bg-[var(--accent-action)] text-white'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <Moon className="w-3 h-3" />
                  <span>Dark</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeTheme('light')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11.5px] font-semibold cursor-pointer transition-colors ${
                    theme === 'light'
                      ? 'bg-[var(--accent-action)] text-white'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <Sun className="w-3 h-3" />
                  <span>Light</span>
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              {APPEARANCE_PRESETS.map((preset) => {
                const selected = preset.id === appearance;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onChangeAppearance(preset.id)}
                    aria-pressed={selected}
                    className={`card-btn w-full p-2.5 rounded-xl flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[var(--accent-soft)] border border-[var(--accent-action)]'
                        : 'bg-[var(--bg-sunken)] border border-transparent hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[12.5px] font-semibold text-[var(--ink-primary)]">{preset.name}</span>
                        {selected && <Check className="w-3.5 h-3.5 text-[var(--accent-action)] shrink-0" />}
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)] mt-0.5">{preset.note}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                      {preset.swatches.map((hex, i) => (
                        <span
                          key={i}
                          className="w-3.5 h-3.5 rounded-full border border-white/25 shadow-xs"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
