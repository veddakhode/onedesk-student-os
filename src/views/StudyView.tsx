import React, { useEffect, useState } from 'react';
import { Plus, Save } from 'lucide-react';
import { apiFetch } from '../api';
import { FlipCard3D, ParkSegmented, PlanesModal, SmoothPanel } from '../components/ui/MotionPrimitives';
import type { Flashcard, StudyNote } from '../types';

export function StudyView({ onNotify }: { onNotify: (msg: string) => void }) {
  const [tab, setTab] = useState<'notes' | 'cards'>('notes');
  const [courses, setCourses] = useState<{ id: string; code: string; title: string }[]>([]);
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState<string>('');
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const [newNoteOpen, setNewNoteOpen] = useState(false);
  const [newCardOpen, setNewCardOpen] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteCourse, setNoteCourse] = useState('cs301');
  const [noteBody, setNoteBody] = useState('');
  const [cardFront, setCardFront] = useState('');
  const [cardBack, setCardBack] = useState('');

  async function load() {
    const res = await apiFetch<{ courses: any[]; notes: StudyNote[]; flashcards: Flashcard[] }>('/api/study');
    setCourses(res.courses);
    setNotes(res.notes);
    setCards(res.flashcards);
    if (!selectedNoteId && res.notes[0]) {
      setSelectedNoteId(res.notes[0].id);
      setEditTitle(res.notes[0].title);
      setEditBody(res.notes[0].body);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function selectNote(n: StudyNote) {
    setSelectedNoteId(n.id);
    setEditTitle(n.title);
    setEditBody(n.body);
  }

  async function saveNote() {
    if (!selectedNoteId) return;
    await apiFetch(`/api/study/notes/${selectedNoteId}`, {
      method: 'PUT',
      body: JSON.stringify({ title: editTitle, body: editBody, tags: '' }),
    });
    onNotify('Note saved');
    load();
  }

  async function createNote(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiFetch<{ id: string }>('/api/study/notes', {
      method: 'POST',
      body: JSON.stringify({ course_id: noteCourse, title: noteTitle, body: noteBody }),
    });
    setNewNoteOpen(false);
    setNoteTitle('');
    setNoteBody('');
    setSelectedNoteId(res.id);
    setEditTitle(noteTitle);
    setEditBody(noteBody);
    onNotify('New study note added');
    load();
  }

  async function createCard(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch('/api/study/flashcards', {
      method: 'POST',
      body: JSON.stringify({ course_id: noteCourse, front: cardFront, back: cardBack }),
    });
    setNewCardOpen(false);
    setCardFront('');
    setCardBack('');
    onNotify('Flashcard added');
    load();
  }

  async function rateCard(rating: 'hard' | 'good' | 'easy') {
    const activeCard = cards[cardIndex];
    if (!activeCard) return;
    await apiFetch(`/api/study/flashcards/${activeCard.id}/review`, {
      method: 'POST',
      body: JSON.stringify({ rating }),
    });
    setFlipped(false);
    setCardIndex((i) => (cards.length ? (i + 1) % cards.length : 0));
    onNotify(`Scheduled next review (${rating === 'easy' ? '7 days' : rating === 'good' ? '3 days' : '1 day'})`);
    load();
  }

  const activeCard = cards[cardIndex % Math.max(1, cards.length)];

  return (
    <SmoothPanel className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
        <div>
          <h1 className="text-[22px] font-bold text-[var(--ink-primary)]">Notes &amp; Active Flashcards</h1>
          <p className="text-[14px] text-[var(--ink-secondary)]">
            Keep class notes clean and review tricky ideas right before you forget them.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ParkSegmented
            label="Study mode"
            value={tab}
            onChange={setTab}
            options={[
              { value: 'notes', label: `Class Notes (${notes.length})` },
              { value: 'cards', label: `3D Flashcards (${cards.length})` },
            ]}
          />
          <button
            type="button"
            onClick={() => (tab === 'notes' ? setNewNoteOpen(true) : setNewCardOpen(true))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[13px] font-semibold bg-[var(--accent-action)] text-white cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{tab === 'notes' ? 'New Note' : 'New Card'}</span>
          </button>
        </div>
      </div>

      {tab === 'notes' ? (
        <div className="grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] gap-5 items-start">
          <div className="craft-panel p-3 space-y-2 max-h-[520px] overflow-y-auto scroll-region">
            {notes.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => selectNote(n)}
                className={`card-btn w-full text-left p-3 rounded-xl transition-colors cursor-pointer ${
                  n.id === selectedNoteId
                    ? 'bg-[var(--accent-soft)] border border-[var(--accent-action)]'
                    : 'bg-[var(--bg-sunken)] hover:bg-[var(--accent-soft)]/50'
                }`}
              >
                <div className="text-[11px] font-semibold text-[var(--accent-action)]">{n.course_id.toUpperCase()}</div>
                <div className="text-[13px] font-semibold text-[var(--ink-primary)] mt-0.5">{n.title}</div>
                <div className="text-[12px] text-[var(--ink-muted)] truncate mt-1">{n.body}</div>
              </button>
            ))}
          </div>

          <div className="craft-panel p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="flex-1 text-[18px] font-bold bg-transparent border-b border-[var(--border-hairline)] pb-2 focus:border-[var(--accent-action)] focus:outline-none"
                placeholder="Note title"
              />
              <button
                type="button"
                onClick={saveNote}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[13px] font-semibold bg-[var(--accent-action)] text-white cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Save Note</span>
              </button>
            </div>
            <textarea
              value={editBody}
              onChange={(e) => setEditBody(e.target.value)}
              rows={11}
              className="w-full rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-hairline)] p-4 text-[14px] leading-relaxed"
              placeholder="Write clear explanations in your own words..."
            />
          </div>
        </div>
      ) : (
        <div className="max-w-2xl mx-auto space-y-5">
          {activeCard ? (
            <>
              <div className="flex items-center justify-between text-[13px] text-[var(--ink-secondary)]">
                <span>
                  Card {(cardIndex % cards.length) + 1} of {cards.length} · Class {activeCard.course_id.toUpperCase()}
                </span>
                <span>Next due: {activeCard.next_due_at}</span>
              </div>

              <FlipCard3D
                front={activeCard.front}
                back={activeCard.back}
                flipped={flipped}
                onToggle={() => setFlipped((f) => !f)}
              />

              <div className="grid grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => rateCard('hard')}
                  className="card-btn craft-panel p-3 text-center hover:border-[var(--tone-risk)] cursor-pointer"
                >
                  <div className="text-[13px] font-semibold text-[var(--tone-risk)]">Hard</div>
                  <div className="text-[11px] text-[var(--ink-muted)]">Show tomorrow (1d)</div>
                </button>
                <button
                  type="button"
                  onClick={() => rateCard('good')}
                  className="card-btn craft-panel p-3 text-center hover:border-[var(--accent-action)] cursor-pointer"
                >
                  <div className="text-[13px] font-semibold text-[var(--accent-action)]">Good</div>
                  <div className="text-[11px] text-[var(--ink-muted)]">In 3 days</div>
                </button>
                <button
                  type="button"
                  onClick={() => rateCard('easy')}
                  className="card-btn craft-panel p-3 text-center hover:border-[var(--tone-win)] cursor-pointer"
                >
                  <div className="text-[13px] font-semibold text-[var(--tone-win)]">Easy</div>
                  <div className="text-[11px] text-[var(--ink-muted)]">In 7 days</div>
                </button>
              </div>
            </>
          ) : (
            <div className="craft-panel p-6 text-center text-[13px] text-[var(--ink-muted)]">
              No flashcards yet. Add your first card above.
            </div>
          )}
        </div>
      )}

      <PlanesModal open={newNoteOpen} title="Add Study Note" onClose={() => setNewNoteOpen(false)}>
        <form onSubmit={createNote} className="space-y-3">
          <label className="block space-y-1 text-[12px]">
            <span>Class</span>
            <select value={noteCourse} onChange={(e) => setNoteCourse(e.target.value)} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2">
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.code} · {c.title}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1 text-[12px]">
            <span>Title</span>
            <input required value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} placeholder="Quick summary of today's lecture" className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
          </label>
          <label className="block space-y-1 text-[12px]">
            <span>Notes</span>
            <textarea required rows={5} value={noteBody} onChange={(e) => setNoteBody(e.target.value)} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] p-3" />
          </label>
          <div className="flex justify-end">
            <button type="submit" className="px-4 py-2 rounded-lg text-[13px] font-semibold bg-[var(--accent-action)] text-white cursor-pointer">Save Note</button>
          </div>
        </form>
      </PlanesModal>

      <PlanesModal open={newCardOpen} title="Add Flashcard" onClose={() => setNewCardOpen(false)}>
        <form onSubmit={createCard} className="space-y-3">
          <label className="block space-y-1 text-[12px]">
            <span>Question (Front)</span>
            <input required value={cardFront} onChange={(e) => setCardFront(e.target.value)} placeholder="What problem does a database index solve?" className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
          </label>
          <label className="block space-y-1 text-[12px]">
            <span>Answer (Back)</span>
            <textarea required rows={4} value={cardBack} onChange={(e) => setCardBack(e.target.value)} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] p-3" />
          </label>
          <div className="flex justify-end">
            <button type="submit" className="px-4 py-2 rounded-lg text-[13px] font-semibold bg-[var(--accent-action)] text-white cursor-pointer">Save Card</button>
          </div>
        </form>
      </PlanesModal>
    </SmoothPanel>
  );
}
