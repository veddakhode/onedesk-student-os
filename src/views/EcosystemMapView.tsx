import React from 'react';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  Film,
  HelpCircle,
  Home,
  Layers,
  MessageSquare,
  Mic,
} from 'lucide-react';
import {
  AuroraText,
  BlurReveal,
  FlowButton,
  NumberTicker,
  SmoothPanel,
  SpotlightCard,
} from '../components/ui/MotionPrimitives';
import type { MarketFact, MarketGap, ViewId } from '../types';

export function EcosystemMapView({
  facts,
  gaps,
  counts,
  onNavigate,
}: {
  facts: MarketFact[];
  gaps: MarketGap[];
  counts: { incumbentsCount: number; nodesCount: number };
  onNavigate: (view: ViewId) => void;
}) {
  const fullChain: { title: string; beats: string; desc: string; route: ViewId; icon: any }[] = [
    { title: '1. 60s Doubts & DPPs', beats: 'Beats PW', desc: 'Step hints in English/Hinglish + Mistake Vault.', route: 'doubts', icon: HelpCircle },
    { title: '2. Zero-Spam Colleges', beats: 'Beats College Dekho', desc: 'Cutoffs & real 4-yr ROI with zero spam calls.', route: 'colleges', icon: Building2 },
    { title: '3. Verified Hostels', beats: 'Beats Hostel Dekho', desc: 'Live student proof, roommates & split bills.', route: 'hostels', icon: Home },
    { title: '4. Timetable & Cards', beats: 'Beats Canvas + Quizlet', desc: 'Mon-Fri grid, 3D flashcards & focus bar.', route: 'classes', icon: Calendar },
    { title: '5. Verified Rooms', beats: 'Beats Reddit', desc: 'Anonymous verified college reviews & buy/sell.', route: 'community', icon: MessageSquare },
    { title: '6. Study Reels', beats: 'Beats Instagram', desc: '60s swipeable cards earned from focus sprints.', route: 'reels', icon: Film },
    { title: '7. Oral & Writing', beats: 'Beats Turnitin', desc: '5-min spoken check & honest edit timeline.', route: 'oral', icon: Mic },
    { title: '8. Job Prep & Wallet', beats: 'Beats Fake Certs', desc: 'Verified skill share links & scholarships.', route: 'career', icon: Briefcase },
  ];

  return (
    <SmoothPanel className="space-y-6">
      <section className="craft-panel cult-texture magic-beam-border p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <BlurReveal>
            <h1 className="text-[26px] sm:text-[30px] font-extrabold tracking-tight">
              The Whole <AuroraText>A-to-Z Student Ecosystem</AuroraText>
            </h1>
          </BlurReveal>
          <p className="text-[14px] text-[var(--ink-secondary)]">
            Every daily tool, every market gap, and <span className="text-highlight font-medium text-[var(--ink-primary)]">all {counts.nodesCount} system blocks</span> working together in one place.
          </p>
        </div>
        <FlowButton onClick={() => onNavigate('architecture')}>
          <Layers className="w-4 h-4" />
          <span>Inspect {counts.nodesCount}-Block Map</span>
        </FlowButton>
      </section>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {facts.map((f) => (
          <SpotlightCard key={f.id} className="p-4 space-y-1">
            <div className="text-[12px] text-[var(--ink-muted)] font-medium">{f.label}</div>
            <div className="num text-[26px] font-extrabold text-[var(--accent-cyan)]">{f.value}</div>
            <div className="text-[12px] text-[var(--ink-secondary)]">{f.detail}</div>
          </SpotlightCard>
        ))}
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-bold">8 Connected Pillars (Click Any to Use Live)</h2>
          <button type="button" onClick={() => onNavigate('competitors')} className="text-[12px] text-[var(--accent-cyan)] font-semibold hover:underline cursor-pointer">
            Compare all {counts.incumbentsCount} competitors →
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {fullChain.map((s) => {
            const Icon = s.icon;
            return (
              <SpotlightCard key={s.title} onClick={() => onNavigate(s.route)} className="p-4 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded-md bg-[var(--accent-soft)] text-[var(--accent-cyan)] text-[11px] font-bold">
                    {s.beats}
                  </span>
                  <Icon className="w-4 h-4 text-[var(--ink-muted)]" />
                </div>
                <div>
                  <h3 className="text-[14px] font-bold">{s.title}</h3>
                  <p className="text-[12px] text-[var(--ink-secondary)] mt-1">{s.desc}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--accent-action)]">
                  <span>Open live</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </SpotlightCard>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-bold">4 Core Revenue Openings (<NumberTicker value={counts.incumbentsCount} /> Mapped)</h2>
          <button type="button" onClick={() => onNavigate('money')} className="text-[13px] text-[var(--accent-cyan)] hover:underline cursor-pointer">
            Open Money Calculator →
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {gaps.map((g, i) => (
            <SpotlightCard key={g.id} beam={i === 0} onClick={() => onNavigate(g.route_key)} className="p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-bold text-[var(--accent-cyan)]">Opening #{g.rank} · {g.build_phase}</span>
                <span className="text-[12px] font-semibold text-[var(--ink-muted)]">{g.pricing_idea}</span>
              </div>
              <h3 className="text-[16px] font-bold">{g.title}</h3>
              <p className="text-[13px] text-[var(--ink-secondary)]">{g.problem}</p>
              <div className="pt-2 border-t border-[var(--border-hairline)] text-[12px] flex items-center justify-between">
                <span><strong>Buyer:</strong> {g.who_pays}</span>
                <span className="text-[var(--accent-action)] font-semibold">Try live →</span>
              </div>
            </SpotlightCard>
          ))}
        </div>
      </section>
    </SmoothPanel>
  );
}
