// Renders validated structured blocks — never raw HTML from the DB.
export function BlockRenderer({ blocks }: { blocks: { type: string; content: any }[] }) {
  return <div className="space-y-4">{blocks.map((b, i) => {
    switch (b.type) {
      case 'HEADING': return <h2 key={i} className="text-2xl font-bold">{b.content?.text}</h2>;
      case 'CITATION': return <blockquote key={i} className="border-l-4 pl-4 italic">{b.content?.text}<footer>{b.content?.cite}</footer></blockquote>;
      case 'FAQ': return <details key={i} className="card"><summary>{b.content?.q}</summary><p>{b.content?.a}</p></details>;
      case 'CARD': return <div key={i} className="card"><h3>{b.content?.title}</h3><p>{b.content?.text}</p></div>;
      case 'PDF': return <p key={i}><a href={b.content?.url}>Download PDF</a></p>;
      case 'IMAGE': return <img key={i} src={b.content?.url} alt={b.content?.alt || ''} className="max-w-full" />;
      case 'BUTTON': return <a key={i} href={b.content?.href} className="inline-block px-4 py-2 bg-accent text-white rounded">{b.content?.label}</a>;
      case 'TABLE': return <table key={i} className="border"><tbody>{(b.content?.rows || []).map((r: string[], j: number) => <tr key={j}>{r.map((c, k) => <td key={k} className="border px-2">{c}</td>)}</tr>)}</tbody></table>;
      case 'VIDEO': return <p key={i}><a href={b.content?.url}>Watch video</a></p>;
      case 'LINK': return <p key={i}><a href={b.content?.href}>{b.content?.label}</a></p>;
      case 'COLLAPSIBLE': return <details key={i} className="card"><summary>{b.content?.title}</summary><p>{b.content?.text}</p></details>;
      default: return <p key={i}>{b.content?.text}</p>;
    }})}</div>;
}
