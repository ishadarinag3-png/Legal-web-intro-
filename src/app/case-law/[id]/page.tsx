import { prisma } from '@/lib/prisma'; import Link from 'next/link'; import { notFound } from 'next/navigation';
import { dedupeIds } from '@/lib/links';

// Phase 1B — judgment page: the full case record (all 23 fields) with a
// clear unreviewed-material warning unless VERIFIED, and the judgment's
// links in both directions: lessons it is used in, procedures it supports,
// and drafting templates that reference it.
export default async function JudgmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const j = await prisma.judgment.findUnique({ where: { id }, include: { lessons: { include: { lesson: true } }, procedures: { include: { procedure: true } }, templates: { include: { template: true } } } });
  if (!j || j.status !== 'PUBLISHED' || j.deletedAt) return notFound();
  const lessons = j.lessons.filter((x) => x.lesson.status === 'PUBLISHED');
  const procedures = j.procedures.filter((x) => x.procedure.status === 'PUBLISHED');
  const templates = j.templates.filter((x) => x.template.status === 'PUBLISHED');
  const fields: [string, string][] = [
    ['Case title', j.caseTitle], ['Case number', j.caseNumber ?? ''], ['Court', j.court ?? ''], ['Bench', j.bench ?? ''],
    ['Judgment date', j.judgmentDate ? j.judgmentDate.toISOString().slice(0, 10) : ''], ['Neutral citation', j.neutralCitation ?? ''],
    ['Reported citations', (j.reportedCitations ?? []).join('; ')], ['Jurisdiction', j.jurisdiction ?? ''], ['Subject', j.subject ?? ''],
    ['Applicable statutes', (j.applicableStatutes ?? []).join('; ')], ['Verification status', j.verification],
    ['Last verified', j.lastVerificationDate ? j.lastVerificationDate.toISOString().slice(0, 10) : ''], ['Publication status', j.status],
    ['Source URL', j.sourceUrl ?? ''], ['Uploaded file', j.fileId ? `File ${j.fileId} (see Files / the document library)` : ''],
  ];
  const longFields: [string, string][] = [
    ['Legal issues', j.legalIssues], ['Material facts', j.materialFacts], ['Arguments', j.arguments], ['Holding', j.holding],
    ['Ratio decidendi', j.ratioDecidendi], ['Relevant paragraphs', j.relevantParagraphs],
    ['Practical application', j.practicalApplication], ['Subsequent treatment', j.subsequentTreatment],
  ];
  return (
    <article>
      <p className="text-xs"><Link href="/case-law" className="underline">Case Law</Link> / {j.caseTitle}</p>
      <h1 className="text-3xl font-bold mt-4">{j.caseTitle}</h1>
      <p className="italic mt-1">{[j.court, j.judgmentDate?.toISOString().slice(0, 10), j.neutralCitation].filter(Boolean).join(' · ')}</p>
      {j.verification !== 'VERIFIED' && (
        <div className="mt-3 rounded-md bg-amber-100 p-3 text-sm text-amber-900">
          ⚠ <strong>Unreviewed material.</strong> This judgment record has not been verified against the primary source yet (status: {j.verification}). Do not rely on any citation, holding or ratio below until it is marked verified.
        </div>
      )}
      <section className="mt-5">
        <h3 className="text-xl font-semibold border-b pb-1 mb-2">Case record — all fields</h3>
        <dl className="grid gap-2 sm:grid-cols-2 text-sm">
          {fields.map(([t, v]) => <div key={t} className="flex gap-2"><dt className="font-semibold shrink-0">{t}:</dt><dd>{v || 'Not recorded'}</dd></div>)}
        </dl>
      </section>
      {longFields.filter(([, v]) => v.trim()).map(([t, v]) => (
        <section key={t} className="mt-5"><h3 className="text-xl font-semibold border-b pb-1 mb-2">{t}</h3><p className="whitespace-pre-wrap">{v}</p></section>
      ))}
      <section className="mt-6">
        <h3 className="text-xl font-semibold mb-2">Used in lessons</h3>
        {lessons.length === 0 ? <p className="text-sm">This judgment is not linked to any published lesson yet.</p> : dedupeIds(lessons.map((x) => x.lessonId)).map((lessonId) => { const l = lessons.find((x) => x.lessonId === lessonId)?.lesson; return l ? <Link key={String(lessonId)} href={`/lessons/${l.slug}`} className="card mt-2 block">{l.title}</Link> : null; })}
      </section>
      <section className="mt-6">
        <h3 className="text-xl font-semibold mb-2">Supporting these procedures</h3>
        {procedures.length === 0 ? <p className="text-sm">No published procedure lists this judgment as support yet.</p> : procedures.map((x) => <Link key={x.procedureId} href={`/procedures/${x.procedureId}`} className="block underline py-1">{x.procedure.title}</Link>)}
      </section>
      <section className="mt-6">
        <h3 className="text-xl font-semibold mb-2">Referenced by drafting templates</h3>
        {templates.length === 0 ? <p className="text-sm">No published drafting template references this judgment yet.</p> : templates.map((x) => <Link key={x.draftId} href={`/drafting/${x.draftId}`} className="block underline py-1">{x.template.title}</Link>)}
      </section>
    </article>
  );
}
