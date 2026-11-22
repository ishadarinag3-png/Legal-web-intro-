'use client';
// Page builder: HTML5 drag-and-drop reorder, with ↑/↓ buttons as fallback
// (touch / keyboard). Blocks are structured JSON, saved via /api/pages/[id].
// Phase 1C: Save draft edits the DRAFT only (the live page is untouched);
// Publish promotes the draft to the live snapshot. Blocks can be duplicated.
import { useState } from 'react';
export function PageBuilder({ pageId, initial }: { pageId: string; initial: { type: string; content: any }[] }) {
  const [blocks, setBlocks] = useState(initial);
  const move = (i: number, d: number) => { const b = [...blocks]; const j = i + d; if (j < 0 || j >= b.length) return; [b[i], b[j]] = [b[j], b[i]]; setBlocks(b); };
  const duplicate = (i: number) => { const b = [...blocks]; b.splice(i + 1, 0, JSON.parse(JSON.stringify(blocks[i]))); setBlocks(b); };
  const save = async (publish = false) => { const r = await fetch(`/api/pages/${pageId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ blocks, publish }) }); alert(r.ok ? (publish ? 'Published — live page updated' : 'Saved as draft revision (live page unchanged)') : 'Save failed'); };
  return <div>
    {blocks.map((b, i) => <div key={i} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', String(i))} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { const from = Number(e.dataTransfer.getData('text/plain')); const nb = [...blocks]; const [x] = nb.splice(from, 1); nb.splice(i, 0, x); setBlocks(nb); }} className="card mb-2 flex justify-between"><span>{b.type}: {b.content?.text || b.content?.title || ''}</span><span><button type="button" onClick={() => move(i, -1)}>↑</button> <button type="button" onClick={() => move(i, 1)}>↓</button> <button type="button" onClick={() => duplicate(i)}>Duplicate</button></span></div>)}
    <button type="button" onClick={() => save(false)}>Save draft</button> <button type="button" onClick={() => save(true)}>Publish</button>
  </div>;
}
