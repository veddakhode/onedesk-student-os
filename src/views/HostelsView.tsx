import React, { useEffect, useState } from 'react';
import { Bookmark, CheckCircle2, Home, Plus, Users, Wifi } from 'lucide-react';
import { apiFetch } from '../api';
import { AuroraText, BlurReveal, CraftSkeleton, FlowButton, ParkSegmented, PlanesModal, SmoothPanel, SpotlightCard } from '../components/ui/MotionPrimitives';

export function HostelsView({ onNotify }: { onNotify: (msg: string) => void }) {
  const [tab, setTab] = useState<'hostels' | 'roommates' | 'splits'>('hostels');
  const [data, setData] = useState<{ hostels: any[]; roommates: any[]; splits: any[] } | null>(null);
  const [maxRent, setMaxRent] = useState(15000);

  const [addOpen, setAddOpen] = useState(false);
  const [hName, setHName] = useState('');
  const [hCampus, setHCampus] = useState('State Tech North Gate');
  const [hRent, setHRent] = useState(8500);
  const [hNotes, setHNotes] = useState('');

  const [splitTitle, setSplitTitle] = useState('');
  const [splitAmount, setSplitAmount] = useState(1200);
  const [splitPeople, setSplitPeople] = useState(3);

  async function load() {
    const res = await apiFetch<any>(`/api/campus/living?max_rent=${maxRent}`);
    setData(res);
  }

  useEffect(() => {
    load();
  }, [maxRent]);

  async function addHostel(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch('/api/campus/hostels', {
      method: 'POST',
      body: JSON.stringify({ name: hName, near_campus: hCampus, monthly_all_in: hRent, deposit: hRent, honest_notes: hNotes }),
    });
    setAddOpen(false);
    setHName('');
    setHNotes('');
    onNotify('Student-checked hostel added');
    load();
  }

  async function addSplit(e: React.FormEvent) {
    e.preventDefault();
    if (!splitTitle.trim()) return;
    await apiFetch('/api/campus/splits', {
      method: 'POST',
      body: JSON.stringify({ title: splitTitle, total_amount: splitAmount, people_count: splitPeople }),
    });
    setSplitTitle('');
    onNotify('Shared bill added');
    load();
  }

  if (!data) return <CraftSkeleton rows={4} />;

  return (
    <SmoothPanel className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
        <div>
          <BlurReveal>
            <h1 className="text-[24px] font-extrabold"><AuroraText>Student-Checked Hostels</AuroraText> &amp; Bill Split</h1>
          </BlurReveal>
          <p className="text-[14px] text-[var(--ink-secondary)]">
            No fake photos or broker fees. Real Wi-Fi speeds, live walkthrough dates, roommates, and split bills.
          </p>
        </div>
        <FlowButton onClick={() => setAddOpen(true)}>
          <Plus className="w-4 h-4" />
          <span>Add PG / Hostel</span>
        </FlowButton>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <ParkSegmented
          label="Living mode"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'hostels', label: `Verified Hostels (${data.hostels.length})` },
            { value: 'roommates', label: `Roommate Match (${data.roommates.length})` },
            { value: 'splits', label: `Room Bill Split (${data.splits.length})` },
          ]}
        />
        {tab === 'hostels' && (
          <label className="flex items-center gap-3 text-[12px]">
            <span>Max rent: <strong className="num">Rs {maxRent.toLocaleString()}/mo</strong></span>
            <input type="range" min={5000} max={20000} step={500} value={maxRent} onChange={(e) => setMaxRent(Number(e.target.value))} className="accent-[var(--accent-action)]" />
          </label>
        )}
      </div>

      {tab === 'hostels' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.hostels.map((h) => (
            <SpotlightCard key={h.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap gap-1.5 mb-1">
                    <span className="px-2 py-0.5 rounded bg-[var(--tone-win-soft)] text-[var(--tone-win)] text-[11px] font-semibold">
                      Zero Broker · {h.verified_residents} current students
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[var(--bg-sunken)] text-[11px]">{h.live_proof_date}</span>
                  </div>
                  <h2 className="text-[16px] font-bold">{h.name}</h2>
                  <div className="text-[12px] text-[var(--ink-muted)]">
                    {h.near_campus} ({h.distance_km} km away)
                  </div>
                </div>
                <div className="text-right num">
                  <div className="text-[18px] font-extrabold text-[var(--accent-action)]">Rs {h.monthly_all_in.toLocaleString()}</div>
                  <div className="text-[11px] text-[var(--ink-muted)]">All-in / month</div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-[12px] bg-[var(--bg-sunken)] p-3 rounded-xl">
                <div className="flex items-center gap-1.5"><Wifi className="w-3.5 h-3.5 text-[var(--accent-action)]" /><span className="num font-semibold">{h.wifi_mbps} Mbps</span></div>
                <div>Mess: <strong className="num">{h.mess_rating}/5</strong></div>
                <div>Deposit: <strong className="num">Rs {h.deposit.toLocaleString()}</strong></div>
              </div>

              <div className="text-[12px] text-[var(--ink-secondary)]">
                <strong>Gate rule:</strong> {h.curfew_rule}
              </div>
              <p className="text-[13px] text-[var(--ink-primary)]">{h.honest_notes}</p>
              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch('/api/campus/pin', {
                      method: 'POST',
                      body: JSON.stringify({ kind: 'hostel', id: h.id }),
                    });
                    onNotify(`Pinned ${h.name} to Budget Estimator`);
                    load();
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold cursor-pointer transition-colors ${
                    h.pinned
                      ? 'bg-[var(--tone-win-soft)] text-[var(--tone-win)]'
                      : 'bg-[var(--bg-sunken)] text-[var(--ink-secondary)] hover:bg-[var(--accent-soft)]'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>{h.pinned ? 'Pinned Hostel' : 'Pin to Budget'}</span>
                </button>
              </div>
            </SpotlightCard>
          ))}
        </div>
      )}

      {tab === 'roommates' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {data.roommates.map((r) => (
            <section key={r.id} className="craft-panel p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-bold text-[14px]">
                  <Users className="w-4 h-4 text-[var(--accent-action)]" /> {r.alias}
                </span>
                <span className="num text-[12px] font-bold text-[var(--tone-win)]">Up to Rs {r.budget_max.toLocaleString()}</span>
              </div>
              <div className="text-[12px] text-[var(--ink-muted)]">{r.campus}</div>
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                <span className="px-2 py-0.5 rounded bg-[var(--bg-sunken)]">{r.sleep_style}</span>
                <span className="px-2 py-0.5 rounded bg-[var(--bg-sunken)]">{r.study_style}</span>
                <span className="px-2 py-0.5 rounded bg-[var(--bg-sunken)]">{r.cleanliness}</span>
              </div>
              <p className="text-[13px] text-[var(--ink-secondary)]">{r.bio}</p>
            </section>
          ))}
        </div>
      )}

      {tab === 'splits' && (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.4fr] gap-5">
          <form onSubmit={addSplit} className="craft-panel p-4 space-y-3">
            <h2 className="text-[15px] font-semibold">Add Shared Hostel / Flat Bill</h2>
            <label className="block space-y-1 text-[12px]">
              <span>What did you pay for?</span>
              <input required value={splitTitle} onChange={(e) => setSplitTitle(e.target.value)} placeholder="Drinking water cans + Wi-Fi" className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-[12px]">
                <span>Total (Rs)</span>
                <input type="number" value={splitAmount} onChange={(e) => setSplitAmount(Number(e.target.value))} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2 num" />
              </label>
              <label className="space-y-1 text-[12px]">
                <span>Split among</span>
                <input type="number" min={2} max={10} value={splitPeople} onChange={(e) => setSplitPeople(Number(e.target.value))} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2 num" />
              </label>
            </div>
            <button type="submit" className="w-full py-2 rounded-lg text-[13px] font-semibold bg-[var(--accent-action)] text-white cursor-pointer">
              Add Split (Rs {Math.round(splitAmount / Math.max(1, splitPeople))} each)
            </button>
          </form>

          <section className="craft-panel p-4 space-y-2.5">
            <h2 className="text-[15px] font-semibold">Roommate Ledger</h2>
            <div className="divide-y divide-[var(--border-hairline)]">
              {data.splits.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <div className={`text-[13px] font-semibold ${s.settled ? 'line-through text-[var(--ink-muted)]' : ''}`}>{s.title}</div>
                    <div className="text-[11px] text-[var(--ink-muted)]">
                      Paid by {s.paid_by} · Rs {Math.round(s.total_amount / s.people_count)} per person ({s.people_count} ways)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/campus/splits/${s.id}/settle`, { method: 'POST' });
                      onNotify('Bill updated');
                      load();
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] font-semibold cursor-pointer ${
                      s.settled ? 'bg-[var(--tone-win-soft)] text-[var(--tone-win)]' : 'bg-[var(--bg-sunken)] border border-[var(--border-strong)]'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{s.settled ? 'Settled' : 'Mark Paid'}</span>
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      <PlanesModal open={addOpen} title="Add a Verified PG / Hostel" onClose={() => setAddOpen(false)}>
        <form onSubmit={addHostel} className="space-y-3">
          <label className="block space-y-1 text-[12px]">
            <span>Hostel / PG name</span>
            <input required value={hName} onChange={(e) => setHName(e.target.value)} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-[12px]">
              <span>Near which gate / campus</span>
              <input value={hCampus} onChange={(e) => setHCampus(e.target.value)} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
            </label>
            <label className="space-y-1 text-[12px]">
              <span>All-in monthly rent (Rs)</span>
              <input type="number" value={hRent} onChange={(e) => setHRent(Number(e.target.value))} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2 num" />
            </label>
          </div>
          <label className="block space-y-1 text-[12px]">
            <span>Honest student review (Wi-Fi, water, mess, noise)</span>
            <textarea required rows={3} value={hNotes} onChange={(e) => setHNotes(e.target.value)} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] p-3" />
          </label>
          <div className="flex justify-end">
            <button type="submit" className="px-4 py-2 rounded-lg text-[13px] font-semibold bg-[var(--accent-action)] text-white cursor-pointer">Save Listing</button>
          </div>
        </form>
      </PlanesModal>
    </SmoothPanel>
  );
}
