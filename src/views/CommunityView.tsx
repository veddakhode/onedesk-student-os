import React, { useEffect, useState } from 'react';
import { MessageSquare, Plus, ShieldCheck, ThumbsUp } from 'lucide-react';
import { apiFetch, formatTime } from '../api';
import { AuroraText, BlurReveal, CraftSkeleton, FlowButton, ParkSegmented, PlanesModal, SmoothPanel } from '../components/ui/MotionPrimitives';

export function CommunityView({ onNotify }: { onNotify: (msg: string) => void }) {
  const [posts, setPosts] = useState<any[]>([]);
  const [folders, setFolders] = useState<string[]>([]);
  const [folder, setFolder] = useState('all');
  const [loading, setLoading] = useState(true);
  const [newOpen, setNewOpen] = useState(false);

  const [pFolder, setPFolder] = useState('Hostel Truth');
  const [pTitle, setPTitle] = useState('');
  const [pBody, setPBody] = useState('');
  const [pPrice, setPPrice] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  async function load() {
    setLoading(true);
    try {
      const res = await apiFetch<any>(`/api/community/posts?folder=${encodeURIComponent(folder)}`);
      setPosts(res.items);
      setFolders(res.folders);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [folder]);

  async function createPost(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch('/api/community/posts', {
      method: 'POST',
      body: JSON.stringify({ folder: pFolder, title: pTitle, body: pBody, price_tag: pPrice }),
    });
    setNewOpen(false);
    setPTitle('');
    setPBody('');
    setPPrice('');
    onNotify('Posted anonymously with verified campus badge');
    load();
  }

  async function sendComment(postId: string, e: React.FormEvent) {
    e.preventDefault();
    const txt = (replyDrafts[postId] || '').trim();
    if (!txt) return;
    await apiFetch(`/api/community/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ body: txt }),
    });
    setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
    onNotify('Reply posted');
    load();
  }

  return (
    <SmoothPanel className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
        <div>
          <BlurReveal>
            <h1 className="text-[24px] font-extrabold"><AuroraText>Verified Campus Rooms</AuroraText> &amp; Buy/Sell</h1>
          </BlurReveal>
          <p className="text-[14px] text-[var(--ink-secondary)]">
            Ask anything anonymously—while everyone sees your verified college badge so trolls stay out.
          </p>
        </div>
        <FlowButton onClick={() => setNewOpen(true)}>
          <Plus className="w-4 h-4" />
          <span>New Post</span>
        </FlowButton>
      </div>

      <ParkSegmented
        label="Campus folders"
        value={folder}
        onChange={setFolder}
        options={folders.map((f) => ({ value: f, label: f === 'all' ? 'All Rooms' : f }))}
      />

      {loading ? (
        <CraftSkeleton rows={4} />
      ) : (
        <div className="space-y-4">
          {posts.map((p) => (
            <section key={p.id} className="craft-panel p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-action)] text-[11px] font-bold">
                    {p.folder}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--tone-win)]">
                    <ShieldCheck className="w-3.5 h-3.5" /> {p.author_badge}
                  </span>
                  {p.price_tag && (
                    <span className="px-2 py-0.5 rounded bg-[var(--tone-warn-soft)] text-[var(--tone-warn)] text-[11px] font-bold num">
                      {p.price_tag}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/community/posts/${p.id}/upvote`, { method: 'POST' });
                    load();
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] text-[12px] cursor-pointer"
                >
                  <ThumbsUp className="w-3.5 h-3.5 text-[var(--accent-action)]" />
                  <span className="num font-bold">{p.upvotes}</span>
                </button>
              </div>

              <h2 className="text-[16px] font-bold text-[var(--ink-primary)]">{p.title}</h2>
              <div className="pl-5">
                <blockquote className="hanging-quote text-[14px] text-[var(--ink-secondary)] leading-relaxed">
                  {p.body}
                </blockquote>
              </div>

              {/* Comments */}
              <div className="pt-2 border-t border-[var(--border-hairline)] space-y-2">
                {p.comments?.map((c: any) => (
                  <div key={c.id} className="p-2.5 rounded-xl bg-[var(--bg-sunken)] text-[12px] space-y-0.5">
                    <div className="flex justify-between">
                      <span className="font-semibold text-[var(--accent-cyan)]">{c.author_badge}</span>
                      <span className="num text-[11px] text-[var(--ink-muted)]">{formatTime(c.created_at)}</span>
                    </div>
                    <div className="text-[var(--ink-primary)]">{c.body}</div>
                  </div>
                ))}

                <form onSubmit={(e) => sendComment(p.id, e)} className="flex gap-2 pt-1">
                  <input
                    value={replyDrafts[p.id] || ''}
                    onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))}
                    placeholder="Write a helpful reply (posts with your verified badge)..."
                    className="min-w-0 flex-1 rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-1.5 text-[12px]"
                  />
                  <button type="submit" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--bg-sunken)] text-[12px] font-semibold cursor-pointer hover:bg-[var(--accent-soft)] transition-colors shrink-0">
                    <MessageSquare className="w-3.5 h-3.5" /> Reply
                  </button>
                </form>
              </div>
            </section>
          ))}
        </div>
      )}

      <PlanesModal open={newOpen} title="Post to Verified Campus Room" onClose={() => setNewOpen(false)}>
        <form onSubmit={createPost} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-[12px]">
              <span>Folder</span>
              <select value={pFolder} onChange={(e) => setPFolder(e.target.value)} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2">
                {folders.filter((f) => f !== 'all').map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-[12px]">
              <span>Price (optional for Buy &amp; Sell)</span>
              <input value={pPrice} onChange={(e) => setPPrice(e.target.value)} placeholder="Rs 500" className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
            </label>
          </div>
          <label className="block space-y-1 text-[12px]">
            <span>Title</span>
            <input required value={pTitle} onChange={(e) => setPTitle(e.target.value)} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] px-3 py-2" />
          </label>
          <label className="block space-y-1 text-[12px]">
            <span>Details</span>
            <textarea required rows={4} value={pBody} onChange={(e) => setPBody(e.target.value)} className="w-full rounded-lg bg-[var(--bg-sunken)] border border-[var(--border-hairline)] p-3" />
          </label>
          <div className="flex justify-end">
            <button type="submit" className="px-4 py-2 rounded-lg text-[13px] font-semibold bg-[var(--accent-action)] text-white cursor-pointer">
              Publish Anonymously
            </button>
          </div>
        </form>
      </PlanesModal>
    </SmoothPanel>
  );
}
