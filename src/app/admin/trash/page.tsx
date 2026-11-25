import { prisma } from '@/lib/prisma';
import { RestoreTrashButton } from '@/components/AdminActions';
// Trash — soft-deleted pages and judgments. Restoring is a destructive
// reversal, so each Restore button asks in an in-page confirmation dialog
// (Phase 1D: no window.confirm anywhere in this codebase).
export default async function Trash(){const [pages,judgments]=await Promise.all([prisma.page.findMany({where:{deletedAt:{not:null}}}),prisma.judgment.findMany({where:{deletedAt:{not:null}}})]);return <div><h1 className="text-2xl font-bold">Trash</h1>{pages.length===0 && judgments.length===0 && <p className="text-sm mt-2">Trash is empty.</p>}{pages.map(p=><p key={p.id}>Page: {p.title} <RestoreTrashButton entity="page" id={p.id} label="Restore" /></p>)}{judgments.map(p=><p key={p.id}>Judgment: {p.caseTitle} <RestoreTrashButton entity="judgment" id={p.id} label="Restore" /></p>)}<p className="text-sm mt-4">Restoring brings an item back with its original ID and content. Courses, lessons, procedures and templates are restored the same way via POST /api/trash/restore with entity + id.</p></div>;}
