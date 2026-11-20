import { prisma } from '@/lib/prisma';
export default async function Drafting(){const t=await prisma.draftingTemplate.findMany({where:{status:'PUBLISHED'}});return <div><h1 className="text-2xl font-bold">Drafting Library</h1>{t.length===0&&<p>No published templates yet.</p>}{t.map(x=><div key={x.id} className="card mt-2"><h2>{x.title}</h2><p>{x.category} · v{x.version}</p></div>)}</div>;}
