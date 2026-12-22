/** Optional cloud copy of the save. Nothing here runs unless the player asks. */
import type { CloudConfig } from './cloudConfig';
import { parseSave } from './saveData';

export interface CloudSave {
  /** The same text a save export holds. */
  text: string;
  /** ISO date and time of the upload. */
  updatedAt: string;
}

export interface Cloud {
  /** The signed-in email, or null. */
  user(): Promise<string | null>;
  signIn(email: string, password: string): Promise<void>;
  /** 'confirm' means the player must click the emailed link first. */
  signUp(email: string, password: string): Promise<'signed-in' | 'confirm'>;
  signOut(): Promise<void>;
  download(): Promise<CloudSave | null>;
  upload(text: string): Promise<void>;
}

/** One line that lets the player tell two saves apart. */
export function summarise(text: string): string {
  const { minutes, money, trust, savedAt } = parseSave(text);
  const day = Math.floor(minutes / (24 * 60)) + 1;
  return `Day ${day}, ${money}z, trust ${trust}, saved ${new Date(savedAt).toLocaleString()}`;
}

export function createSupabaseCloud({ url, anonKey }: CloudConfig): Cloud {
  // Loaded on first use, so players who never sync do not download it.
  let loading: Promise<import('@supabase/supabase-js').SupabaseClient> | undefined;
  const client = () =>
    (loading ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(url, anonKey)));

  const check = <T extends { error: { message: string } | null }>(result: T): T => {
    if (result.error) throw new Error(result.error.message);
    return result;
  };
  const session = async () => check(await (await client()).auth.getSession()).data.session;

  return {
    user: async () => (await session())?.user.email ?? null,
    async signIn(email, password) {
      check(await (await client()).auth.signInWithPassword({ email, password }));
    },
    async signUp(email, password) {
      const emailRedirectTo = window.location.origin + window.location.pathname;
      const { data } = check(await (await client()).auth.signUp({ email, password, options: { emailRedirectTo } }));
      return data.session ? 'signed-in' : 'confirm';
    },
    async signOut() {
      check(await (await client()).auth.signOut());
    },
    async download() {
      // Row level security limits this to the player's own row.
      const { data } = check(await (await client()).from('mhfarm_saves').select('data, updated_at').maybeSingle());
      return data ? { text: JSON.stringify(data.data), updatedAt: data.updated_at as string } : null;
    },
    async upload(text) {
      const user = (await session())?.user;
      if (!user) throw new Error('Sign in first.');
      check(
        await (await client())
          .from('mhfarm_saves')
          .upsert({ user_id: user.id, data: JSON.parse(text), updated_at: new Date().toISOString() }),
      );
    },
  };
}
