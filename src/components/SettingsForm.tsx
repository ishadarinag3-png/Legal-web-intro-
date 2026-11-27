'use client';
import { useState } from 'react';

// Website settings form — Stage 2. Owner-only: the Settings page only
// renders this form for the Owner, and PATCH /api/settings enforces the
// Owner role server-side, so a non-Owner cannot save settings even by
// calling the endpoint directly. Saved settings are read from the
// database by the public site on every request, so a change is visible
// after a refresh.
export function SettingsForm(props: {
  siteName: string;
  description: string;
  logoUrl: string;
  primaryColor: string;
  accentColor: string;
  homepageTitle: string;
  homepageText: string;
}) {
  const [status, setStatus] = useState('');
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus('Saving…');
    const f = new FormData(e.currentTarget);
    const body: Record<string, string> = {};
    for (const [k, v] of f.entries()) body[k] = String(v);
    const r = await fetch('/api/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    setStatus(r.ok ? 'Saved. Refresh the public home page to see the change.' : `Could not save (${r.status}). Only the Owner can change settings.`);
  }
  return (
    <form onSubmit={save} className="card mt-2">
      <h2 className="font-bold">Website settings (Owner only)</h2>
      <p className="text-sm">Changes save to the database and apply to the public site. Invalid colours are ignored.</p>
      <label className="text-sm">Site name <input name="siteName" defaultValue={props.siteName} required /></label>
      <label className="text-sm">Description <input name="description" defaultValue={props.description} /></label>
      <label className="text-sm">Logo URL (leave blank for text logo) <input name="logoUrl" defaultValue={props.logoUrl} placeholder="https://…" /></label>
      <label className="text-sm">Primary colour <input name="primaryColor" defaultValue={props.primaryColor} pattern="#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?" title="#RRGGBB hex colour" /></label>
      <label className="text-sm">Accent colour <input name="accentColor" defaultValue={props.accentColor} pattern="#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?" title="#RRGGBB hex colour" /></label>
      <label className="text-sm">Homepage title <input name="homepageTitle" defaultValue={props.homepageTitle} placeholder="Shown on the home page when set" /></label>
      <label className="text-sm">Homepage text <textarea name="homepageText" defaultValue={props.homepageText} placeholder="Introductory text for the home page" /></label>
      <button>Save website settings</button>
      {status && <p role="status" className="text-sm">{status}</p>}
      <p className="text-sm">Navigation is edited in <a href="/admin/menus">Menus</a>.</p>
    </form>
  );
}
