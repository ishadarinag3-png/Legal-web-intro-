import { prisma } from '@/lib/prisma';
export default async function Modules(){const m=await prisma.featureModule.findMany({orderBy:{sortOrder:'asc'}});return <div><h1 className="text-2xl font-bold">Feature Modules</h1>{m.map(x=><div key={x.id} className="card mt-2">{x.displayName} — {x.enabled?'enabled':'disabled'} · {x.visible?'visible':'hidden'}</div>)}</div>;}
