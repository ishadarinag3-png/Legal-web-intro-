import { prisma } from '@/lib/prisma'; import Link from 'next/link'; import { notFound } from 'next/navigation';
import { splitLines, dedupeIds } from '@/lib/links';

// Phase 1B — template page: placeholders, references and version history
// (editing a template snapshots the previous version, so v2 shows v1 in
// its history), plus the case-law references linked from one record.
export default async function DraftingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await prisma.draftingTemplate.findUnique({ where: { id }, include: { judgments: { include: { judgment: true } }, revisions: { orderBy: { createdAt: 'desc' } } } });
  if (!t || t.status !== 'PUBLISHED' || t.deletedAt) return notFound();
  const content = (t.content ?? {}) as Record<string, unknown>;
  const textOf = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : JSON.stringify(v));
  const placeholders = textOf(content.placeholders);
  const annotations = textOf(content.annotations);
  const refs = [textOf(content.statutoryRefs), textOf(content.caselawRefs)].filter((s) => s.trim());
  const body = textOf(content.text ?? content.body);
  const history = t.revisions.map((r) => ({ version: (r.snapshot as { version?: number })?.version ?? 0, note: r.note ?? '', createdAt: r.createdAt.toISOString() })).filter((h) => h.version > 0);
  const linked = t.judgments.filter((x) => x.judgment.status === 'PUBLISHED');
  return (
    <article>
      <p className="text-xs"><Link href="/drafting" className="underline">Drafting Library</Link> / {t.title}</p>
      <h1 className="text-3xl font-bold mt-4">{t.title}</h1>
      <p className="text-sm">{t.category} · Version {t.version}</p>
      {body && <pre className="whitespace-pre-wrap rounded-md border p-4 text-sm leading-7 mt-4">{body}</pre>}
      {placeholders && <section className="mt-4"><h3 className="text-lg font-semibold">Placeholders to replace</h3><ul className="list-disc pl-6 space-y-1">{splitLines(placeholders).map((l, i) => <li key={i}>{l}</li>)}</ul></section>}
      {annotations && <section className="mt-4"><h3 className="text-lg font-semibold">Annotations</h3><p className="whitespace-pre-wrap text-sm">{annotations}</p></section>}
      {refs.length > 0 && <section className="mt-4"><h3 className="text-lg font-semibold">References</h3>{refs.map((r, i) => <p key={i} className="whitespace-pre-wrap text-sm">{r}</p>)}</section>}
      <section className="mt-4">
        <h3 className="text-lg font-semibold">Case-law references</h3>
        {linked.length === 0 ? <p className="text-sm">No case law linked to this template yet.</p> : dedupeIds(linked.map((x) => x.judgmentId)).map((jid) => { const j = linked.find((x) => x.judgmentId === jid)?.judgment; return j ? <Link key={String(jid)} href={`/case-law/${j.id}`} className="card mt-2 block"><span className="font-medium">{j.caseTitle}</span><span className="block text-xs">{[j.court, j.neutralCitation].filter(Boolean).join(' · ')}</span></Link> : null; })}
      </section>
      <section className="mt-4">
        <h3 className="text-lg font-semibold">Version history</h3>
        <p className="text-sm">Current version: <strong>v{t.version}</strong> · Last updated {t.updatedAt.toISOString().slice(0, 10)}</p>
        {history.length > 0 && <ul className="mt-1 space-y-1 text-sm">{history.map((h, i) => <li key={i}>v{h.version} — saved {h.createdAt.slice(0, 10)} ({h.note || 'snapshot before edit'})</li>)}</ul>}
      </section>
    </article>
  );
}
