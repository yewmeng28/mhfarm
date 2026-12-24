import { useState, type ChangeEvent } from 'react';
import { CloudPanel } from './CloudPanel';
import type { Cloud } from '../../persistence/cloudSync';
import type { SaveManager } from '../../persistence/saveManager';

type Pending = { kind: 'new' } | { kind: 'import'; text: string } | null;

function download(text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'touch-grass-save.json';
  link.click();
  URL.revokeObjectURL(url);
}

/** Export, import and start over. Anything that replaces progress asks first. */
interface Props {
  saves: SaveManager;
  /** Null when the site was built without Supabase settings. */
  cloud: Cloud | null;
  onBack: () => void;
}

export function SavePanel({ saves, cloud, onBack }: Props) {
  const [pending, setPending] = useState<Pending>(null);
  const [status, setStatus] = useState('');

  const chooseFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) setPending({ kind: 'import', text: await file.text() });
  };

  const confirm = async () => {
    if (!pending) return;
    setPending(null);
    try {
      if (pending.kind === 'new') await saves.newGame();
      else await saves.importText(pending.text);
      setStatus(saves.notice() || (pending.kind === 'new' ? 'Started a new game.' : 'Save imported.'));
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Import failed.');
    }
  };

  return (
    <section aria-labelledby="save-heading">
      <h2 id="save-heading">Save data</h2>
      {pending ? (
        <>
          <p>This replaces your current progress. Export it first if you want to keep it.</p>
          <button type="button" onClick={confirm}>
            Replace progress
          </button>
          <button type="button" onClick={() => setPending(null)}>
            Cancel
          </button>
        </>
      ) : (
        <>
          <p>The game saves itself in this browser.</p>
          <button type="button" onClick={() => download(saves.exportText())}>
            Export save
          </button>
          <label className="file">
            Import save
            <input type="file" accept="application/json,.json" onChange={chooseFile} />
          </label>
          <button type="button" onClick={() => setPending({ kind: 'new' })}>
            New game
          </button>
          {cloud ? <CloudPanel cloud={cloud} saves={saves} /> : <p>Cloud saving is not set up for this copy of the game.</p>}
          <button type="button" onClick={onBack}>
            Back
          </button>
        </>
      )}
      <p role="status">{status}</p>
    </section>
  );
}
