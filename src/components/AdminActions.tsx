'use client';
// Phase 1D — destructive admin actions gated by in-page confirmations.
// These replace the hosted app's window.confirm dialogs (which did
// nothing) with ConfirmButton: nothing happens until the user confirms
// inside the page, and the result is reported in an inline status region
// (role="status"), never with window.alert.
import { useState } from 'react';
import { ConfirmButton } from './ConfirmDialog';

export function RestoreTrashButton({ entity, id, label }: { entity: string; id: string; label: string }) {
  const [status, setStatus] = useState('');
  const restore = async () => {
    setStatus('Restoring…');
    const r = await fetch('/api/trash/restore', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ entity, id }) });
    setStatus(r.ok ? 'Restored. Refresh the page to see it back in place.' : 'Restore failed — the item may already be restored or deleted.');
  };
  return (
    <span>
      <ConfirmButton label={label} title={`Restore ${entity}?`} message="This brings the item back from Trash with its original content. Nothing else is changed." confirmLabel="Restore" onConfirm={restore} />
      {status && <span role="status" className="ml-2 text-sm">{status}</span>}
    </span>
  );
}

export function DeleteBackupButton({ backupId, name }: { backupId: string; name: string }) {
  const [status, setStatus] = useState('');
  const remove = async () => {
    setStatus('Deleting…');
    const r = await fetch(`/api/backups/${backupId}`, { method: 'DELETE' });
    setStatus(r.ok ? 'Backup deleted. Refresh the page to update the list.' : 'Delete failed — you may not have permission, or the backup is already gone.');
  };
  return (
    <span>
      <ConfirmButton label="Delete" title="Delete this backup?" message={`“${name}” will be permanently deleted. The live content is NOT affected, but this backup copy cannot be recovered afterwards.`} confirmLabel="Delete backup" onConfirm={remove} />
      {status && <span role="status" className="ml-2 text-sm">{status}</span>}
    </span>
  );
}
