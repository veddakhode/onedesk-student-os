import React, { useEffect, useState } from 'react';
import { Calculator, CheckCircle2, Circle, Plus } from 'lucide-react';
import { apiFetch } from '../api';
import { AuroraText, BlurReveal, CraftSkeleton, FlowButton, ParkProgress, ParkSegmented, PlanesModal, SmoothPanel } from '../components/ui/MotionPrimitives';
import type { Course, StudentTask } from '../types';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const HOURS = ['09:00 AM', '11:00 AM', '02:00 PM', '03:00 PM'];

export function ClassesView({ onNotify }: { onNotify: (msg: string) => void }) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [tasks, setTasks] = useState<StudentTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'cards'>('grid');
  const [showAddCourse, setShowAddCourse] = useState(false);

  const [currentPct, setCurrentPct] = useState(87);
  const [finalWeight, setFinalWeight] = useState(30);
  const [targetPct, setTargetPct] = useState(90);
  const [calcResult, setCalcResult] = useState<{ needed: number; achievable: boolean } | null>(null);

  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [instructor, setInstructor] = useState('');
  const [days, setDays] = useState('Mon / Wed');
  const [time, setTime] = useState('11:00 AM');

  async function load() {
    setLoading(true);
    try {
      const res = await apiFetch<{ courses: Course[]; tasks: StudentTask[] }>('/api/classes');
      setCourses(res.courses);
      setTasks(res.tasks);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    apiFetch<{ needed: number; achievable: boolean }>('/api/classes/gpa', {
      method: 'POST',
      body: JSON.stringify({ currentPct, finalWeightPct: finalWeight, targetGradePct: targetPct }),
    }).then(setCalcResult);
  }, [currentPct, finalWeight, targetPct]);

  async function handleCreateCourse(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch('/api/classes/courses', {
      method: 'POST',
      body: JSON.stringify({ code, title, instructor, schedule_days: days, schedule_time: time }),
    });
    setCode('');
    setTitle('');
    setInstructor('');
    setShowAddCourse(false);
    onNotify('Class added to timetable');
    load();
  }

  if (loading) return <CraftSkeleton rows={4} />;

  const totalCredits = courses.reduce((s, c) => s + Number(c.credits || 3), 0);
  const weightedAvg = courses.length
    ? Math.round((courses.reduce((s, c) => s + c.current_pct * c.credits, 0) / totalCredits) * 10) / 10
    : 0;
  const gpa = Math.min(4.0, Math.round((weightedAvg / 100) * 400) / 100);

  return (
    <SmoothPanel className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
        <div>
          <BlurReveal>
            <h1 className="text-[24px] font-extrabold"><AuroraText>Classes, Timetable</AuroraText> &amp; GPA</h1>
          </BlurReveal>
          <p className="text-[14px] text-[var(--ink-secondary)]">
            Click any open slot on the weekly grid to add a class, check off tasks, and compute final scores.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ParkSegmented
            label="Timetable view"
            value={viewMode}
            onChange={setViewMode}
            options={[
              { value: 'grid', label: 'Weekly Grid' },
              { value: 'cards', label: 'Grade Cards' },
            ]}
          />
          <div className="craft-panel px-3.5 py-2 text-[13px]">
            GPA: <strong className="num text-[var(--accent-action)]">{gpa.toFixed(2)}</strong>
          </div>
          <FlowButton onClick={() => setShowAddCourse(true)}>
            <Plus className="w-4 h-4" />
            <span>Add Class</span>
          </FlowButton>
        </div>
      </div>

      {viewMode === 'grid' ? (
        <section className="craft-panel overflow-x-auto scroll-region">
          <table className="w-full text-left border-collapse text-[12px] min-w-[680px]">
            <thead>
              <tr className="bg-[var(--bg-sunken)] border-b border-[var(--border-hairline)]">
                <th className="py-3 px-3 font-semibold w-28">Time</th>
                {DAYS.map((d) => <th key={d} className="py-3 px-3 font-semibold">{d}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {HOURS.map((hr) => (
                <tr key={hr}>
                  <td className="py-3 px-3 num font-semibold text-[var(--ink-muted)] align-top">{hr}</td>
                  {DAYS.map((day) => {
                    const hit = courses.find((c) => c.schedule_days.includes(day) && c.schedule_time === hr);
                    return (
                      <td key={day} className="p-2 align-top">
                        {hit ? (
                          <div className="p-2.5 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-action)]/40 space-y-1">
                            <div className="font-bold text-[var(--accent-action)]">{hit.code}</div>
                            <div className="font-semibold text-[var(--ink-primary)] leading-tight">{hit.title}</div>
                            <div className="text-[11px] text-[var(--ink-muted)]">{hit.room} · {hit.current_pct}%</div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setDays(day);
                              setTime(hr);
                              setShowAddCourse(true);
                            }}
                            className="w-full h-16 rounded-lg border border-dashed border-[var(--border-hairline)] text-[11px] text-[var(--ink-muted)] hover:border-[var(--accent-action)] hover:text-[var(--accent-action)] cursor-pointer"
                          >
                            + Add
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courses.map((c) => (
            <div key={c.id} className="craft-panel p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[12px] font-semibold text-[var(--accent-action)]">{c.code} · {c.credits} credits</div>
                  <h2 className="text-[16px] font-bold text-[var(--ink-primary)]">{c.title}</h2>
                  <div className="text-[12px] text-[var(--ink-secondary)]">
                    {c.instructor} · {c.room} · {c.schedule_days} at {c.schedule_time}
                  </div>
                </div>
                <div className="text-right">
                  <div className="num text-[20px] font-bold text-[var(--ink-primary)]">{c.current_pct}%</div>
                  <div className="text-[11px] text-[var(--ink-muted)]">Goal {c.target_pct}%</div>
                </div>
              </div>
              <ParkProgress value={c.current_pct} tone={c.current_pct >= c.target_pct ? 'win' : 'accent'} />
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="craft-panel p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-[var(--accent-action)]" />
            <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">Final Exam Score Calculator</h2>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <label className="space-y-1 text-[12px]">
              <span>Current (%)</span>
              <input type="number" value={currentPct} onChange={(e) => setCurrentPct(Number(e.target.value))} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2 num" />
            </label>
            <label className="space-y-1 text-[12px]">
              <span>Final weight (%)</span>
              <input type="number" value={finalWeight} onChange={(e) => setFinalWeight(Number(e.target.value))} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2 num" />
            </label>
            <label className="space-y-1 text-[12px]">
              <span>Goal (%)</span>
              <input type="number" value={targetPct} onChange={(e) => setTargetPct(Number(e.target.value))} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2 num" />
            </label>
          </div>
          {calcResult && (
            <div className="p-4 rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-strong)] flex items-center justify-between">
              <div>
                <div className="text-[12px] text-[var(--ink-muted)]">Score needed on final</div>
                <div className="text-[24px] font-bold num">{calcResult.needed}%</div>
              </div>
              <span className={`px-2.5 py-1 rounded-md text-[12px] font-semibold ${calcResult.achievable ? 'bg-[var(--tone-win-soft)] text-[var(--tone-win)]' : 'bg-[var(--tone-risk-soft)] text-[var(--tone-risk)]'}`}>
                {calcResult.achievable ? 'Reachable' : 'Needs extra credit'}
              </span>
            </div>
          )}
        </section>

        <section className="craft-panel p-5 space-y-3">
          <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">All Deadlines &amp; Weighting</h2>
          <div className="divide-y divide-[var(--border-hairline)]">
            {tasks.map((t) => {
              const done = t.status === 'done';
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/classes/tasks/${t.id}`, {
                      method: 'PATCH',
                      body: JSON.stringify({ status: done ? 'todo' : 'done' }),
                    });
                    onNotify(done ? 'Task reopened' : 'Task done (+25 XP)');
                    load();
                  }}
                  className="card-btn w-full py-2.5 flex items-center justify-between text-left gap-3 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {done ? <CheckCircle2 className="w-4 h-4 text-[var(--tone-win)]" /> : <Circle className="w-4 h-4 text-[var(--ink-muted)]" />}
                    <div className="min-w-0">
                      <div className={`text-[13px] font-medium truncate ${done ? 'line-through text-[var(--ink-muted)]' : ''}`}>{t.title}</div>
                      <div className="text-[11px] text-[var(--ink-muted)]">{t.course_id ? t.course_id.toUpperCase() : 'Career'} · Due {t.due_date}</div>
                    </div>
                  </div>
                  <span className="num text-[12px] text-[var(--ink-secondary)] shrink-0">{t.weight_pct}% grade</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      <PlanesModal open={showAddCourse} title="Add a New Class" onClose={() => setShowAddCourse(false)}>
        <form onSubmit={handleCreateCourse} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-[12px]">
              <span>Course code</span>
              <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="BIO 110" className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
            </label>
            <label className="space-y-1 text-[12px]">
              <span>Instructor</span>
              <input value={instructor} onChange={(e) => setInstructor(e.target.value)} placeholder="Prof. Rivera" className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
            </label>
          </div>
          <label className="block space-y-1 text-[12px]">
            <span>Class name</span>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Human Physiology" className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-[12px]">
              <span>Days</span>
              <input value={days} onChange={(e) => setDays(e.target.value)} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
            </label>
            <label className="space-y-1 text-[12px]">
              <span>Time (e.g. 11:00 AM)</span>
              <input value={time} onChange={(e) => setTime(e.target.value)} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
            </label>
          </div>
          <div className="flex justify-end">
            <button type="submit" className="px-4 py-2 rounded-lg text-[13px] font-semibold bg-[var(--accent-action)] text-white cursor-pointer">Save Class</button>
          </div>
        </form>
      </PlanesModal>
    </SmoothPanel>
  );
}
