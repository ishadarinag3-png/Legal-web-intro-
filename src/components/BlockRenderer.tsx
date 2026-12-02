// Renders validated structured blocks — never raw HTML from the DB.
import { safeUrl } from '@/lib/urls';
export function BlockRenderer({ blocks }: { blocks: { type: string; content: any }[] }) {
  return <div className="space-y-4">{blocks.map((b, i) => {
    switch (b.type) {
      case 'HEADING': return <h2 key={i} className="text-2xl font-bold">{b.content?.text}</h2>;
      case 'CITATION': return <blockquote key={i} className="border-l-4 pl-4 italic">{b.content?.text}<footer>{b.content?.cite}</footer></blockquote>;
      case 'FAQ': return <details key={i} className="card"><summary>{b.content?.q}</summary><p>{b.content?.a}</p></details>;
      case 'CARD': return <div key={i} className="card"><h3>{b.content?.title}</h3><p>{b.content?.text}</p></div>;
      case 'PDF': { const url = safeUrl(b.content?.url); return url ? <p key={i}><a href={url}>Download PDF</a></p> : null; }
      case 'IMAGE': { const url = safeUrl(b.content?.url); return url ? <img key={i} src={url} alt={b.content?.alt || ''} className="max-w-full" /> : null; }
      case 'BUTTON': { const url = safeUrl(b.content?.href); return url ? <a key={i} href={url} className="inline-block px-4 py-2 bg-accent text-white rounded">{b.content?.label}</a> : null; }
      case 'TABLE': return <table key={i} className="border"><tbody>{(b.content?.rows || []).map((r: string[], j: number) => <tr key={j}>{r.map((c, k) => <td key={k} className="border px-2">{c}</td>)}</tr>)}</tbody></table>;
      case 'VIDEO': { const url = safeUrl(b.content?.url); return url ? <p key={i}><a href={url}>Watch video</a></p> : null; }
      case 'LINK': { const url = safeUrl(b.content?.href); return url ? <p key={i}><a href={url}>{b.content?.label}</a></p> : null; }
      case 'COLLAPSIBLE': return <details key={i} className="card"><summary>{b.content?.title}</summary><p>{b.content?.text}</p></details>;
      default: return <p key={i}>{b.content?.text}</p>;
    }})}</div>;
}
