import { describe, expect, it } from 'vitest';
import { decodePairingHash, encodePairingHash } from './pairing';

describe('pairing', () => {
  it('round-trips valid payload via #setup= hash', () => {
    const hash = encodePairingHash({ geminiApiKey: 'AIzaTest', gistToken: 'ghp_abc', gistId: 'g1' });
    expect(hash.startsWith('#setup=')).toBe(true);
    expect(decodePairingHash(hash)).toEqual({ geminiApiKey: 'AIzaTest', gistToken: 'ghp_abc', gistId: 'g1' });
  });

  it('returns null for invalid or empty hashes', () => {
    expect(decodePairingHash('')).toBeNull();
    expect(decodePairingHash('#other=123')).toBeNull();
    expect(decodePairingHash('#setup=!!!')).toBeNull();
    expect(decodePairingHash(encodePairingHash({}))).toBeNull();
  });
});
