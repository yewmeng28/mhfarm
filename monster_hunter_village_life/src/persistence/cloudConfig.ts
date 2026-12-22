/** Reads the Supabase settings built into the site. Both values are public by design. */
export interface CloudConfig {
  url: string;
  anonKey: string;
}

/** A secret key would give every visitor full access to the database, so it is refused. */
export function isSecretKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) return true;
  try {
    const payload = key.split('.')[1]!.replace(/-/g, '+').replace(/_/g, '/');
    return (JSON.parse(atob(payload)) as { role?: string }).role === 'service_role';
  } catch {
    return false;
  }
}

export function cloudConfig(url: string | undefined, anonKey: string | undefined): CloudConfig | null {
  if (!url?.trim() || !anonKey?.trim()) return null;
  if (isSecretKey(anonKey.trim())) {
    console.error('Cloud saving is off: that is a secret Supabase key. Use the anon (publishable) key, and rotate the secret one.');
    return null;
  }
  return { url: url.trim(), anonKey: anonKey.trim() };
}
