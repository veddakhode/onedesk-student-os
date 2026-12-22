import React, { useEffect, useState } from 'react';
import { Bookmark, MessageSquarePlus, ShieldCheck, Star } from 'lucide-react';
import { apiFetch, formatRupees } from '../api';
import { AuroraText, BlurReveal, CraftSkeleton, PlanesModal, SearchField, SmoothPanel, SpotlightCard } from '../components/ui/MotionPrimitives';

export function CollegesView({ onNotify }: { onNotify: (msg: string) => void }) {
  const [colleges, setColleges] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [rank, setRank] = useState(8000);
  const [budget, setBudget] = useState(1600000);
  const [q, setQ] = useState('');
  const [reviewCollege, setReviewCollege] = useState<any>(null);
  const [rating, setRating] = useState(4);
  const [pros, setPros] = useState('');
  const [cons, setCons] = useState('');

  async function load() {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ rank: String(rank), budget: String(budget), q });
      const res = await apiFetch<{ items: any[] }>(`/api/campus/colleges?${qs.toString()}`);
      setColleges(res.items);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [rank, budget, q]);

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewCollege) return;
    await apiFetch('/api/campus/colleges/reviews', {
      method: 'POST',
      body: JSON.stringify({ college_id: reviewCollege.id, rating, pros, cons }),
    });
    setReviewCollege(null);
    setPros('');
    setCons('');
    onNotify('Verified review posted');
    load();
  }

  return (
    <SmoothPanel className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
        <div>
          <BlurReveal>
            <h1 className="text-[24px] font-extrabold"><AuroraText>Zero-Spam College Finder</AuroraText></h1>
          </BlurReveal>
          <p className="text-[14px] text-[var(--ink-secondary)]">
            Compare cutoffs, 4-year fees, median pay, and student-verified reviews. Your phone number is never sold.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold bg-[var(--tone-win-soft)] text-[var(--tone-win)]">
          <ShieldCheck className="w-4 h-4" /> Zero spam calls guarantee
        </span>
      </div>

      {/* Rank & Budget Filter Bar */}
      <section className="craft-panel p-4 grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <div className="space-y-1.5 text-[12px]">
          <span className="font-medium text-[var(--ink-secondary)]">Search college, city, or exam</span>
          <SearchField
            value={q}
            onChange={setQ}
            placeholder="e.g. NIT, Bengaluru, JEE..."
            label="Search college, city, or exam"
          />
        </div>
        <label className="space-y-1 text-[12px]">
          <div className="flex justify-between font-medium">
            <span>Your Exam Rank</span>
            <span className="num font-bold">{rank.toLocaleString()}</span>
          </div>
          <input type="range" min={500} max={75000} step={500} value={rank} onChange={(e) => setRank(Number(e.target.value))} className="w-full accent-[var(--accent-action)]" />
        </label>
        <label className="space-y-1 text-[12px]">
          <div className="flex justify-between font-medium">
            <span>Max 4-Year Budget</span>
            <span className="num font-bold">{formatRupees(budget)}</span>
          </div>
          <input type="range" min={500000} max={2500000} step={100000} value={budget} onChange={(e) => setBudget(Number(e.target.value))} className="w-full accent-[var(--accent-action)]" />
        </label>
      </section>

      {loading ? (
        <CraftSkeleton rows={3} />
      ) : (
        <div className="space-y-4">
          {colleges.map((c) => (
            <SpotlightCard key={c.id} className="p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-action)] text-[11px] font-bold">
                      {c.exam_type} · Cutoff ~{c.cutoff_rank.toLocaleString()}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        c.match.rankFit === 'Good match'
                          ? 'bg-[var(--tone-win-soft)] text-[var(--tone-win)]'
                          : c.match.rankFit === 'Borderline'
                          ? 'bg-[var(--tone-warn-soft)] text-[var(--tone-warn)]'
                          : 'bg-[var(--bg-sunken)] text-[var(--ink-secondary)]'
                      }`}
                    >
                      {c.match.rankFit}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[var(--bg-sunken)] text-[11px]">{c.match.budgetFit}</span>
                  </div>
                  <h2 className="text-[18px] font-bold mt-1.5">{c.name}</h2>
                  <div className="text-[12px] text-[var(--ink-muted)]">{c.city}</div>
                </div>

                <div className="flex items-center gap-4 num">
                  <div className="text-right">
                    <div className="text-[11px] text-[var(--ink-muted)]">4-Yr Total Cost</div>
                    <div className="text-[16px] font-bold">{formatRupees(c.total_4yr_cost)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-[var(--ink-muted)]">Median Pay/Yr</div>
                    <div className="text-[16px] font-bold text-[var(--tone-win)]">{formatRupees(c.median_pkg)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-[var(--ink-muted)]">Payback ROI</div>
                    <div className="text-[16px] font-bold text-[var(--accent-action)]">{c.match.roiRatio}x</div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[13px] bg-[var(--bg-sunken)] p-3.5 rounded-xl">
                <div><strong>Honest Placement Reality:</strong> {c.placement_truth}</div>
                <div><strong>Hostel &amp; Living Reality:</strong> {c.hostel_note}</div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="text-[12px] text-[var(--ink-secondary)] flex items-center gap-1.5">
                  <Star className="w-3.5 h-3.5 text-[var(--tone-warn)]" />
                  <strong className="num">{c.verified_rating}/5</strong> · {c.reviews.length} campus-verified review(s)
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch('/api/campus/pin', {
                        method: 'POST',
                        body: JSON.stringify({ kind: 'college', id: c.id }),
                      });
                      onNotify(`Pinned ${c.name} to Budget Estimator`);
                      load();
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold cursor-pointer transition-colors ${
                      c.pinned
                        ? 'bg-[var(--tone-win-soft)] text-[var(--tone-win)]'
                        : 'bg-[var(--bg-sunken)] text-[var(--ink-secondary)] hover:bg-[var(--accent-soft)]'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>{c.pinned ? 'Pinned to Budget' : 'Pin to Budget'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewCollege(c)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-sunken)] text-[12px] font-semibold cursor-pointer hover:bg-[var(--accent-soft)] transition-colors"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5 text-[var(--accent-action)]" />
                    <span>Add Honest Review</span>
                  </button>
                </div>
              </div>

              {c.reviews.length > 0 && (
                <div className="space-y-2.5 border-t border-[var(--border-hairline)] pt-3">
                  {c.reviews.map((r: any) => (
                    <div key={r.id} className="text-[12.5px] p-3.5 pl-6 rounded-xl bg-[var(--bg-sunken)] space-y-1.5">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-[var(--accent-cyan)]">{r.author_badge}</span>
                        <span className="num font-bold">{r.rating}/5</span>
                      </div>
                      <blockquote className="hanging-quote text-[12.5px] text-[var(--ink-primary)] leading-relaxed">
                        {r.pros}
                      </blockquote>
                      <div className="text-[var(--ink-secondary)]"><strong>Watch out:</strong> {r.cons}</div>
                    </div>
                  ))}
                </div>
              )}
            </SpotlightCard>
          ))}
        </div>
      )}

      <PlanesModal open={Boolean(reviewCollege)} title={`Review ${reviewCollege?.name || ''}`} onClose={() => setReviewCollege(null)}>
        <form onSubmit={submitReview} className="space-y-3">
          <label className="block space-y-1 text-[12px]">
            <span>Rating (1-5)</span>
            <input type="number" min={1} max={5} step={0.5} value={rating} onChange={(e) => setRating(Number(e.target.value))} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
          </label>
          <label className="block space-y-1 text-[12px]">
            <span>What is genuinely good?</span>
            <textarea required rows={2} value={pros} onChange={(e) => setPros(e.target.value)} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] p-3" />
          </label>
          <label className="block space-y-1 text-[12px]">
            <span>What should new students watch out for?</span>
            <textarea required rows={2} value={cons} onChange={(e) => setCons(e.target.value)} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] p-3" />
          </label>
          <div className="flex justify-end">
            <button type="submit" className="px-4 py-2 rounded-lg text-[13px] font-semibold bg-[var(--accent-action)] text-white cursor-pointer">
              Post Verified Review
            </button>
          </div>
        </form>
      </PlanesModal>
    </SmoothPanel>
  );
}
