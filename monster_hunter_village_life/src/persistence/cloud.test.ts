import { describe, expect, it } from 'vitest';
import { createGameStore } from '../app/gameStore';
import { cloudConfig, isSecretKey } from './cloudConfig';
import { summarise } from './cloudSync';
import { serialize } from './saveData';

const jwt = (role: string) => `x.${btoa(JSON.stringify({ role }))}.y`;

describe('cloud settings', () => {
  it('is off until both values are set', () => {
    expect(cloudConfig(undefined, undefined)).toBeNull();
    expect(cloudConfig('https://a.supabase.co', ' ')).toBeNull();
    expect(cloudConfig(' https://a.supabase.co ', jwt('anon'))).toEqual({ url: 'https://a.supabase.co', anonKey: jwt('anon') });
  });

  it('refuses a secret key', () => {
    expect(isSecretKey('sb_secret_abc')).toBe(true);
    expect(isSecretKey(jwt('service_role'))).toBe(true);
    expect(isSecretKey('sb_publishable_abc')).toBe(false);
  });

  it('describes a save, and rejects one it cannot read', () => {
    expect(summarise(serialize(createGameStore().get(), 0))).toContain('Day 1, 90z, trust 0');
    expect(() => summarise('{}')).toThrow('not a save file');
  });
});
