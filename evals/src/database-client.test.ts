import { describe, expect, it } from 'vitest';
import { createDatabaseClient } from '../../packages/database/src/client';

describe('createDatabaseClient', () => {
  it('creates a typed Supabase client with the supplied URL and publishable key', () => {
    const client = createDatabaseClient('https://example.supabase.co', 'test-publishable-key');

    expect(client.auth).toBeDefined();
    expect(client.from('user_articles').select()).toBeDefined();
  });
});
