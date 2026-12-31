import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

export function createDatabaseClient(url: string, publishableKey: string) {
  return createClient<Database>(url, publishableKey);
}
