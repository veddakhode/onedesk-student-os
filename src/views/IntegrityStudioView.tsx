import React from 'react';
import { FileEdit, GraduationCap, Mic } from 'lucide-react';
import { ParkSegmented } from '../components/ui/MotionPrimitives';
import { ExamCoachView } from './ExamCoachView';
import { OralCheckView } from './OralCheckView';
import { WritingDeskView } from './WritingDeskView';
import type { ViewId } from '../types';

export function IntegrityStudioView({
  subView,
  onSelectSubView,
  onNotify,
}: {
  subView: 'exams' | 'oral' | 'writing';
  onSelectSubView: (next: ViewId) => void;
  onNotify: (msg: string) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="craft-panel px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="text-[12.5px] font-medium text-[var(--ink-secondary)]">
          Honest Prep &amp; Defense Studio — every drill, spoken answer, and edit log counts toward Career Proof.
        </div>
        <div className="flex items-center gap-2">
          <ParkSegmented
            label="Prep & defense tool"
            value={subView}
            onChange={(val) => onSelectSubView(val as ViewId)}
            options={[
              { value: 'exams', label: 'Exam Coach' },
              { value: 'oral', label: 'Oral Check' },
              { value: 'writing', label: 'Writing Desk' },
            ]}
          />
          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)] pl-1">
            {subView === 'exams' && <GraduationCap className="w-3.5 h-3.5" />}
            {subView === 'oral' && <Mic className="w-3.5 h-3.5" />}
            {subView === 'writing' && <FileEdit className="w-3.5 h-3.5" />}
          </span>
        </div>
      </div>

      {subView === 'exams' && <ExamCoachView onNotify={onNotify} />}
      {subView === 'oral' && <OralCheckView onNotify={onNotify} />}
      {subView === 'writing' && <WritingDeskView onNotify={onNotify} />}
    </div>
  );
}
