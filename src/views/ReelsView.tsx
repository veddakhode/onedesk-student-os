import React, { useEffect, useState } from 'react';
import { Bookmark, ChevronLeft, ChevronRight, Heart, LockOpen, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { apiFetch } from '../api';
import { AuroraText, BlurReveal, CraftSkeleton, FlowButton, ParkSegmented, SmoothPanel } from '../components/ui/MotionPrimitives';

export function ReelsView({
  onNotify,
  onOpenFocus,
}: {
  onNotify: (msg: string) => void;
  onOpenFocus: () => void;
}) {
  const [reels, setReels] = useState<any[]>([]);
  const [unlocked, setUnlocked] = useState(5);
  const [idx, setIdx] = useState(0);
  const [lang, setLang] = useState<'en' | 'hi'>('en');
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const res = await apiFetch<{ reels: any[]; reels_unlocked: number }>('/api/community/reels');
      setReels(res.reels);
      setUnlocked(res.reels_unlocked);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  if (loading) return <CraftSkeleton rows={3} />;
  const current = reels[idx % Math.max(1, reels.length)];

  return (
    <SmoothPanel className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
        <div>
          <BlurReveal>
            <h1 className="text-[24px] font-extrabold"><AuroraText>60-Second Study Reels</AuroraText></h1>
          </BlurReveal>
          <p className="text-[14px] text-[var(--ink-secondary)]">
            Swipe fast visual takeaways from seniors and teachers—zero ads, unlocked by real focus sprints.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold bg-[var(--accent-soft)] text-[var(--accent-action)]">
            <LockOpen className="w-3.5 h-3.5" /> {unlocked} reels unlocked
          </span>
          <ParkSegmented
            label="Reel language"
            value={lang}
            onChange={setLang}
            options={[
              { value: 'en', label: 'English' },
              { value: 'hi', label: 'Hinglish' },
            ]}
          />
        </div>
      </div>

      {current && (
        <div className="max-w-xl mx-auto space-y-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.22 }}
              className="craft-panel magic-beam-border p-6 space-y-5 min-h-[340px] flex flex-col justify-between"
            >
              <div className="flex items-center justify-between text-[12px]">
                <span className="px-2.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-action)] font-bold">
                  {current.tag} · {current.duration_sec}s read
                </span>
                <span className="inline-flex items-center gap-1 text-[var(--tone-win)] font-medium">
                  <ShieldCheck className="w-3.5 h-3.5" /> {current.author_badge}
                </span>
              </div>

              <div className="space-y-4">
                <h2 className="text-[20px] font-extrabold text-[var(--ink-primary)] leading-snug">{current.title}</h2>

                {lang === 'en' ? (
                  <ul className="space-y-2.5 text-[14px] text-[var(--ink-primary)]">
                    {current.points.map((pt: string, i: number) => (
                      <li key={i} className="p-3 rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-hairline)]">
                        {pt}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="p-4 rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-strong)] text-[15px] leading-relaxed">
                    {current.hinglish_summary}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[var(--border-hairline)]">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/community/reels/${current.id}/like`, { method: 'POST' });
                      load();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] text-[12px] font-semibold cursor-pointer"
                  >
                    <Heart className="w-3.5 h-3.5 text-[var(--tone-risk)]" />
                    <span className="num">{current.likes}</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await apiFetch<{ saved: number }>(`/api/community/reels/${current.id}/save`, { method: 'POST' });
                      onNotify(res.saved ? 'Saved straight to Class Notes!' : 'Removed bookmark');
                      load();
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer ${
                      current.saved ? 'bg-[var(--tone-win-soft)] text-[var(--tone-win)]' : 'bg-[var(--bg-sunken)] border border-[var(--border-hairline)]'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>{current.saved ? 'Saved in Notes' : 'Save to Notes'}</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIdx((i) => (i - 1 + reels.length) % reels.length)}
                    aria-label="Previous reel"
                    className="p-2 rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="num text-[12px] text-[var(--ink-muted)]">
                    {(idx % reels.length) + 1} / {reels.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIdx((i) => (i + 1) % reels.length)}
                    aria-label="Next reel"
                    className="p-2 rounded-lg bg-[var(--accent-action)] text-white cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="craft-panel p-4 flex flex-wrap items-center justify-between gap-3 text-[12px] text-[var(--ink-secondary)]">
            <span>Every 25-min Focus Sprint unlocks +3 fresh Study Reels.</span>
            <button type="button" onClick={onOpenFocus} className="text-[var(--accent-action)] font-semibold hover:underline cursor-pointer">
              Start Focus Sprint →
            </button>
          </div>
        </div>
      )}
    </SmoothPanel>
  );
}
