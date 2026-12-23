import React, { useEffect, useState } from 'react';
import { apiFetch, formatTime } from '../api';
import { SmoothPanel } from '../components/ui/MotionPrimitives';

export function BackendView({ liveEvents }: { liveEvents: any[] }) {
  const [status, setStatus] = useState<any>(null);
  const [selectedTable, setSelectedTable] = useState('student_tasks');
  const [tableData, setTableData] = useState<any>(null);
  const [apiPreview, setApiPreview] = useState<any>(null);
  const [previewPath, setPreviewPath] = useState('/api/health');

  async function loadStatus() {
    setStatus(await apiFetch('/api/backend/status'));
  }

  async function loadTable(name: string) {
    setSelectedTable(name);
    setTableData(await apiFetch(`/api/backend/table/${name}`));
  }

  useEffect(() => {
    loadStatus();
    loadTable('student_tasks');
  }, []);

  if (!status) {
    return <div className="craft-panel p-8 text-[13px] text-[var(--ink-muted)]">Checking SQLite backend...</div>;
  }

  const cols = tableData?.rows?.[0] ? Object.keys(tableData.rows[0]).slice(0, 6) : [];
  const mergedLogs = [...liveEvents, ...(status.logs || [])].slice(0, 12);

  return (
    <SmoothPanel className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
        <div>
          <h1 className="text-[22px] font-bold text-[var(--ink-primary)]">Live Backend &amp; Database Explorer</h1>
          <p className="text-[14px] text-[var(--ink-secondary)]">
            Inspect every real SQLite table, test API endpoints live, and watch real-time updates arrive.
          </p>
        </div>
        <span className="px-3 py-1 rounded-full text-[12px] font-semibold bg-[var(--tone-win-soft)] text-[var(--tone-win)]">
          Server up · {status.uptime_seconds}s
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="craft-panel p-4">
          <div className="text-[12px] text-[var(--ink-muted)]">Server Runtime</div>
          <div className="num text-[18px] font-bold mt-1">{status.runtime}</div>
        </div>
        <div className="craft-panel p-4">
          <div className="text-[12px] text-[var(--ink-muted)]">SQLite Tables</div>
          <div className="num text-[22px] font-bold mt-1">{status.tables.length}</div>
        </div>
        <div className="craft-panel p-4">
          <div className="text-[12px] text-[var(--ink-muted)]">API Routes</div>
          <div className="num text-[22px] font-bold mt-1">{status.endpoints.length}</div>
        </div>
        <div className="craft-panel p-4">
          <div className="text-[12px] text-[var(--ink-muted)]">Live Browsers (SSE)</div>
          <div className="num text-[22px] font-bold mt-1">{status.sse_clients}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] gap-5 items-start">
        <div className="craft-panel p-3 space-y-1 max-h-[500px] overflow-y-auto scroll-region">
          <div className="px-2 py-1 text-[12px] font-semibold text-[var(--ink-muted)]">Database Tables ({status.tables.length})</div>
          {status.tables.map((t: any) => (
            <button
              key={t.name}
              type="button"
              onClick={() => loadTable(t.name)}
              className={`w-full px-3 py-2 rounded-lg flex items-center justify-between text-left text-[12px] cursor-pointer ${
                t.name === selectedTable ? 'bg-[var(--accent-soft)] text-[var(--accent-action)] font-bold' : 'hover:bg-[var(--bg-sunken)]'
              }`}
            >
              <span className="num truncate">{t.name}</span>
              <span className="num text-[11px] text-[var(--ink-muted)]">{t.rows}</span>
            </button>
          ))}
        </div>

        <div className="space-y-4">
          <section className="craft-panel overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex items-center justify-between bg-[var(--bg-sunken)]">
              <h2 className="text-[14px] font-bold num">{selectedTable}</h2>
              <span className="text-[12px] text-[var(--ink-muted)]">{tableData?.count || 0} rows loaded</span>
            </div>
            <div className="overflow-x-auto scroll-region">
              {cols.length ? (
                <table className="w-full text-left border-collapse text-[12px]">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-sunken)]">
                      {cols.map((c) => <th key={c} className="py-2 px-3 font-semibold">{c}</th>)}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {tableData.rows.slice(0, 8).map((row: any, idx: number) => (
                      <tr key={idx}>
                        {cols.map((c) => (
                          <td key={c} className="py-2 px-3 text-[var(--ink-secondary)] max-w-[200px] truncate">
                            {String(row[c] ?? '')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="p-6 text-[13px] text-[var(--ink-muted)]">No rows in this table yet.</div>
              )}
            </div>
          </section>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <section className="craft-panel p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-[14px] font-semibold">API Endpoint Tester</h3>
                <code className="num text-[11px] text-[var(--accent-action)]">{previewPath}</code>
              </div>
              <div className="max-h-[210px] overflow-y-auto scroll-region pr-1 divide-y divide-[var(--border-hairline)]">
                {status.endpoints
                  .filter((e: any) => e.path !== '/api/events')
                  .map((ep: any) => (
                    <div key={ep.path} className="py-2 flex items-center justify-between gap-2 text-[12px]">
                      <div>
                        <code className="num font-semibold">{ep.path}</code>
                        <div className="text-[11px] text-[var(--ink-muted)]">{ep.desc}</div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          setPreviewPath(ep.path);
                          setApiPreview(await apiFetch(ep.path));
                        }}
                        className="px-2.5 py-1 rounded bg-[var(--bg-sunken)] border border-[var(--border-hairline)] font-semibold cursor-pointer shrink-0"
                      >
                        Test
                      </button>
                    </div>
                  ))}
              </div>
              {apiPreview && (
                <pre className="p-3 rounded-xl bg-[var(--bg-sunken)] text-[11px] num max-h-[170px] overflow-auto scroll-region">
                  {JSON.stringify(apiPreview, null, 2)}
                </pre>
              )}
            </section>

            <section className="craft-panel p-4 space-y-2.5">
              <h3 className="text-[14px] font-semibold">Live Activity Stream</h3>
              <div className="divide-y divide-[var(--border-hairline)] max-h-[340px] overflow-y-auto scroll-region pr-1">
                {mergedLogs.map((ev: any, idx: number) => (
                  <div key={`${ev.id}-${idx}`} className="py-2 flex items-start justify-between gap-2 text-[12px]">
                    <div>
                      <span className="font-semibold">{ev.area}:</span>{' '}
                      <span className="text-[var(--ink-secondary)]">{ev.message}</span>
                    </div>
                    <span className="num text-[11px] text-[var(--ink-muted)] shrink-0">{formatTime(ev.created_at)}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </SmoothPanel>
  );
}
