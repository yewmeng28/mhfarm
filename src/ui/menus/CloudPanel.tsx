import { useEffect, useState, type FormEvent } from 'react';
import { summarise, type Cloud } from '../../persistence/cloudSync';
import { SaveError } from '../../persistence/saveData';
import type { SaveManager } from '../../persistence/saveManager';

type Pending = { kind: 'upload'; cloudSummary: string } | { kind: 'download'; text: string; cloudSummary: string } | null;

/** Sign in, then copy the save up or down. Both directions ask before replacing anything. */
export function CloudPanel({ cloud, saves }: { cloud: Cloud; saves: SaveManager }) {
  const [user, setUser] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState<Pending>(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  /** Runs one cloud task at a time and reports anything that goes wrong. */
  const run = async (task: () => Promise<string>) => {
    setBusy(true);
    setStatus('Working…');
    try {
      setStatus(await task());
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Cloud save failed.');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    cloud.user().then(setUser, () => setStatus('The cloud cannot be reached.'));
  }, [cloud]);

  const signIn = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await cloud.signIn(email, password);
      setPassword('');
      setUser(await cloud.user());
      return 'Signed in.';
    });
  };

  const signUp = () =>
    run(async () => {
      if ((await cloud.signUp(email, password)) === 'confirm') {
        return 'Check your email, click the link, then sign in here.';
      }
      setPassword('');
      setUser(await cloud.user());
      return 'Account created.';
    });

  const askUpload = () =>
    run(async () => {
      const existing = await cloud.download();
      let cloudSummary = 'There is no cloud save yet.';
      if (existing) {
        try {
          cloudSummary = `Cloud save to be replaced: ${summarise(existing.text)}.`;
        } catch (error) {
          // Another device is ahead: this one must not write over it.
          if (error instanceof SaveError && error.newer) {
            return 'The cloud save is from a newer version of the game, so nothing was uploaded. Reload the page to update, then try again.';
          }
          cloudSummary = 'The cloud save cannot be read by this version and will be replaced.';
        }
      }
      setPending({ kind: 'upload', cloudSummary });
      return '';
    });

  const askDownload = () =>
    run(async () => {
      const found = await cloud.download();
      if (!found) return 'There is no cloud save yet.';
      // Throws here, before anything changes, if the cloud data is not a valid save.
      setPending({ kind: 'download', text: found.text, cloudSummary: summarise(found.text) });
      return '';
    });

  const confirm = () => {
    if (!pending) return;
    setPending(null);
    void run(async () => {
      if (pending.kind === 'upload') {
        await cloud.upload(saves.exportText());
        return 'Uploaded to the cloud.';
      }
      await saves.importText(pending.text);
      return saves.notice() || 'Downloaded from the cloud.';
    });
  };

  return (
    <div className="cloud">
      <h3>Cloud save</h3>
      {!user ? (
        <form onSubmit={signIn}>
          <input type="email" required placeholder="Email" aria-label="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input type="password" required minLength={8} placeholder="Password (8+ characters)" aria-label="Password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button type="submit" disabled={busy}>
            Sign in
          </button>
          <button type="button" disabled={busy || !email || password.length < 8} onClick={signUp}>
            Create account
          </button>
        </form>
      ) : pending ? (
        <>
          {pending.kind === 'upload' ? (
            <>
              <p>{pending.cloudSummary}</p>
              <p>Upload this device's save: {summarise(saves.exportText())}?</p>
            </>
          ) : (
            <>
              <p>This device's save to be replaced: {summarise(saves.exportText())}.</p>
              <p>Download the cloud save: {pending.cloudSummary}?</p>
            </>
          )}
          <button type="button" onClick={confirm}>
            {pending.kind === 'upload' ? 'Yes, overwrite cloud' : 'Yes, overwrite this device'}
          </button>
          <button type="button" onClick={() => setPending(null)}>
            Cancel
          </button>
        </>
      ) : (
        <>
          <p>Signed in as {user}</p>
          <button type="button" disabled={busy} onClick={askUpload}>
            Upload to cloud
          </button>
          <button type="button" disabled={busy} onClick={askDownload}>
            Download from cloud
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              run(async () => {
                await cloud.signOut();
                setUser(null);
                return 'Signed out.';
              })
            }
          >
            Sign out
          </button>
        </>
      )}
      <p role="status">{status}</p>
    </div>
  );
}
