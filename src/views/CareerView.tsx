import React, { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, Plus, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../api';
import { AuroraText, BlurReveal, FlowButton, ParkProgress, ParkSegmented, PlanesModal, SmoothPanel } from '../components/ui/MotionPrimitives';

export function CareerView({ onNotify }: { onNotify: (msg: string) => void }) {
  const [projects, setProjects] = useState<any[]>([]);
  const [scenarios, setScenarios] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [oralProof, setOralProof] = useState<any[]>([]);
  const [writingProof, setWritingProof] = useState<any[]>([]);
  const [scId, setScId] = useState('');
  const [candName, setCandName] = useState('Alex (Sample)');
  const [projLink, setProjLink] = useState('github.com/example/billing-webhooks');
  const [answer, setAnswer] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyResult, setVerifyResult] = useState<any>(null);
  const [addProjOpen, setAddProjOpen] = useState(false);
  const [pTitle, setPTitle] = useState('');
  const [pSummary, setPSummary] = useState('');
  const [pLink, setPLink] = useState('');

  async function load() {
    const res = await apiFetch<any>('/api/job/overview');
    setProjects(res.projects);
    setScenarios(res.scenarios);
    setSubmissions(res.submissions);
    setOralProof(res.oralProof || []);
    setWritingProof(res.writingProof || []);
    if (!scId && res.scenarios[0]) setScId(res.scenarios[0].id);
    if (!verifyCode && res.submissions[0]) setVerifyCode(res.submissions[0].share_code);
  }

  useEffect(() => {
    load();
  }, []);

  const activeScenario = scenarios.find((s) => s.id === scId) || scenarios[0];

  async function submitDefense(e: React.FormEvent) {
    e.preventDefault();
    if (!activeScenario || !answer.trim()) return;
    const res = await apiFetch<any>('/api/job/submissions', {
      method: 'POST',
      body: JSON.stringify({
        scenario_id: activeScenario.id,
        candidate_name: candName,
        project_link: projLink,
        answer_summary: answer,
      }),
    });
    setVerifyCode(res.shareCode);
    setVerifyResult(await apiFetch(`/api/job/verify/${res.shareCode}`));
    setAnswer('');
    onNotify(`Skill badge earned (${res.overall}/100, +40 XP)`);
    load();
  }

  async function checkCode(code: string) {
    if (!code.trim()) return;
    try {
      setVerifyResult(await apiFetch(`/api/job/verify/${encodeURIComponent(code.trim())}`));
      onNotify('Share code verified');
    } catch (err: any) {
      setVerifyResult({ valid: false, error: err.message });
    }
  }

  async function addProject(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch('/api/job/projects', {
      method: 'POST',
      body: JSON.stringify({ title: pTitle, summary: pSummary, link_url: pLink }),
    });
    setAddProjOpen(false);
    setPTitle('');
    setPSummary('');
    setPLink('');
    onNotify('Project added to portfolio');
    load();
  }

  return (
    <SmoothPanel className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
        <div>
          <BlurReveal>
            <h1 className="text-[24px] font-extrabold"><AuroraText>Portfolio &amp; Job Prep</AuroraText></h1>
          </BlurReveal>
          <p className="text-[14px] text-[var(--ink-secondary)]">
            Showcase real projects, practice tough interview situations, and earn verified skill links.
          </p>
        </div>
        <FlowButton onClick={() => setAddProjOpen(true)}>
          <Plus className="w-4 h-4" />
          <span>Add Project</span>
        </FlowButton>
      </div>

      {/* Portfolio Projects (Magic UI Border Beam on verified projects) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {projects.map((p) => (
          <div key={p.id} className={`craft-panel p-4 space-y-2 ${p.verified_score >= 80 ? 'magic-beam-border' : ''}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold text-[var(--accent-action)]">{p.course_or_tag}</div>
                <h2 className="text-[16px] font-bold">{p.title}</h2>
              </div>
              {p.verified_score > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--tone-win-soft)] text-[var(--tone-win)] text-[11px] font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" /> {p.verified_score}/100
                </span>
              )}
            </div>
            <p className="text-[13px] text-[var(--ink-secondary)]">{p.summary}</p>
            <div className="flex items-center justify-between pt-2 text-[12px] text-[var(--ink-muted)]">
              <span>{p.skills}</span>
              <span className="inline-flex items-center gap-1 text-[var(--accent-action)]">
                <ExternalLink className="w-3 h-3" /> {p.link_url}
              </span>
            </div>
          </div>
        ))}
      </div>

      {activeScenario && (
        <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-5">
          <section className="craft-panel p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[16px] font-bold">Practice Job Scenario</h2>
              <ParkSegmented
                label="Job track"
                value={activeScenario.id}
                onChange={setScId}
                options={scenarios.map((s) => ({ value: s.id, label: s.role_track }))}
              />
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-hairline)] space-y-1.5">
              <div className="text-[13px] font-semibold">{activeScenario.title}</div>
              <div className="text-[12px] text-[var(--ink-secondary)]">{activeScenario.situation}</div>
              <div className="text-[13px] font-medium pt-1">{activeScenario.prompt}</div>
            </div>

            <form onSubmit={submitDefense} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 text-[12px]">
                  <span>Your name</span>
                  <input required value={candName} onChange={(e) => setCandName(e.target.value)} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
                </label>
                <label className="space-y-1 text-[12px]">
                  <span>Project link</span>
                  <input value={projLink} onChange={(e) => setProjLink(e.target.value)} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
                </label>
              </div>
              <textarea
                required
                rows={4}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Walk through the exact fix, database/code checks, rollback plan, and how you update users..."
                className="w-full rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-hairline)] p-3 text-[14px]"
              />
              <button type="submit" className="px-4 py-2 rounded-lg text-[13px] font-semibold bg-[var(--accent-action)] text-white cursor-pointer">
                Score &amp; Create Share Code
              </button>
            </form>
          </section>

          <section className="craft-panel p-5 space-y-4">
            <h3 className="text-[15px] font-semibold">Verify a Candidate Skill Link</h3>
            <p className="text-[12px] text-[var(--ink-secondary)]">
              Employers paste a share code to confirm a candidate actually passed this real-world check.
            </p>
            <div className="flex gap-2">
              <input
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                placeholder="Paste share code..."
                className="min-w-0 flex-1 rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2 num text-[13px]"
              />
              <button type="button" onClick={() => checkCode(verifyCode)} className="px-3.5 py-2 rounded-lg text-[13px] font-semibold bg-[var(--ink-primary)] text-[var(--bg-canvas)] cursor-pointer shrink-0">
                Check
              </button>
            </div>
            {verifyResult && (
              <div className="p-3.5 rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-strong)] space-y-1.5 text-[12px]">
                <div className="font-semibold text-[var(--tone-win)] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  {verifyResult.valid ? `Verified: ${verifyResult.candidate_name} (${verifyResult.overall_score}/100)` : verifyResult.error}
                </div>
                {verifyResult.valid && (
                  <>
                    <div>Scenario: {verifyResult.scenario}</div>
                    <div>Project: {verifyResult.project_link}</div>
                    <div>Pacing: {verifyResult.pacing_note}</div>
                  </>
                )}
              </div>
            )}

            <div className="pt-2 border-t border-[var(--border-hairline)] space-y-2">
              <div className="text-[12px] font-semibold text-[var(--ink-muted)]">Issued Skill Links ({submissions.length})</div>
              {submissions.map((sub) => (
                <div key={sub.id} className="p-2.5 rounded-lg bg-[var(--bg-sunken)] flex items-center justify-between gap-2 text-[12px]">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{sub.candidate_name} — {sub.overall_score}/100</div>
                    <ParkProgress value={sub.overall_score} tone={sub.overall_score >= 75 ? 'win' : 'warn'} />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setVerifyCode(sub.share_code);
                      checkCode(sub.share_code);
                    }}
                    className="num px-2 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)] cursor-pointer shrink-0"
                  >
                    {sub.share_code.slice(0, 8)}…
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {(oralProof.length > 0 || writingProof.length > 0) && (
        <section className="craft-panel p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-bold">Unified Student Proof Ledger</h2>
              <p className="text-[12.5px] text-[var(--ink-secondary)]">
                Automatically pulls verified Oral Checks and Honest Writing histories into your employer portfolio.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  window.location.hash = '#/oral';
                }}
                className="px-3 py-1.5 rounded-xl bg-[var(--bg-sunken)] text-[12px] font-semibold cursor-pointer hover:bg-[var(--accent-soft)] transition-colors"
              >
                Open Oral Check
              </button>
              <button
                type="button"
                onClick={() => {
                  window.location.hash = '#/writing';
                }}
                className="px-3 py-1.5 rounded-xl bg-[var(--bg-sunken)] text-[12px] font-semibold cursor-pointer hover:bg-[var(--accent-soft)] transition-colors"
              >
                Open Writing Desk
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {oralProof.slice(0, 2).map((o: any) => (
              <div key={o.id} className="p-3 rounded-xl bg-[var(--bg-sunken)] flex items-center justify-between gap-2 text-[12.5px]">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[var(--accent-cyan)]">Oral Defense · {o.subject}</div>
                  <div className="font-semibold truncate">{o.title}</div>
                </div>
                <span className="num font-bold text-[var(--tone-win)] shrink-0">{o.overall_score || 0}/100</span>
              </div>
            ))}
            {writingProof.slice(0, 2).map((w: any) => (
              <div key={w.id} className="p-3 rounded-xl bg-[var(--bg-sunken)] flex items-center justify-between gap-2 text-[12.5px]">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[var(--accent-cyan)]">Writing Timeline · {w.course}</div>
                  <div className="font-semibold truncate">{w.title}</div>
                </div>
                <span className="num font-bold text-[var(--tone-win)] shrink-0">{w.summary?.human_checked_pct || 0}% human</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <PlanesModal open={addProjOpen} title="Add Portfolio Project" onClose={() => setAddProjOpen(false)}>
        <form onSubmit={addProject} className="space-y-3">
          <label className="block space-y-1 text-[12px]">
            <span>Project title</span>
            <input required value={pTitle} onChange={(e) => setPTitle(e.target.value)} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
          </label>
          <label className="block space-y-1 text-[12px]">
            <span>Link (GitHub, demo, or portfolio)</span>
            <input value={pLink} onChange={(e) => setPLink(e.target.value)} placeholder="github.com/..." className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
          </label>
          <label className="block space-y-1 text-[12px]">
            <span>What did you build and why does it matter?</span>
            <textarea required rows={3} value={pSummary} onChange={(e) => setPSummary(e.target.value)} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] p-3" />
          </label>
          <div className="flex justify-end">
            <button type="submit" className="px-4 py-2 rounded-lg text-[13px] font-semibold bg-[var(--accent-action)] text-white cursor-pointer">Save Project</button>
          </div>
        </form>
      </PlanesModal>
    </SmoothPanel>
  );
}
