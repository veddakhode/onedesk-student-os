import React, { useEffect, useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { apiFetch } from '../api';
import { ParkProgress, ParkSegmented, SmoothPanel } from '../components/ui/MotionPrimitives';

export function ExamCoachView({ onNotify }: { onNotify: (msg: string) => void }) {
  const [tracks, setTracks] = useState<any[]>([]);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [trackId, setTrackId] = useState<string>('');
  const [qId, setQId] = useState<string>('');
  const [answerText, setAnswerText] = useState('');
  const [feedback, setFeedback] = useState<any>(null);

  async function load() {
    const res = await apiFetch<{ tracks: any[]; attempts: any[] }>('/api/exams/tracks');
    setTracks(res.tracks);
    setAttempts(res.attempts);
    const tId = trackId || res.tracks[0]?.id;
    if (tId) {
      setTrackId(tId);
      const t = res.tracks.find((x) => x.id === tId);
      if (t && (!qId || !t.questions.some((q: any) => q.id === qId))) {
        setQId(t.questions[0]?.id || '');
      }
    }
  }

  useEffect(() => {
    load();
  }, []);

  const activeTrack = tracks.find((t) => t.id === trackId) || tracks[0];
  const activeQ = activeTrack?.questions?.find((q: any) => q.id === qId) || activeTrack?.questions?.[0];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeQ || !answerText.trim()) return;
    const res = await apiFetch<any>('/api/exams/attempt', {
      method: 'POST',
      body: JSON.stringify({ question_id: activeQ.id, answer_text: answerText }),
    });
    setFeedback({ qId: activeQ.id, ...res });
    setAnswerText('');
    onNotify(`Score ${res.score}/100 — review again in ${res.nextInterval} day(s)`);
    load();
  }

  if (!activeTrack) {
    return <div className="craft-panel p-8 text-[13px] text-[var(--ink-muted)]">Loading exam coach...</div>;
  }

  return (
    <SmoothPanel className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
        <div>
          <h1 className="text-[22px] font-bold text-[var(--ink-primary)]">Exam &amp; License Coach</h1>
          <p className="text-[14px] text-[var(--ink-secondary)]">
            Finds the exact topics you keep missing and schedules practice until you are ready to pass.
          </p>
        </div>
        <ParkSegmented
          label="Exam track"
          value={activeTrack.id}
          onChange={(id) => {
            setTrackId(id);
            setFeedback(null);
            const nextT = tracks.find((t) => t.id === id);
            setQId(nextT?.questions?.[0]?.id || '');
          }}
          options={tracks.map((t) => ({ value: t.id, label: `${t.code} (${t.avg_mastery}%)` }))}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="craft-panel p-4">
          <div className="text-[12px] text-[var(--ink-muted)]">Current Readiness</div>
          <div className="num text-[24px] font-bold mt-1">{activeTrack.avg_mastery}%</div>
          <div className="text-[12px] text-[var(--ink-secondary)] mt-1">Pass goal: {activeTrack.target_score}%</div>
        </div>
        <div className="craft-panel p-4">
          <div className="text-[12px] text-[var(--ink-muted)]">Weak Topics Left</div>
          <div className="num text-[24px] font-bold text-[var(--tone-warn)] mt-1">{activeTrack.weak_count}</div>
          <div className="text-[12px] text-[var(--ink-secondary)] mt-1">{activeTrack.why_it_matters}</div>
        </div>
        <div className="craft-panel p-4">
          <div className="text-[12px] text-[var(--ink-muted)]">Who Uses This</div>
          <div className="text-[15px] font-semibold mt-1">{activeTrack.who_uses_it}</div>
          <div className="text-[12px] text-[var(--ink-secondary)] mt-1">{activeTrack.description}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] gap-5 items-start">
        <div className="craft-panel p-3 space-y-2 max-h-[520px] overflow-y-auto scroll-region">
          <div className="px-1 text-[12px] font-semibold text-[var(--ink-muted)]">Weakest Topics First</div>
          {activeTrack.questions.map((q: any) => (
            <button
              key={q.id}
              type="button"
              onClick={() => {
                setQId(q.id);
                setFeedback(null);
              }}
              className={`card-btn w-full text-left p-3 rounded-xl space-y-2 cursor-pointer transition-colors ${
                q.id === activeQ?.id
                  ? 'bg-[var(--accent-soft)] border border-[var(--accent-action)]'
                  : 'bg-[var(--bg-sunken)] hover:bg-[var(--accent-soft)]/50'
              }`}
            >
              <div className="flex items-center justify-between text-[13px] font-semibold">
                <span>{q.topic}</span>
                <span className="num">{Math.round(q.mastery_pct)}%</span>
              </div>
              <ParkProgress value={q.mastery_pct} tone={q.mastery_pct >= activeTrack.target_score ? 'win' : 'warn'} />
              <div className="text-[11px] text-[var(--ink-muted)]">Next review in {q.interval_days} day(s)</div>
            </button>
          ))}
        </div>

        {activeQ && (
          <div className="space-y-4">
            <section className="craft-panel p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[var(--accent-action)]">
                  {activeTrack.code} · Level {activeQ.difficulty}/3
                </span>
                <span className="num text-[12px] text-[var(--ink-muted)]">Mastery {Math.round(activeQ.mastery_pct)}%</span>
              </div>
              <h2 className="text-[17px] font-bold">{activeQ.topic}</h2>
              <p className="text-[15px] text-[var(--ink-primary)] leading-relaxed">{activeQ.prompt}</p>
              <div className="p-3 rounded-lg bg-[var(--tone-warn-soft)] text-[var(--tone-warn)] text-[12px]">
                Common trap: {activeQ.common_mistake}
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                <textarea
                  required
                  rows={4}
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder="Write out the steps you would take in real life..."
                  className="w-full rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-hairline)] p-3 text-[14px]"
                />
                <div className="flex items-center justify-between">
                  <span className="text-[12px] text-[var(--ink-muted)]">Checks {activeQ.key_points.length} key steps automatically</span>
                  <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-[13px] font-semibold bg-[var(--accent-action)] text-white cursor-pointer">
                    <Send className="w-3.5 h-3.5" />
                    <span>Check &amp; Schedule</span>
                  </button>
                </div>
              </form>

              {feedback && feedback.qId === activeQ.id && (
                <div className="p-4 rounded-xl bg-[var(--bg-sunken)] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[var(--tone-win)]">
                      <CheckCircle2 className="w-4 h-4" /> Score: {feedback.score}/100
                    </span>
                    <span className="text-[12px] text-[var(--ink-muted)]">Next review in {feedback.nextInterval} day(s)</span>
                  </div>
                  <p className="text-[13px] text-[var(--ink-primary)]">{feedback.feedback}</p>
                  <div className="pl-4 text-[12.5px] text-[var(--ink-secondary)]">
                    <blockquote className="hanging-quote">{activeQ.sample_answer}</blockquote>
                  </div>
                </div>
              )}
            </section>

            <section className="craft-panel p-4 space-y-2">
              <h3 className="text-[14px] font-semibold">Recent Practice Results</h3>
              {attempts.slice(0, 4).map((a) => (
                <div key={a.id} className="text-[12px] py-1.5 border-b border-[var(--border-hairline)] last:border-b-0 flex justify-between gap-2">
                  <span className="text-[var(--ink-secondary)]">{a.feedback}</span>
                  <span className="num font-bold shrink-0">{Math.round(a.score)}/100</span>
                </div>
              ))}
            </section>
          </div>
        )}
      </div>
    </SmoothPanel>
  );
}
