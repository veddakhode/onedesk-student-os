import React, { useEffect, useState } from 'react';
import { CheckCircle2, Plus, Wallet } from 'lucide-react';
import { apiFetch } from '../api';
import { CraftSkeleton, SmoothPanel } from '../components/ui/MotionPrimitives';

export function WalletView({ onNotify }: { onNotify: (msg: string) => void }) {
  const [data, setData] = useState<any>(null);
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState(350);
  const [category, setCategory] = useState('Food & Mess');
  const [entryType, setEntryType] = useState<'expense' | 'income'>('expense');

  async function load() {
    setData(await apiFetch('/api/campus/wallet'));
  }

  useEffect(() => {
    load();
  }, []);

  async function addEntry(e: React.FormEvent) {
    e.preventDefault();
    if (!label.trim()) return;
    await apiFetch('/api/campus/wallet/entries', {
      method: 'POST',
      body: JSON.stringify({ label, category, amount, entry_type: entryType }),
    });
    setLabel('');
    onNotify('Saved to student wallet');
    load();
  }

  if (!data) return <CraftSkeleton rows={4} />;

  return (
    <SmoothPanel className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
        <div>
          <h1 className="text-[22px] font-bold text-[var(--ink-primary)]">Scholarships &amp; Monthly Student Wallet</h1>
          <p className="text-[14px] text-[var(--ink-secondary)]">
            Track monthly pocket money, pinned college &amp; hostel cost, and matched scholarships in one place.
          </p>
        </div>
        <div className="craft-panel px-4 py-2 flex items-center gap-2 text-[13px]">
          <Wallet className="w-4 h-4 text-[var(--tone-win)]" />
          <span>Left this month: <strong className="num text-[var(--tone-win)]">Rs {data.summary.balance.toLocaleString()}</strong></span>
        </div>
      </div>

      {data.campusPlan && (
        <section className="craft-panel p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[12px] font-semibold text-[var(--accent-cyan)]">Synced From Pinned College &amp; Hostel</div>
            <div className="text-[14px] font-bold text-[var(--ink-primary)]">
              {data.campusPlan.pinnedCollege?.name || 'No college pinned'} + {data.campusPlan.pinnedHostel?.name || 'No hostel pinned'}
            </div>
            <div className="text-[12px] text-[var(--ink-secondary)] num">
              Tuition Rs {data.campusPlan.monthlyTuition.toLocaleString()}/mo · Hostel Rs {data.campusPlan.monthlyHostel.toLocaleString()}/mo · Applied Aid -Rs {data.campusPlan.monthlyAid.toLocaleString()}/mo
            </div>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-[var(--ink-muted)]">Estimated Net Campus Cost</div>
            <div className="num text-[20px] font-extrabold text-[var(--accent-action)]">
              Rs {data.campusPlan.netMonthlyCampusCost.toLocaleString()}/mo
            </div>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-5">
        <section className="craft-panel p-5 space-y-3">
          <h2 className="text-[16px] font-bold">Matched Scholarships ({data.scholarships.length})</h2>
          <div className="space-y-3">
            {data.scholarships.map((s: any) => (
              <div key={s.id} className="p-3.5 rounded-xl bg-[var(--bg-sunken)] flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-[14px] font-bold">{s.name}</div>
                  <div className="text-[12px] text-[var(--ink-secondary)]">{s.provider} · {s.eligibility}</div>
                  <div className="text-[11px] text-[var(--ink-muted)]">Deadline: {s.deadline}</div>
                </div>
                <div className="text-right space-y-1.5">
                  <div className="num text-[15px] font-bold text-[var(--tone-win)]">Rs {s.amount_year.toLocaleString()}/yr</div>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/campus/scholarships/${s.id}/apply`, { method: 'POST' });
                      onNotify('Scholarship status updated');
                      load();
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] font-semibold cursor-pointer ${
                      s.applied ? 'bg-[var(--tone-win-soft)] text-[var(--tone-win)]' : 'bg-[var(--accent-action)] text-white'
                    }`}
                  >
                    {s.applied && <CheckCircle2 className="w-3.5 h-3.5" />}
                    <span>{s.applied ? 'Applied' : 'Mark Applied'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="craft-panel p-5 space-y-4">
          <h2 className="text-[16px] font-bold">Monthly Budget Log</h2>
          <form onSubmit={addEntry} className="space-y-2.5">
            <div className="flex gap-2">
              <input required value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Mess tiffin, bus pass, stipend..." className="min-w-0 flex-1 rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2 text-[13px]" />
              <input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-24 shrink-0 rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-2.5 py-2 num text-[13px]" />
            </div>
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
              <select value={entryType} onChange={(e) => setEntryType(e.target.value as any)} className="rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-2.5 py-1.5 text-[12px]">
                <option value="expense">Spent</option>
                <option value="income">Received</option>
              </select>
              <input value={category} onChange={(e) => setCategory(e.target.value)} className="min-w-0 flex-1 rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-2.5 py-1.5 text-[12px]" />
              <button type="submit" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--accent-action)] text-white text-[12px] font-semibold cursor-pointer shrink-0">
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </form>

          <div className="divide-y divide-[var(--border-hairline)]">
            {data.entries.map((e: any) => (
              <div key={e.id} className="py-2 flex items-center justify-between text-[13px]">
                <div>
                  <div className="font-medium">{e.label}</div>
                  <div className="text-[11px] text-[var(--ink-muted)]">{e.category}</div>
                </div>
                <span className={`num font-bold ${e.entry_type === 'income' ? 'text-[var(--tone-win)]' : 'text-[var(--ink-primary)]'}`}>
                  {e.entry_type === 'income' ? '+' : '-'}Rs {e.amount.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </SmoothPanel>
  );
}
