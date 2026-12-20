import React, { useEffect, useState } from 'react';
import { CheckCircle2, HelpCircle, Plus, ThumbsUp } from 'lucide-react';
import { apiFetch } from '../api';
import { AuroraText, BlurReveal, CraftSkeleton, FlowButton, ParkSegmented, PlanesModal, SmoothPanel, SpotlightCard } from '../components/ui/MotionPrimitives';

export function DoubtsView({ onNotify }: { onNotify: (msg: string) => void }) {
  const [tab, setTab] = useState<'doubts' | 'dpp'>('doubts');
  const [lang, setLang] = useState<'en' | 'hi'>('en');
  const [doubts, setDoubts] = useState<any[]>([]);
  const [dpps, setDpps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [askOpen, setAskOpen] = useState(false);

  const [subject, setSubject] = useState('Physics · Mechanics');
  const [question, setQuestion] = useState('');
  const [stuckAt, setStuckAt] = useState('');
  const [dppFeedback, setDppFeedback] = useState<Record<string, any>>({});

  async function load() {
    setLoading(true);
    try {
      const res = await apiFetch<{ doubts: any[]; dpps: any[] }>('/api/learn/pw');
      setDoubts(res.doubts);
      setDpps(res.dpps);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function askDoubt(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch('/api/learn/doubts', {
      method: 'POST',
      body: JSON.stringify({ subject, question, student_stuck_at: stuckAt }),
    });
    setAskOpen(false);
    setQuestion('');
    setStuckAt('');
    onNotify('Step-by-step hint ready');
    load();
  }

  async function answerDpp(qId: string, selectedIndex: number) {
    const res = await apiFetch<any>(`/api/learn/dpp/${qId}/answer`, {
      method: 'POST',
      body: JSON.stringify({ selected_index: selectedIndex }),
    });
    setDppFeedback((prev) => ({ ...prev, [qId]: { ...res, chosen: selectedIndex } }));
    onNotify(res.correct ? 'Correct! (+20 XP)' : 'Saved to Mistake Vault & queued flashcard in Study');
    load();
  }

  if (loading) return <CraftSkeleton rows={4} />;

  const mistakeCount = dpps.filter((d) => d.in_mistake_vault).length;

  return (
    <SmoothPanel className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
        <div>
          <BlurReveal>
            <h1 className="text-[24px] font-extrabold"><AuroraText>60-Second Doubt Unblocker</AuroraText> &amp; DPPs</h1>
          </BlurReveal>
          <p className="text-[14px] text-[var(--ink-secondary)]">
            No 6-hour queues. Get exact step hints in Simple English or Hinglish, and auto-save mistakes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <ParkSegmented
            label="Language mode"
            value={lang}
            onChange={setLang}
            options={[
              { value: 'en', label: 'Simple English' },
              { value: 'hi', label: 'Hinglish' },
            ]}
          />
          <FlowButton onClick={() => setAskOpen(true)}>
            <Plus className="w-4 h-4" />
            <span>Ask a Doubt</span>
          </FlowButton>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <ParkSegmented
          label="Practice mode"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'doubts', label: `Doubt Solver (${doubts.length})` },
            { value: 'dpp', label: `Daily Practice & Mistake Vault (${mistakeCount} due)` },
          ]}
        />
      </div>

      {tab === 'doubts' ? (
        <div className="space-y-4">
          {doubts.map((d) => (
            <section key={d.id} className="craft-panel p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-action)] text-[11px] font-bold">
                    {d.subject}
                  </span>
                  {d.solved ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--tone-win)]">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Unblocked
                    </span>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/learn/doubts/${d.id}/upvote`, { method: 'POST' });
                    load();
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] text-[12px] cursor-pointer"
                >
                  <ThumbsUp className="w-3.5 h-3.5 text-[var(--accent-action)]" />
                  <span className="num font-semibold">{d.upvotes}</span>
                </button>
              </div>
              <h2 className="text-[16px] font-bold text-[var(--ink-primary)]">{d.question}</h2>
              <div className="text-[12px] text-[var(--ink-muted)] flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5" /> Stuck at: {d.student_stuck_at}
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--bg-sunken)] text-[14px] text-[var(--ink-primary)] leading-relaxed">
                <div className="text-[11px] font-bold text-[var(--tone-win)] mb-1">
                  {lang === 'en' ? 'Step-by-Step Hint (Simple English)' : 'Step-by-Step Hint (Hinglish)'}
                </div>
                {lang === 'en' ? d.step_hint_en : d.step_hint_hinglish}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {dpps.map((q) => {
            const fb = dppFeedback[q.id];
            return (
              <section key={q.id} className="craft-panel p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-bold text-[var(--accent-action)]">
                    {q.subject} · {q.topic}
                  </span>
                  {q.in_mistake_vault ? (
                    <span className="px-2 py-0.5 rounded bg-[var(--tone-warn-soft)] text-[var(--tone-warn)] text-[11px] font-semibold">
                      In Mistake Vault (Review)
                    </span>
                  ) : (
                    <span className="text-[11px] text-[var(--ink-muted)]">Attempts: {q.attempts}</span>
                  )}
                </div>
                <h2 className="text-[16px] font-semibold">{q.question}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt: string, idx: number) => {
                    const isCorrect = fb && idx === fb.correct_index;
                    const isWrong = fb && idx === fb.chosen && !fb.correct;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => answerDpp(q.id, idx)}
                        className={`card-btn p-3 rounded-xl text-left text-[13px] cursor-pointer transition-colors ${
                          isCorrect
                            ? 'bg-[var(--tone-win-soft)] border border-[var(--tone-win)] font-semibold'
                            : isWrong
                            ? 'bg-[var(--tone-risk-soft)] border border-[var(--tone-risk)]'
                            : 'bg-[var(--bg-sunken)] border border-[var(--border-hairline)] hover:border-[var(--accent-action)]'
                        }`}
                      >
                        <span className="num font-bold mr-2">{String.fromCharCode(65 + idx)}.</span>
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {fb && (
                  <div className="p-3.5 rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-hairline)] text-[13px] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <strong>{fb.correct ? 'Nice!' : 'Saved to Mistake Vault:'}</strong>{' '}
                      {lang === 'en' ? fb.explanation_en : fb.explanation_hinglish}
                    </div>
                    {fb.card_synced && (
                      <button
                        type="button"
                        onClick={() => {
                          window.location.hash = '#/study';
                        }}
                        className="px-3 py-1 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-cyan)] text-[12px] font-semibold cursor-pointer shrink-0"
                      >
                        Review Flashcard →
                      </button>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <PlanesModal open={askOpen} title="Ask Where You Are Stuck" onClose={() => setAskOpen(false)}>
        <form onSubmit={askDoubt} className="space-y-3">
          <label className="block space-y-1 text-[12px]">
            <span>Subject</span>
            <input required value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
          </label>
          <label className="block space-y-1 text-[12px]">
            <span>Your question</span>
            <textarea required rows={3} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Type the problem or concept..." className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] p-3" />
          </label>
          <label className="block space-y-1 text-[12px]">
            <span>Which exact step confused you?</span>
            <input value={stuckAt} onChange={(e) => setStuckAt(e.target.value)} placeholder="e.g. Why velocity at the bottom is zero" className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
          </label>
          <div className="flex justify-end">
            <button type="submit" className="px-4 py-2 rounded-lg text-[13px] font-semibold bg-[var(--accent-action)] text-white cursor-pointer">
              Get Step Hint
            </button>
          </div>
        </form>
      </PlanesModal>
    </SmoothPanel>
  );
}
