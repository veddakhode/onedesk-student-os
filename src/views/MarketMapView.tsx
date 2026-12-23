import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { apiFetch } from '../api';
import { AuroraText, BlurReveal, FlowButton, ParkSegmented, PlanesModal, SearchField, SmoothPanel } from '../components/ui/MotionPrimitives';

export function MarketMapView({ onNotify }: { onNotify: (msg: string) => void }) {
  const [incumbents, setIncumbents] = useState<any[]>([]);
  const [layers, setLayers] = useState<string[]>([]);
  const [gaps, setGaps] = useState<any[]>([]);
  const [layer, setLayer] = useState('all');
  const [q, setQ] = useState('');
  const [addOpen, setAddOpen] = useState(false);

  const [name, setName] = useState('');
  const [newLayer, setNewLayer] = useState('School Hubs');
  const [whatTheyDo, setWhatTheyDo] = useState('');
  const [whatTheyMiss, setWhatTheyMiss] = useState('');
  const [ourOpening, setOurOpening] = useState('Oral Check');

  async function load() {
    const qs = new URLSearchParams();
    if (layer !== 'all') qs.set('layer', layer);
    if (q.trim()) qs.set('q', q.trim());
    const res = await apiFetch<any>(`/api/market?${qs.toString()}`);
    setIncumbents(res.incumbents);
    setLayers(res.layers);
    setGaps(res.gaps);
  }

  useEffect(() => {
    load();
  }, [layer, q]);

  async function addCompetitor(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch('/api/market/incumbents', {
      method: 'POST',
      body: JSON.stringify({
        name,
        layer: newLayer,
        what_they_do: whatTheyDo,
        what_they_miss: whatTheyMiss,
        our_opening: ourOpening,
      }),
    });
    setAddOpen(false);
    setName('');
    setWhatTheyDo('');
    setWhatTheyMiss('');
    onNotify('Competitor saved to database');
    load();
  }

  return (
    <SmoothPanel className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
        <div>
          <BlurReveal>
            <h1 className="text-[24px] font-extrabold"><AuroraText>22 Competitors</AuroraText> &amp; Market Openings</h1>
          </BlurReveal>
          <p className="text-[14px] text-[var(--ink-secondary)]">
            Every existing app in plain words—what is already crowded and what nobody does well yet.
          </p>
        </div>
        <FlowButton onClick={() => setAddOpen(true)}>
          <Plus className="w-4 h-4" />
          <span>Add Company</span>
        </FlowButton>
      </div>

      {/* Summary of 4 Gaps */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {gaps.map((g) => (
          <div key={g.id} className="craft-panel p-3.5 space-y-1">
            <div className="text-[11px] font-bold text-[var(--accent-action)]">#{g.rank} · {g.build_phase}</div>
            <div className="text-[14px] font-bold">{g.short_name}</div>
            <div className="text-[12px] text-[var(--ink-secondary)]">{g.why_others_fail}</div>
          </div>
        ))}
      </div>

      {/* Filter & Table */}
      <section className="craft-panel overflow-hidden">
        <div className="p-4 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
          <div className="w-full sm:w-72">
            <SearchField
              value={q}
              onChange={setQ}
              placeholder="Search company or gap..."
              label="Search competitors"
            />
          </div>
          <ParkSegmented
            label="Filter by category"
            value={layer}
            onChange={setLayer}
            options={[{ value: 'all', label: 'All' }, ...layers.map((l) => ({ value: l, label: l }))]}
          />
        </div>

        <div className="overflow-x-auto scroll-region">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="bg-[var(--bg-sunken)] border-b border-[var(--border-hairline)] text-[12px] text-[var(--ink-secondary)]">
                <th className="py-3 px-4 font-semibold">Company</th>
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold">What They Already Do</th>
                <th className="py-3 px-4 font-semibold">What They Miss</th>
                <th className="py-3 px-4 font-semibold">Our Opening</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {incumbents.map((item) => (
                <tr key={item.id} className="hover:bg-[var(--bg-sunken)]/60">
                  <td className="py-3 px-4 align-top">
                    <div className="font-bold text-[var(--ink-primary)]">{item.name}</div>
                    <div className="text-[11px] text-[var(--ink-muted)]">{item.scale_note}</div>
                  </td>
                  <td className="py-3 px-4 align-top whitespace-nowrap">
                    <span className="px-2 py-0.5 rounded bg-[var(--bg-sunken)] border border-[var(--border-hairline)] text-[11px]">
                      {item.layer}
                    </span>
                  </td>
                  <td className="py-3 px-4 align-top text-[var(--ink-secondary)]">{item.what_they_do}</td>
                  <td className="py-3 px-4 align-top text-[var(--ink-primary)]">{item.what_they_miss}</td>
                  <td className="py-3 px-4 align-top font-semibold text-[var(--accent-action)]">{item.our_opening}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <PlanesModal open={addOpen} title="Add Another Company" onClose={() => setAddOpen(false)}>
        <form onSubmit={addCompetitor} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-[12px]">
              <span>Company name</span>
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Notion" className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
            </label>
            <label className="space-y-1 text-[12px]">
              <span>Category</span>
              <select value={newLayer} onChange={(e) => setNewLayer(e.target.value)} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2">
                <option value="School Hubs">School Hubs</option>
                <option value="Courses & Videos">Courses &amp; Videos</option>
                <option value="Daily Study Apps">Daily Study Apps</option>
                <option value="Study Helpers">Study Helpers</option>
                <option value="Teacher Tools">Teacher Tools</option>
              </select>
            </label>
          </div>
          <label className="block space-y-1 text-[12px]">
            <span>What they already do</span>
            <input value={whatTheyDo} onChange={(e) => setWhatTheyDo(e.target.value)} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
          </label>
          <label className="block space-y-1 text-[12px]">
            <span>What they miss</span>
            <textarea required rows={3} value={whatTheyMiss} onChange={(e) => setWhatTheyMiss(e.target.value)} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] p-3" />
          </label>
          <label className="block space-y-1 text-[12px]">
            <span>Our opening</span>
            <input value={ourOpening} onChange={(e) => setOurOpening(e.target.value)} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
          </label>
          <div className="flex justify-end">
            <button type="submit" className="px-4 py-2 rounded-lg text-[13px] font-semibold bg-[var(--accent-action)] text-white cursor-pointer">Save Company</button>
          </div>
        </form>
      </PlanesModal>
    </SmoothPanel>
  );
}
