'use client';
// Page builder: HTML5 drag-and-drop reorder, with ↑/↓ buttons as fallback
// (touch / keyboard). Blocks are structured JSON, saved via /api/pages/[id].
// Phase 1C: Save draft edits the DRAFT only (the live page is untouched);
// Publish promotes the draft to the live snapshot. Blocks can be duplicated.
// Phase 1D: no window.alert / window.confirm anywhere — deleting a block
// asks in an in-page confirmation dialog (ConfirmButton), and save results
// are reported in an inline status region (role="status").
import { useState } from 'react';
import { ConfirmButton } from './ConfirmDialog';
export function PageBuilder({ pageId, initial }: { pageId: string; initial: { type: string; content: any }[] }) {
  const [blocks, setBlocks] = useState(initial);
  const [status, setStatus] = useState('');
  const move = (i: number, d: number) => { const b = [...blocks]; const j = i + d; if (j < 0 || j >= b.length) return; [b[i], b[j]] = [b[j], b[i]]; setBlocks(b); };
  const duplicate = (i: number) => { const b = [...blocks]; b.splice(i + 1, 0, JSON.parse(JSON.stringify(blocks[i]))); setBlocks(b); };
  const remove = (i: number) => { setBlocks(blocks.filter((_, j) => j !== i)); setStatus('Block deleted from the draft. Save draft to keep the change.'); };
  const save = async (publish = false) => { setStatus(publish ? 'Publishing…' : 'Saving…'); const r = await fetch(`/api/pages/${pageId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ blocks, publish }) }); setStatus(r.ok ? (publish ? 'Published — live page updated.' : 'Saved as draft revision (live page unchanged).') : 'Save failed — please try again.'); };
  return <div>
    {blocks.map((b, i) => <div key={i} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', String(i))} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { const from = Number(e.dataTransfer.getData('text/plain')); const nb = [...blocks]; const [x] = nb.splice(from, 1); nb.splice(i, 0, x); setBlocks(nb); }} className="card mb-2 flex justify-between"><span>{b.type}: {b.content?.text || b.content?.title || ''}</span><span><button type="button" aria-label={`Move block ${i + 1} up`} onClick={() => move(i, -1)}>↑</button> <button type="button" aria-label={`Move block ${i + 1} down`} onClick={() => move(i, 1)}>↓</button> <button type="button" aria-label={`Duplicate block ${i + 1}`} onClick={() => duplicate(i)}>Duplicate</button> <ConfirmButton label="Delete" title="Delete this block?" message="The block is removed from the draft. Nothing is published until you save or publish." confirmLabel="Delete block" onConfirm={() => remove(i)} /></span></div>)}
    <button type="button" onClick={() => save(false)}>Save draft</button> <button type="button" onClick={() => save(true)}>Publish</button>
    {status && <p role="status" aria-live="polite" className="mt-2 text-sm">{status}</p>}
  </div>;
}
