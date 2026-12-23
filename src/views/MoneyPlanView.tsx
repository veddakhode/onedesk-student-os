import React, { useEffect, useState } from 'react';
import { apiFetch, formatMoney } from '../api';
import { NumberTicker, ParkSegmented, SmoothPanel } from '../components/ui/MotionPrimitives';

export function MoneyPlanView({ onNotify }: { onNotify: (msg: string) => void }) {
  const [scenarios, setScenarios] = useState<any[]>([]);
  const [activeId, setActiveId] = useState('');
  const [inputs, setInputs] = useState<any>(null);
  const [projection, setProjection] = useState<any>(null);
  const [planName, setPlanName] = useState('');

  useEffect(() => {
    apiFetch<{ items: any[] }>('/api/money/scenarios').then((res) => {
      setScenarios(res.items);
      if (res.items[0]) {
        setActiveId(res.items[0].id);
        setInputs(res.items[0].inputs);
        setProjection(res.items[0].projection);
        setPlanName(res.items[0].name);
      }
    });
  }, []);

  async function updateInput(key: string, val: number) {
    const next = { ...inputs, [key]: val };
    setInputs(next);
    const calc = await apiFetch('/api/money/calculate', {
      method: 'POST',
      body: JSON.stringify({ inputs: next }),
    });
    setProjection(calc);
  }

  async function savePlan(e: React.FormEvent) {
    e.preventDefault();
    if (!planName.trim()) return;
    await apiFetch('/api/money/scenarios', {
      method: 'POST',
      body: JSON.stringify({ name: planName.trim(), inputs }),
    });
    onNotify('Saved money plan to SQLite');
    const res = await apiFetch<{ items: any[] }>('/api/money/scenarios');
    setScenarios(res.items);
  }

  if (!projection || !inputs) {
    return <div className="craft-panel p-8 text-[13px] text-[var(--ink-muted)]">Loading money planner...</div>;
  }

  const quarters = projection.quarters || [];
  const maxVal = Math.max(100000, ...quarters.map((q: any) => q.total)) * 1.12;
  const w = 740;
  const h = 230;
  const padL = 56;
  const padB = 30;
  const plotW = w - padL - 20;
  const plotH = h - 46;
  const barW = Math.floor(plotW / quarters.length) - 10;

  return (
    <SmoothPanel className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
        <div>
          <h1 className="text-[22px] font-bold text-[var(--ink-primary)]">Simple Money &amp; Growth Planner</h1>
          <p className="text-[14px] text-[var(--ink-secondary)]">
            Test your own editable pricing and customer numbers across Student Pro, Oral Check teams, schools, and hiring partners.
          </p>
        </div>
        <ParkSegmented
          label="Preset plans"
          value={activeId}
          onChange={(id) => {
            const found = scenarios.find((s) => s.id === id);
            if (!found) return;
            setActiveId(id);
            setInputs(found.inputs);
            setProjection(found.projection);
            setPlanName(found.name);
          }}
          options={scenarios.map((s) => ({ value: s.id, label: s.name.replace(' (Editable)', '') }))}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="craft-panel p-4">
          <div className="text-[12px] text-[var(--ink-muted)]">Year 1 Yearly Sales</div>
          <div className="text-[26px] font-bold mt-1 text-[var(--accent-action)]">
            <NumberTicker value={projection.summary.year1Yearly} prefix="$" />
          </div>
          <div className="text-[12px] text-[var(--ink-secondary)]">About {formatMoney(projection.summary.year1Monthly)}/month</div>
        </div>
        <div className="craft-panel p-4">
          <div className="text-[12px] text-[var(--ink-muted)]">Year 3 Yearly Sales</div>
          <div className="text-[26px] font-bold mt-1 text-[var(--tone-win)]">
            <NumberTicker value={projection.summary.year3Yearly} prefix="$" />
          </div>
          <div className="text-[12px] text-[var(--ink-secondary)]">All 4 revenue lines combined</div>
        </div>
        <div className="craft-panel p-4">
          <div className="text-[12px] text-[var(--ink-muted)]">Profit Margin Kept</div>
          <div className="num text-[26px] font-bold mt-1">{projection.summary.marginPct}%</div>
          <div className="text-[12px] text-[var(--ink-secondary)]">After server &amp; voice costs</div>
        </div>
        <div className="craft-panel p-4">
          <div className="text-[12px] text-[var(--ink-muted)]">Year 3 Net Result</div>
          <div className="num text-[26px] font-bold mt-1">{formatMoney(projection.summary.year3Net)}</div>
          <div className="text-[12px] text-[var(--ink-secondary)]">Editable planning estimate</div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.5fr_1fr] gap-5 items-start">
        <div className="space-y-4">
          <section className="craft-panel p-4 space-y-3 overflow-x-auto scroll-region">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold">3-Year Growth Picture (Quarterly)</h2>
              <div className="flex flex-wrap gap-3 text-[11px] text-[var(--ink-secondary)]">
                <span>■ Oral Check</span>
                <span className="text-[var(--tone-win)]">■ Student Pro</span>
                <span className="text-[var(--tone-warn)]">■ Schools</span>
                <span className="text-[var(--ink-muted)]">■ Job Hiring</span>
              </div>
            </div>
            <svg viewBox={`0 0 ${w} ${h}`} className="w-full min-w-[540px] h-auto" role="img" aria-label="12 quarter money projection">
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = 16 + plotH * (1 - t);
                return (
                  <g key={t}>
                    <line x1={padL} y1={y} x2={w - 12} y2={y} stroke="var(--border-hairline)" />
                    <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="var(--ink-muted)">
                      {formatMoney(maxVal * t)}
                    </text>
                  </g>
                );
              })}
              {quarters.map((q: any, idx: number) => {
                const x = padL + idx * (plotW / quarters.length) + 4;
                let curY = 16 + plotH;
                const parts = [
                  { val: q.oral, fill: 'var(--accent-action)' },
                  { val: q.pro, fill: 'var(--tone-win)' },
                  { val: q.schools, fill: 'var(--tone-warn)' },
                  { val: q.hiring, fill: 'var(--ink-muted)' },
                ];
                return (
                  <g key={q.label}>
                    {parts.map((pt, i) => {
                      const bh = Math.max(0, (pt.val / maxVal) * plotH);
                      curY -= bh;
                      return <rect key={i} x={x} y={curY} width={barW} height={bh} fill={pt.fill} rx="2" />;
                    })}
                    <text x={x + barW / 2} y={h - 8} textAnchor="middle" fontSize="10" fill="var(--ink-secondary)">
                      {q.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </section>

          <section className="craft-panel overflow-x-auto scroll-region">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[var(--bg-sunken)] border-b border-[var(--border-hairline)] text-[12px]">
                  <th className="py-2.5 px-4">Year</th>
                  <th className="py-2.5 px-4">Oral Check</th>
                  <th className="py-2.5 px-4">Student Pro</th>
                  <th className="py-2.5 px-4">Schools</th>
                  <th className="py-2.5 px-4">Job Hiring</th>
                  <th className="py-2.5 px-4 font-bold">Total Sales</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] num">
                {projection.years.map((y: any) => (
                  <tr key={y.year}>
                    <td className="py-2.5 px-4 font-semibold">{y.year}</td>
                    <td className="py-2.5 px-4">${y.oral.toLocaleString()}</td>
                    <td className="py-2.5 px-4">${y.pro.toLocaleString()}</td>
                    <td className="py-2.5 px-4">${y.schools.toLocaleString()}</td>
                    <td className="py-2.5 px-4">${y.hiring.toLocaleString()}</td>
                    <td className="py-2.5 px-4 font-bold text-[var(--accent-action)]">${y.total.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>

        <aside className="craft-panel p-5 space-y-4">
          <h2 className="text-[15px] font-semibold">Adjust Your Numbers</h2>
          {[
            { key: 'oralOrgs', label: 'Oral Check companies (Y1)', min: 2, max: 60, step: 1 },
            { key: 'oralYearlyPrice', label: 'Yearly price per company ($)', min: 6000, max: 45000, step: 2000 },
            { key: 'studentProUsers', label: 'Paid Student Pro users (Y1)', min: 100, max: 10000, step: 100 },
            { key: 'schoolCount', label: 'Partner schools (Y1)', min: 0, max: 40, step: 1 },
            { key: 'hiringCompanies', label: 'Hiring companies (Y1)', min: 0, max: 50, step: 1 },
            { key: 'marginPct', label: 'Margin kept (%)', min: 50, max: 90, step: 1 },
          ].map((sl) => (
            <label key={sl.key} className="block space-y-1 text-[12px]">
              <div className="flex justify-between font-medium">
                <span>{sl.label}</span>
                <span className="num font-bold">{Number(inputs[sl.key]).toLocaleString()}</span>
              </div>
              <input
                type="range"
                min={sl.min}
                max={sl.max}
                step={sl.step}
                value={inputs[sl.key]}
                onChange={(e) => updateInput(sl.key, Number(e.target.value))}
                className="w-full accent-[var(--accent-action)]"
              />
            </label>
          ))}

          <form onSubmit={savePlan} className="pt-3 border-t border-[var(--border-hairline)] space-y-2">
            <label className="block text-[12px] font-medium">Save plan name</label>
            <input
              value={planName}
              onChange={(e) => setPlanName(e.target.value)}
              className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2 text-[13px]"
            />
            <button type="submit" className="w-full py-2 rounded-lg text-[13px] font-semibold bg-[var(--accent-action)] text-white cursor-pointer">
              Save Plan to SQLite
            </button>
          </form>
        </aside>
      </div>
    </SmoothPanel>
  );
}
