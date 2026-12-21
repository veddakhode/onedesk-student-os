import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Plus } from 'lucide-react';
import { apiFetch, formatTime } from '../api';
import {
  AuroraText,
  BlurReveal,
  FlowButton,
  ParkProgress,
  PlanesModal,
  SmoothPanel,
  SpotlightCard,
} from '../components/ui/MotionPrimitives';

export function WritingDeskView({ onNotify }: { onNotify: (msg: string) => void }) {
  const [docs, setDocs] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [detail, setDetail] = useState<any>(null);
  const [draft, setDraft] = useState('');
  const [helperAsk, setHelperAsk] = useState('');
  const [newOpen, setNewOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCourse, setNewCourse] = useState('CS 412');

  async function loadList() {
    const res = await apiFetch<{ items: any[] }>('/api/writing/docs');
    setDocs(res.items);
    const id = selectedId || res.items[0]?.id;
    if (id) await openDoc(id);
  }

  async function openDoc(id: string) {
    setSelectedId(id);
    const d = await apiFetch<any>(`/api/writing/docs/${id}`);
    setDetail(d);
    setDraft(d.draft_content);
  }

  useEffect(() => {
    loadList();
  }, []);

  async function logStep(kind: 'rewrite' | 'fact_check' | 'paste_alert') {
    if (!detail) return;
    const payload =
      kind === 'paste_alert'
        ? {
            event_type: 'paste_alert',
            summary: 'Pasted 600+ characters at once',
            detail: 'Inserted a long external paragraph without outline notes.',
            used_helper: true,
            checked_by_student: false,
            char_delta: 620,
            draft_content: draft,
          }
        : kind === 'fact_check'
        ? {
            event_type: 'fact_check',
            summary: 'Checked source and numbers',
            detail: 'Student verified statistics and added citation.',
            used_helper: false,
            checked_by_student: true,
            char_delta: 75,
            draft_content: draft,
          }
        : {
            event_type: 'rewrite',
            summary: 'Edited draft in own words',
            detail: 'Saved student rewrite inside editor.',
            used_helper: false,
            checked_by_student: true,
            char_delta: Math.max(20, Math.abs(draft.length - detail.draft_content.length)),
            draft_content: draft,
          };

    await apiFetch(`/api/writing/docs/${detail.id}/events`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    onNotify('Saved to honest work timeline');
    await openDoc(detail.id);
    loadList();
  }

  async function sendHelper(e: React.FormEvent) {
    e.preventDefault();
    if (!helperAsk.trim() || !detail) return;
    await apiFetch(`/api/writing/docs/${detail.id}/events`, {
      method: 'POST',
      body: JSON.stringify({
        event_type: 'helper_ask',
        summary: 'Asked Study Helper for feedback',
        detail: `Question: "${helperAsk}" — suggestion shown; waiting for student edit.`,
        used_helper: true,
        checked_by_student: false,
        char_delta: helperAsk.length,
        draft_content: draft,
      }),
    });
    setHelperAsk('');
    onNotify('Helper question logged honestly');
    await openDoc(detail.id);
  }

  async function createDoc(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiFetch<{ id: string }>('/api/writing/docs', {
      method: 'POST',
      body: JSON.stringify({ title: newTitle, course: newCourse }),
    });
    setNewOpen(false);
    setNewTitle('');
    await openDoc(res.id);
    loadList();
  }

  const s = detail?.summary || {};

  return (
    <SmoothPanel className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
        <div>
          <BlurReveal>
            <h1 className="text-[24px] font-extrabold">
              <AuroraText>Writing Desk</AuroraText> · Honest History
            </h1>
          </BlurReveal>
          <p className="text-[14px] text-[var(--ink-secondary)]">
            Write with a built-in helper while keeping a clean timeline so teachers never guess from writing style.
          </p>
        </div>
        <FlowButton onClick={() => setNewOpen(true)}>
          <Plus className="w-4 h-4" />
          <span>New Paper</span>
        </FlowButton>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] gap-5 items-start">
        <div className="craft-panel p-3 space-y-2 max-h-[520px] overflow-y-auto scroll-region">
          {docs.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => openDoc(d.id)}
              className={`card-btn w-full text-left p-3 rounded-xl transition-colors cursor-pointer ${
                d.id === selectedId
                  ? 'bg-[var(--accent-soft)] border border-[var(--accent-action)]'
                  : 'bg-[var(--bg-sunken)] hover:bg-[var(--accent-soft)]/50'
              }`}
            >
              <div className="text-[11px] font-semibold text-[var(--accent-cyan)]">{d.course}</div>
              <div className="text-[13px] font-semibold mt-0.5">{d.title}</div>
              <div className="text-[11px] text-[var(--ink-muted)] mt-1">{d.summary?.status_label}</div>
            </button>
          ))}
        </div>

        {detail && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <SpotlightCard beam className="p-3.5 space-y-1.5">
                <div className="text-[11px] text-[var(--ink-muted)]">Student-Verified</div>
                <div className="num text-[22px] font-extrabold">{s.human_checked_pct || 0}%</div>
                <ParkProgress value={s.human_checked_pct || 0} tone="win" />
              </SpotlightCard>
              <SpotlightCard className="p-3.5">
                <div className="text-[11px] text-[var(--ink-muted)]">Helper Asks</div>
                <div className="num text-[22px] font-extrabold">{s.helper_steps || 0}</div>
              </SpotlightCard>
              <SpotlightCard className="p-3.5">
                <div className="text-[11px] text-[var(--ink-muted)]">Big Pastes</div>
                <div className="num text-[22px] font-extrabold text-[var(--tone-warn)]">{s.big_pastes || 0}</div>
              </SpotlightCard>
              <SpotlightCard className="p-3.5">
                <div className="text-[11px] text-[var(--ink-muted)]">Teacher Check</div>
                <div className="text-[13px] font-bold mt-1">{s.status_label}</div>
              </SpotlightCard>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-[1.4fr_1fr] gap-4">
              <section className="craft-panel p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-bold">{detail.title}</h2>
                  <span className="text-[11px] text-[var(--ink-muted)]">{detail.rule_mode}</span>
                </div>
                <textarea
                  rows={8}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  className="w-full rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-hairline)] p-3 text-[14px] leading-relaxed"
                />
                <div className="flex flex-wrap gap-2">
                  <FlowButton onClick={() => logStep('rewrite')}>Save Own Edit</FlowButton>
                  <button type="button" onClick={() => logStep('fact_check')} className="px-3 py-2 rounded-xl text-[12px] font-semibold bg-[var(--tone-win-soft)] text-[var(--tone-win)] cursor-pointer">
                    Log Fact-Check
                  </button>
                  <button type="button" onClick={() => logStep('paste_alert')} className="px-3 py-2 rounded-xl text-[12px] font-semibold bg-[var(--tone-warn-soft)] text-[var(--tone-warn)] cursor-pointer">
                    Test Big-Paste Alert
                  </button>
                </div>
              </section>

              <section className="craft-panel cult-texture p-4 space-y-3">
                <h3 className="text-[14px] font-bold">Allowed Study Helper</h3>
                <p className="text-[12px] text-[var(--ink-secondary)]">
                  Ask for counterarguments or clarity checks. Every prompt shows up cleanly in your teacher timeline.
                </p>
                <form onSubmit={sendHelper} className="space-y-2.5">
                  <textarea
                    required
                    rows={4}
                    value={helperAsk}
                    onChange={(e) => setHelperAsk(e.target.value)}
                    placeholder="Ask: What is the strongest argument against my main point?"
                    className="w-full rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-hairline)] p-2.5 text-[13px]"
                  />
                  <FlowButton type="submit" className="w-full">Ask Helper &amp; Log Step</FlowButton>
                </form>
              </section>
            </div>

            {/* Aceternity Tracing Beam Timeline */}
            <section className="craft-panel p-5 space-y-4">
              <h3 className="text-[14px] font-bold">10-Second Teacher Timeline ({detail.events?.length || 0} steps)</h3>
              <div className="relative pl-6 border-l-2 border-[var(--accent-cyan)]/40 space-y-3">
                {detail.events?.map((ev: any) => (
                  <motion.div
                    key={ev.id}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="relative p-3 rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-hairline)] flex items-start justify-between gap-3"
                  >
                    <span
                      className="absolute -left-[31px] top-4 w-3 h-3 rounded-full border-2 border-[var(--bg-canvas)]"
                      style={{ background: ev.event_type === 'paste_alert' ? 'var(--tone-warn)' : 'var(--tone-win)' }}
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${ev.event_type === 'paste_alert' ? 'bg-[var(--tone-warn-soft)] text-[var(--tone-warn)]' : 'bg-[var(--accent-soft)] text-[var(--accent-cyan)]'}`}>
                          {ev.event_type}
                        </span>
                        <span className="text-[13px] font-semibold">{ev.summary}</span>
                      </div>
                      <div className="text-[12px] text-[var(--ink-secondary)] mt-0.5">{ev.detail}</div>
                    </div>
                    <span className="num text-[11px] text-[var(--ink-muted)] shrink-0">{formatTime(ev.created_at)}</span>
                  </motion.div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>

      <PlanesModal open={newOpen} title="Start New Paper" onClose={() => setNewOpen(false)}>
        <form onSubmit={createDoc} className="space-y-3">
          <label className="block space-y-1 text-[12px]">
            <span>Paper title</span>
            <input required value={newTitle} onChange={(e) => setNewTitle(e.target.value)} className="w-full rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
          </label>
          <label className="block space-y-1 text-[12px]">
            <span>Class</span>
            <input value={newCourse} onChange={(e) => setNewCourse(e.target.value)} className="w-full rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
          </label>
          <div className="flex justify-end">
            <FlowButton type="submit">Create Paper</FlowButton>
          </div>
        </form>
      </PlanesModal>
    </SmoothPanel>
  );
}
