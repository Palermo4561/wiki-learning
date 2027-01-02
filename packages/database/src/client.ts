import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

export function createDatabaseClient(
  url: string,
  publishableKey: string,
  options: {
    auth?: {
      flowType?: 'implicit' | 'pkce';
      detectSessionInUrl?: boolean;
    };
  } = {},
) {
  return createClient<Database>(url, publishableKey, options);
}
