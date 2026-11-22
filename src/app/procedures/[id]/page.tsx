import { prisma } from '@/lib/prisma'; import Link from 'next/link'; import { notFound } from 'next/navigation';
import { splitLines, splitSteps, dedupeIds } from '@/lib/links';

// Phase 1B — procedure page: numbered workflow steps, a documents
// checklist, last-checked date, and supporting judgments (linked records
// plus any free-text supporting-judgment note).
export default async function ProcedurePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await prisma.procedure.findUnique({ where: { id }, include: { judgments: { include: { judgment: true } } } });
  if (!p || p.status !== 'PUBLISHED' || p.deletedAt) return notFound();
  const steps = Array.isArray(p.steps) ? (p.steps as unknown[]).map((s) => (typeof s === 'string' ? s : (s as { text?: string })?.text ?? '')).filter(Boolean) : splitSteps(String(p.steps ?? ''));
  const docs = splitLines(p.requiredDocuments);
  const linked = p.judgments.filter((x) => x.judgment.status === 'PUBLISHED');
  const textFields: [string, string][] = [
    ['Relevant statutory rules', p.statutoryRules], ['Local court rules', p.localCourtRules], ['Responsible branch', p.responsibleBranch ?? ''],
    ['Prerequisites', p.prerequisites], ['Common filing objections', p.commonObjections], ['Fees and forms', p.feeFormRefs],
    ['Deadlines (where verified)', p.deadlines ?? ''], ['Practical notes', p.practicalNotes], ['Official references', p.officialRefs],
  ];
  return (
    <article>
      <p className="text-xs"><Link href="/procedures" className="underline">Court Procedures</Link> / {p.title}</p>
      <h1 className="text-3xl font-bold mt-4">{p.title}</h1>
      <p className="text-sm">{[p.category, p.court, p.jurisdiction].filter(Boolean).join(' · ')}</p>
      <p className="mt-3 text-sm"><strong>Last checked:</strong> {p.lastCheckedAt ? p.lastCheckedAt.toISOString().slice(0, 10) : 'not recorded'}</p>
      {steps.length > 0 && (
        <section className="mt-5"><h3 className="text-xl font-semibold border-b pb-1 mb-2">Step-by-step workflow</h3>
          <ol className="space-y-2">{steps.map((s, i) => <li key={i} className="flex gap-3"><span className="font-bold shrink-0 w-7 h-7 rounded-full border flex items-center justify-center text-sm">{i + 1}</span><span className="pt-0.5">{s}</span></li>)}</ol>
        </section>
      )}
      {docs.length > 0 && (
        <section className="mt-5"><h3 className="text-xl font-semibold border-b pb-1 mb-2">Required documents</h3>
          <ul className="list-disc pl-6 space-y-1">{docs.map((d, i) => <li key={i}>{d}</li>)}</ul>
        </section>
      )}
      {textFields.filter(([, v]) => v.trim()).map(([t, v]) => (
        <section key={t} className="mt-5"><h3 className="text-xl font-semibold border-b pb-1 mb-2">{t}</h3><p className="whitespace-pre-wrap">{v}</p></section>
      ))}
      <section className="mt-5">
        <h3 className="text-xl font-semibold border-b pb-1 mb-2">Supporting judgments</h3>
        {linked.length === 0 && <p className="text-sm">No supporting judgments linked yet.</p>}
        {dedupeIds(linked.map((x) => x.judgmentId)).map((jid) => { const j = linked.find((x) => x.judgmentId === jid)?.judgment; return j ? <Link key={String(jid)} href={`/case-law/${j.id}`} className="card mt-2 block"><span className="font-medium">{j.caseTitle}</span><span className="block text-xs">{[j.court, j.neutralCitation].filter(Boolean).join(' · ')}</span></Link> : null; })}
      </section>
    </article>
  );
}
