import { createRoot } from 'react-dom/client';
import { useEffect, useRef, useState } from 'react';
import { createDatabaseClient, type DatabaseSession } from '@wiki-learning/database';
import {
  ARTICLE_EXTRACTION_REQUEST,
  type ArticleExtractionDiagnostics,
  type ArticleExtractionResponse,
} from '../../src/article/extract-paragraphs';
import type { SectionQuizUnits } from '../../src/article/paragraph-quiz-units';
import { createLengthBasedQuizUnits } from '../../src/article/length-quiz-units';
import {
  sendArticleExtractionRequest,
  WIKIPEDIA_CONTENT_SCRIPT_PATH,
} from '../../src/article/content-script-messaging';
import { chromePromptProvider } from '../../src/ai/chrome-prompt-provider';
import { ProviderError } from '../../src/ai/provider';
import { signInWithGoogle } from '../../src/auth/google-oauth';
import './style.css';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const supabase =
  supabaseUrl && supabasePublishableKey
    ? createDatabaseClient(supabaseUrl, supabasePublishableKey, {
        auth: { flowType: 'pkce', detectSessionInUrl: false },
      })
    : null;

function Popup() {
  const [status, setStatus] = useState('Ready to check Chrome’s on-device model.');
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState('');
  const [running, setRunning] = useState(false);
  const [inspection, setInspection] = useState<ArticleExtractionDiagnostics | null>(null);
  const [quizUnits, setQuizUnits] = useState<SectionQuizUnits[] | null>(null);
  const [inspectionError, setInspectionError] = useState('');
  const [inspecting, setInspecting] = useState(false);
  const [unitStatus, setUnitStatus] = useState('');
  const [session, setSession] = useState<DatabaseSession | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const controller = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let mounted = true;
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthError('');
    });
    void supabase.auth.getSession().then(({ data: result, error }) => {
      if (!mounted) return;
      if (error) setAuthError(error.message);
      else setSession(result.session);
    });
    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, []);

  async function handleGoogleSignIn() {
    if (!supabase) return;
    setAuthBusy(true);
    setAuthError('');
    try {
      await signInWithGoogle(supabase, browser.identity);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Google sign-in failed.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    if (!supabase) return;
    setAuthBusy(true);
    setAuthError('');
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setSession(null);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Sign-out failed.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function inspectCurrentArticle() {
    setInspecting(true);
    setInspection(null);
    setQuizUnits(null);
    setInspectionError('');
    setUnitStatus('Reading article…');
    try {
      const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
      const tabId = tab?.id;
      if (tabId === undefined) throw new Error('No active browser tab was found.');
      if (!tab.url?.startsWith('https://en.wikipedia.org/wiki/')) {
        throw new Error('Open an English Wikipedia article and try again.');
      }

      const request = { type: ARTICLE_EXTRACTION_REQUEST };
      const response = (await sendArticleExtractionRequest(
        tabId,
        request,
        (targetTabId, message) => browser.tabs.sendMessage(targetTabId, message),
        async () => {
          await browser.scripting.executeScript({
            target: { tabId },
            files: [WIKIPEDIA_CONTENT_SCRIPT_PATH],
          });
        },
      )) as ArticleExtractionResponse;
      if (!response || typeof response !== 'object' || !('ok' in response)) {
        throw new Error(
          'The content script did not return an article response. Reload the Wikipedia tab and try again.',
        );
      }
      if (!response.ok) throw new Error(response.error);
      setInspection(response.diagnostics);
      const nextUnits = createLengthBasedQuizUnits(response.article);
      const eligibleUnits = nextUnits.flatMap((section) =>
        section.groups.filter((group) => group.quizWorthy).map((group) => group.paragraphIds),
      );
      const insertion = await browser.tabs.sendMessage(tabId, {
        type: 'wiki-learning:insert-paragraph-buttons:v1',
        units: eligibleUnits,
      });
      if (!insertion?.ok) throw new Error('Could not place quiz buttons on the article.');
      setQuizUnits(nextUnits);
      setUnitStatus('Paragraph units ready.');
    } catch (error) {
      setInspectionError(
        error instanceof Error ? error.message : 'Open an English Wikipedia article and try again.',
      );
      setUnitStatus('Couldn’t prepare paragraph units.');
    } finally {
      setInspecting(false);
    }
  }

  async function runPrompt() {
    setRunning(true);
    setProgress(null);
    setResult('');
    const nextController = new AbortController();
    controller.current = nextController;
    try {
      const response = await chromePromptProvider.generate(
        'In one sentence, explain how retrieval practice can support learning.',
        {
          signal: nextController.signal,
          onStatus(nextStatus) {
            if (nextStatus === 'checking') setStatus('Checking model availability…');
            if (nextStatus === 'starting') setStatus('Starting the model or its download…');
            if (nextStatus === 'generating') setStatus('Generating a response on this device…');
          },
          onDownloadProgress(percent) {
            setProgress(percent);
            setStatus(`Downloading on-device model: ${percent}%`);
          },
        },
      );
      setResult(response);
      setStatus('Generation complete.');
    } catch (error) {
      setStatus(error instanceof ProviderError ? error.message : 'Unexpected provider error.');
    } finally {
      controller.current = null;
      setRunning(false);
    }
  }

  return (
    <main>
      <h1>Wikipedia Learning</h1>
      <section aria-label="Account">
        <h2>Account</h2>
        {!supabase ? (
          <p>
            Set the Supabase URL and publishable key in the extension’s local environment to sign
            in.
          </p>
        ) : session ? (
          <>
            <p>Signed in{session.user.email ? ` as ${session.user.email}` : ''}.</p>
            <button type="button" onClick={handleSignOut} disabled={authBusy}>
              {authBusy ? 'Signing out…' : 'Sign out'}
            </button>
          </>
        ) : (
          <button type="button" onClick={handleGoogleSignIn} disabled={authBusy}>
            {authBusy ? 'Signing in…' : 'Sign in with Google'}
          </button>
        )}
        {authError && <p role="alert">{authError}</p>}
      </section>
      <p>Chrome MV3 on-device inference feasibility check.</p>
      <button type="button" onClick={runPrompt} disabled={running}>
        {running ? 'Checking model…' : 'Check model and generate'}
      </button>
      {running && (
        <button type="button" className="secondary" onClick={() => controller.current?.abort()}>
          Cancel
        </button>
      )}
      <p role="status" aria-live="polite">
        {status}
      </p>
      {progress !== null && (
        <progress max="100" value={progress} aria-label="Model download progress" />
      )}
      {result && (
        <section aria-label="Model response">
          <h2>Response</h2>
          <p>{result}</p>
        </section>
      )}
      <section aria-label="Article extraction diagnostic">
        <h2>Wikipedia extraction check</h2>
        <button type="button" onClick={inspectCurrentArticle} disabled={inspecting}>
          {inspecting ? 'Reading article…' : 'Create paragraph quiz units'}
        </button>
        <p>
          Article prose is sent to the popup transiently to prepare paragraph quiz units and is not
          stored.
        </p>
        {unitStatus && (
          <p role="status" aria-live="polite">
            {unitStatus}
          </p>
        )}
        {inspectionError && <p role="alert">{inspectionError}</p>}
        {inspection && (
          <div>
            <p>
              <strong>{inspection.title}</strong> · {inspection.totalParagraphs} paragraphs across{' '}
              {inspection.sections.length} sections
            </p>
            <ul>
              {inspection.sections.map((section) => (
                <li key={section.id}>
                  {section.heading} (section {section.id}): {section.paragraphCount} paragraphs
                </li>
              ))}
            </ul>
          </div>
        )}
        {quizUnits && (
          <div aria-label="Paragraph quiz units">
            <h3>Paragraph quiz units</h3>
            {quizUnits.map((section) => (
              <section key={section.sectionId}>
                <h4>{section.sectionHeading}</h4>
                <ul>
                  {section.groups.map((group, index) => (
                    <li key={`${section.sectionId}-${index}`}>
                      Group {index + 1}: {group.paragraphIds.join(', ')} ·{' '}
                      {group.quizWorthy ? 'quiz-worthy' : 'skip'}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<Popup />);
