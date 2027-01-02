import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  signInWithGoogle,
  type ExtensionIdentity,
} from '../../apps/extension/src/auth/google-oauth';

describe('signInWithGoogle', () => {
  const signInWithOAuth =
    vi.fn<
      (credentials: {
        provider: 'google';
        options: { redirectTo: string; skipBrowserRedirect: true };
      }) => Promise<{ data: { url: string | null }; error: Error | null }>
    >();
  const exchangeCodeForSession = vi.fn<
    (code: string) => Promise<{
      data: { session: { user: { id: string } } | null };
      error: Error | null;
    }>
  >();
  const client = {
    auth: { signInWithOAuth, exchangeCodeForSession },
  } as unknown as Parameters<typeof signInWithGoogle>[0];
  const identity: ExtensionIdentity = {
    getRedirectURL: () => 'https://extension-id.chromiumapp.org/',
    launchWebAuthFlow: vi.fn<ExtensionIdentity['launchWebAuthFlow']>(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    signInWithOAuth.mockResolvedValue({
      data: { url: 'https://project.supabase.co/auth/v1/authorize?provider=google' },
      error: null,
    });
    exchangeCodeForSession.mockResolvedValue({
      data: { session: { user: { id: 'user-1' } } },
      error: null,
    });
    vi.mocked(identity.launchWebAuthFlow).mockResolvedValue(
      'https://extension-id.chromiumapp.org/?code=one-time-code',
    );
  });

  it('launches Google OAuth and exchanges the returned PKCE code', async () => {
    const result = await signInWithGoogle(client, identity);

    expect(signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: {
        redirectTo: 'https://extension-id.chromiumapp.org/',
        skipBrowserRedirect: true,
      },
    });
    expect(identity.launchWebAuthFlow).toHaveBeenCalledWith({
      url: 'https://project.supabase.co/auth/v1/authorize?provider=google',
      interactive: true,
    });
    expect(exchangeCodeForSession).toHaveBeenCalledWith('one-time-code');
    expect(result.user.id).toBe('user-1');
  });

  it('reports a cancelled browser flow without exchanging a code', async () => {
    vi.mocked(identity.launchWebAuthFlow).mockRejectedValueOnce(
      new Error('The user did not approve access.'),
    );

    await expect(signInWithGoogle(client, identity)).rejects.toThrow('Sign-in was cancelled.');
    expect(exchangeCodeForSession).not.toHaveBeenCalled();
  });

  it('reports an OAuth callback error', async () => {
    vi.mocked(identity.launchWebAuthFlow).mockResolvedValueOnce(
      'https://extension-id.chromiumapp.org/?error=access_denied&error_description=Access%20denied',
    );

    await expect(signInWithGoogle(client, identity)).rejects.toThrow('Access denied');
    expect(exchangeCodeForSession).not.toHaveBeenCalled();
  });

  it('surfaces Supabase sign-in and code-exchange errors', async () => {
    signInWithOAuth.mockResolvedValueOnce({
      data: { url: null },
      error: new Error('OAuth failed'),
    });
    await expect(signInWithGoogle(client, identity)).rejects.toThrow('OAuth failed');

    exchangeCodeForSession.mockResolvedValueOnce({
      data: { session: null },
      error: new Error('Code exchange failed'),
    });
    await expect(signInWithGoogle(client, identity)).rejects.toThrow('Code exchange failed');
  });
});
