// Phase 1B — renders a lesson's 16 sections in teaching order.
// Empty sections are hidden. Step-by-step instructions render numbered;
// objectives and downloadable references render as lists. An unreviewed
// lesson carries a warning, as in the hosted app.
import { lessonSectionEntries, splitLines, splitSteps } from '@/lib/links';

export function LessonSections({ sections, verification }: { sections: Record<string, unknown>; verification?: string }) {
  const filled = lessonSectionEntries(sections);
  return (
    <div className="space-y-6">
      {verification && verification !== 'VERIFIED' && verification !== 'reviewed' && (
        <div className="rounded-md bg-amber-100 p-3 text-sm text-amber-900">
          ⚠ This lesson has not yet been editorially reviewed (status: {verification}). Verify propositions against primary sources.
        </div>
      )}
      {filled.length === 0 && <p className="text-sm">No lesson sections have been filled in yet.</p>}
      {filled.map((s) => (
        <section key={s.key}>
          <h3 className="text-xl font-semibold border-b pb-1 mb-2">{s.label}</h3>
          {s.steps ? (
            <ol className="space-y-2">
              {splitSteps(s.text).map((step, i) => (
                <li key={i} className="flex gap-3"><span className="font-bold shrink-0 w-7 h-7 rounded-full border flex items-center justify-center text-sm">{i + 1}</span><span className="pt-0.5">{step}</span></li>
              ))}
            </ol>
          ) : s.list ? (
            <ul className="list-disc pl-6 space-y-1">{splitLines(s.text).map((line, i) => <li key={i}>{line}</li>)}</ul>
          ) : (
            <p className="whitespace-pre-wrap">{s.text}</p>
          )}
        </section>
      ))}
    </div>
  );
}
