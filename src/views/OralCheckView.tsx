import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Mic, Plus, Send } from 'lucide-react';
import { apiFetch } from '../api';
import {
  AuroraText,
  BlurReveal,
  FlowButton,
  ParkProgress,
  PlanesModal,
  SmoothPanel,
  VoiceOrbPulse,
} from '../components/ui/MotionPrimitives';

export function OralCheckView({ onNotify }: { onNotify: (msg: string) => void }) {
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [detail, setDetail] = useState<any>(null);
  const [answer, setAnswer] = useState('');
  const [listening, setListening] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [summary, setSummary] = useState('');

  async function loadList() {
    const res = await apiFetch<{ items: any[] }>('/api/oral/sessions');
    setSessions(res.items);
    const id = selectedId || res.items[0]?.id;
    if (id) {
      setSelectedId(id);
      setDetail(await apiFetch(`/api/oral/sessions/${id}`));
    }
  }

  async function openSession(id: string) {
    setSelectedId(id);
    setDetail(await apiFetch(`/api/oral/sessions/${id}`));
  }

  useEffect(() => {
    loadList();
  }, []);

  function startVoiceInput() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      onNotify('Voice input not supported in this browser — type your answer below.');
      return;
    }
    const rec = new SR();
    rec.lang = 'en-US';
    setListening(true);
    rec.onresult = (e: any) => {
      setAnswer((prev) => `${prev} ${e.results[0][0].transcript}`.trim());
      setListening(false);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  }

  async function submitTurn(e: React.FormEvent) {
    e.preventDefault();
    if (!answer.trim() || !detail) return;
    const res = await apiFetch<any>(`/api/oral/sessions/${detail.id}/turns`, {
      method: 'POST',
      body: JSON.stringify({ content: answer }),
    });
    setAnswer('');
    onNotify(`Scored ${res.evaluated.score}/100 (+30 XP)`);
    await openSession(detail.id);
    loadList();
  }

  async function createSession(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiFetch<{ id: string }>('/api/oral/sessions', {
      method: 'POST',
      body: JSON.stringify({ title, subject, work_summary: summary }),
    });
    setNewOpen(false);
    setTitle('');
    setSubject('');
    setSummary('');
    onNotify('Oral Check ready');
    await openSession(res.id);
    loadList();
  }

  return (
    <SmoothPanel className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
        <div>
          <BlurReveal>
            <h1 className="text-[24px] font-extrabold">
              <AuroraText>Oral Check</AuroraText> · Explain Your Work
            </h1>
          </BlurReveal>
          <p className="text-[14px] text-[var(--ink-secondary)]">
            A quick 5-minute Q&amp;A on your own essay or project without webcam spying.
          </p>
        </div>
        <FlowButton onClick={() => setNewOpen(true)}>
          <Plus className="w-4 h-4" />
          <span>New Oral Check</span>
        </FlowButton>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] gap-5 items-start">
        <div className="craft-panel p-3 space-y-2 max-h-[540px] overflow-y-auto scroll-region">
          <div className="px-1 text-[12px] font-semibold text-[var(--ink-muted)]">Saved Sessions ({sessions.length})</div>
          {sessions.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => openSession(s.id)}
              className={`card-btn w-full text-left p-3 rounded-xl transition-colors cursor-pointer ${
                s.id === selectedId
                  ? 'bg-[var(--accent-soft)] border border-[var(--accent-action)]'
                  : 'bg-[var(--bg-sunken)] hover:bg-[var(--accent-soft)]/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[var(--accent-cyan)]">{s.subject}</span>
                <span className="num text-[12px] font-bold">{s.overall_score || 0}/100</span>
              </div>
              <div className="text-[13px] font-semibold mt-0.5">{s.title}</div>
              <div className="text-[11px] text-[var(--ink-muted)] mt-1">{s.verdict}</div>
            </button>
          ))}
        </div>

        {detail && (
          <div className="space-y-4">
            <section className="craft-panel magic-beam-border p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-[18px] font-bold">{detail.title}</h2>
                  <p className="text-[13px] text-[var(--ink-secondary)] mt-0.5">{detail.work_summary}</p>
                </div>
                <div className="text-right">
                  <div className="num text-[24px] font-extrabold text-[var(--accent-cyan)]">{detail.overall_score}/100</div>
                  <div className="text-[12px] font-medium text-[var(--ink-secondary)]">{detail.verdict}</div>
                </div>
              </div>
              <ParkProgress value={detail.overall_score} tone={detail.overall_score >= 80 ? 'win' : 'accent'} />
            </section>

            {/* Aceternity Tracing Beam Style Conversation Flow */}
            <section className="craft-panel p-5 space-y-4">
              <div className="relative pl-6 border-l-2 border-[var(--accent-action)]/40 space-y-4">
                {detail.turns?.map((t: any) => (
                  <motion.div
                    key={t.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={`relative p-4 rounded-xl border space-y-2 ${
                      t.role === 'checker'
                        ? 'bg-[var(--bg-sunken)] border-[var(--border-hairline)]'
                        : 'bg-[var(--accent-soft)] border-[var(--accent-action)]/30'
                    }`}
                  >
                    <span
                      className="absolute -left-[31px] top-5 w-3 h-3 rounded-full border-2 border-[var(--bg-canvas)]"
                      style={{ background: t.role === 'checker' ? 'var(--accent-cyan)' : 'var(--tone-win)' }}
                    />
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-bold">
                        {t.role === 'checker' ? 'Questioner' : 'Your Explanation'} · {t.topic}
                      </span>
                      {t.score !== null && (
                        <span className="num px-2 py-0.5 rounded bg-[var(--tone-win-soft)] text-[var(--tone-win)] font-bold">
                          {t.score}/100
                        </span>
                      )}
                    </div>
                    {t.role === 'checker' ? (
                      <div className="pl-4">
                        <blockquote className="hanging-quote text-[14px] leading-relaxed">{t.content}</blockquote>
                      </div>
                    ) : (
                      <p className="text-[14px] leading-relaxed">{t.content}</p>
                    )}
                    {t.matched?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {t.matched.map((m: string, idx: number) => (
                          <span key={idx} className="px-2 py-0.5 rounded-md text-[11px] bg-[var(--bg-surface-solid)] border border-[var(--border-hairline)] text-[var(--ink-secondary)]">
                            {m}
                          </span>
                        ))}
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>

              {detail.status !== 'completed' ? (
                <form onSubmit={submitTurn} className="p-4 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-sunken)] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <VoiceOrbPulse listening={listening} label={listening ? 'Listening now...' : 'Ready for voice or typed answer'} />
                    <button
                      type="button"
                      onClick={startVoiceInput}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold bg-[var(--bg-surface-solid)] border border-[var(--border-strong)] cursor-pointer"
                    >
                      <Mic className="w-3.5 h-3.5 text-[var(--accent-cyan)]" />
                      <span>Speak Answer</span>
                    </button>
                  </div>
                  <textarea
                    required
                    rows={3}
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder="Explain in simple, direct steps (for example: give oxygen first, start IV fluids, draw blood cultures, and call the doctor right away)..."
                    className="w-full rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] p-3 text-[14px]"
                  />
                  <div className="flex justify-end">
                    <FlowButton type="submit">
                      <Send className="w-3.5 h-3.5" />
                      <span>Check My Answer</span>
                    </FlowButton>
                  </div>
                </form>
              ) : (
                <div className="p-4 rounded-xl bg-[var(--tone-win-soft)] text-[var(--tone-win)] text-[13px] font-semibold">
                  Check complete — final score {detail.overall_score}/100 ({detail.verdict}).
                </div>
              )}
            </section>
          </div>
        )}
      </div>

      <PlanesModal open={newOpen} title="Start a New Oral Check" onClose={() => setNewOpen(false)}>
        <form onSubmit={createSession} className="space-y-3">
          <label className="block space-y-1 text-[12px]">
            <span>Project or paper title</span>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Supply Chain Bottleneck Report" className="w-full rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
          </label>
          <label className="block space-y-1 text-[12px]">
            <span>Class or topic</span>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="BUS 210" className="w-full rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
          </label>
          <label className="block space-y-1 text-[12px]">
            <span>What did you build or write?</span>
            <textarea required rows={4} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Short 2-3 sentence summary of your work..." className="w-full rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-hairline)] p-3" />
          </label>
          <div className="flex justify-end">
            <FlowButton type="submit">Start Check</FlowButton>
          </div>
        </form>
      </PlanesModal>
    </SmoothPanel>
  );
}
