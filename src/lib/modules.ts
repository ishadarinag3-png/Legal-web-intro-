// Module registry (11 modules, seeded in prisma/seed.ts). A toggle only
// controls visibility/enablement of a module that exists in code — it never
// invents new application functionality.
export const MODULE_KEYS = ['courses', 'case-law', 'court-procedure', 'drafting-library', 'quizzes', 'legal-research', 'student-accounts', 'document-downloads', 'blog', 'announcements', 'subscriptions'] as const;
export const TEMPLATES = ['standard', 'course-overview', 'lesson', 'case-law-analysis', 'court-procedure-guide', 'drafting-tutorial', 'document-library', 'landing'] as const;
export const BLOCK_TYPES = ['HEADING', 'PARAGRAPH', 'IMAGE', 'PDF', 'TABLE', 'VIDEO', 'LINK', 'BUTTON', 'COLLAPSIBLE', 'CARD', 'CITATION', 'FAQ'] as const;
// Lesson sections — all 16, in teaching order, optional per lesson.
// Phase 1B: the three sections added in 1B are stepByStep (7),
// illustrations (9) and downloadableRefs (14). The keys match the hosted
// app exactly; the old Phase 1A placeholders 'practicalProcedure', 'steps'
// and 'references' are retired — use 'procedureSteps', 'stepByStep' and
// 'downloadableRefs' instead.
export const LESSON_SECTIONS = ['objectives', 'prerequisites', 'introduction', 'statutoryFramework', 'explanation', 'procedureSteps', 'stepByStep', 'precedents', 'illustrations', 'draftingExamples', 'commonMistakes', 'practiceExercises', 'mcqs', 'downloadableRefs', 'summary', 'furtherReading'] as const;
export type LessonSectionKey = (typeof LESSON_SECTIONS)[number];
export const LESSON_SECTION_LABELS: Record<LessonSectionKey, string> = {
  objectives: '1 · Learning objectives',
  prerequisites: '2 · Prerequisites',
  introduction: '3 · Introduction',
  statutoryFramework: '4 · Statutory framework',
  explanation: '5 · Explanation',
  procedureSteps: '6 · Practical court procedure',
  stepByStep: '7 · Step-by-step instructions',
  precedents: '8 · Judicial precedents',
  illustrations: '9 · Illustrations',
  draftingExamples: '10 · Drafting examples',
  commonMistakes: '11 · Common mistakes',
  practiceExercises: '12 · Practice exercises',
  mcqs: '13 · MCQs',
  downloadableRefs: '14 · Downloadable references',
  summary: '15 · Summary',
  furtherReading: '16 · Further reading',
};
