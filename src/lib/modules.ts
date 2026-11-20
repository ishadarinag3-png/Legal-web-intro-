// Module registry (11 modules, seeded in prisma/seed.ts). A toggle only
// controls visibility/enablement of a module that exists in code — it never
// invents new application functionality.
export const MODULE_KEYS = ['courses', 'case-law', 'court-procedure', 'drafting-library', 'quizzes', 'legal-research', 'student-accounts', 'document-downloads', 'blog', 'announcements', 'subscriptions'] as const;
export const TEMPLATES = ['standard', 'course-overview', 'lesson', 'case-law-analysis', 'court-procedure-guide', 'drafting-tutorial', 'document-library', 'landing'] as const;
export const BLOCK_TYPES = ['HEADING', 'PARAGRAPH', 'IMAGE', 'PDF', 'TABLE', 'VIDEO', 'LINK', 'BUTTON', 'COLLAPSIBLE', 'CARD', 'CITATION', 'FAQ'] as const;
// Lesson sections — all 16, optional per lesson.
export const LESSON_SECTIONS = ['objectives', 'prerequisites', 'introduction', 'statutoryFramework', 'explanation', 'practicalProcedure', 'steps', 'precedents', 'illustrations', 'draftingExamples', 'commonMistakes', 'practiceExercises', 'mcqs', 'references', 'summary', 'furtherReading'] as const;
