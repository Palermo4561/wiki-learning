import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@wiki-learning/database';

export interface ExtensionIdentity {
  getRedirectURL(): string;
  launchWebAuthFlow(options: { url: string; interactive: boolean }): Promise<string | undefined>;
}

type AuthClient = Pick<SupabaseClient<Database>, 'auth'>;

export async function signInWithGoogle(client: AuthClient, identity: ExtensionIdentity) {
  const redirectTo = identity.getRedirectURL();
  const { data, error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw error;
  if (!data.url) throw new Error('Supabase did not return a Google sign-in URL.');

  let callbackUrl: string | undefined;
  try {
    callbackUrl = await identity.launchWebAuthFlow({ url: data.url, interactive: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (/cancel|close|not approve/i.test(message)) throw new Error('Sign-in was cancelled.');
    throw error;
  }
  if (!callbackUrl) throw new Error('Sign-in was cancelled.');

  const callback = new URL(callbackUrl);
  const callbackError = callback.searchParams.get('error_description');
  if (callbackError) throw new Error(callbackError);
  const code = callback.searchParams.get('code');
  if (!code) throw new Error('The Google sign-in callback did not include an authorization code.');

  const exchange = await client.auth.exchangeCodeForSession(code);
  if (exchange.error) throw exchange.error;
  if (!exchange.data.session) throw new Error('Supabase did not create a session.');
  return exchange.data.session;
}
