import { createRoot } from 'react-dom/client';
import { useRef, useState } from 'react';
import {
  ARTICLE_EXTRACTION_REQUEST,
  type ArticleExtractionDiagnostics,
  type ArticleExtractionResponse,
} from '../../src/article/extract-paragraphs';
import {
  sendArticleExtractionRequest,
  WIKIPEDIA_CONTENT_SCRIPT_PATH,
} from '../../src/article/content-script-messaging';
import { chromePromptProvider } from '../../src/ai/chrome-prompt-provider';
import { ProviderError } from '../../src/ai/provider';
import './style.css';

function Popup() {
  const [status, setStatus] = useState('Ready to check Chrome’s on-device model.');
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState('');
  const [running, setRunning] = useState(false);
  const [inspection, setInspection] = useState<ArticleExtractionDiagnostics | null>(null);
  const [inspectionError, setInspectionError] = useState('');
  const [inspecting, setInspecting] = useState(false);
  const controller = useRef<AbortController | null>(null);

  async function inspectCurrentArticle() {
    setInspecting(true);
    setInspection(null);
    setInspectionError('');
    try {
      const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
      const tabId = tab?.id;
      if (tabId === undefined) throw new Error('No active browser tab was found.');
      if (!tab.url?.startsWith('https://en.wikipedia.org/wiki/')) {
        throw new Error('Open an English Wikipedia article and try again.');
      }

      const request = { type: ARTICLE_EXTRACTION_REQUEST };
      const response = await sendArticleExtractionRequest(
        tabId,
        request,
        (targetTabId, message) => browser.tabs.sendMessage(targetTabId, message),
        async () => {
          await browser.scripting.executeScript({
            target: { tabId },
            files: [WIKIPEDIA_CONTENT_SCRIPT_PATH],
          });
        },
      ) as ArticleExtractionResponse;
      if (!response.ok) throw new Error(response.error);
      setInspection(response.diagnostics);
    } catch (error) {
      setInspectionError(error instanceof Error
        ? error.message
        : 'Open an English Wikipedia article and try again.');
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
      <p>Chrome MV3 on-device inference feasibility check.</p>
      <button type="button" onClick={runPrompt} disabled={running}>
        {running ? 'Checking model…' : 'Check model and generate'}
      </button>
      {running && <button type="button" className="secondary" onClick={() => controller.current?.abort()}>Cancel</button>}
      <p role="status" aria-live="polite">{status}</p>
      {progress !== null && <progress max="100" value={progress} aria-label="Model download progress" />}
      {result && <section aria-label="Model response"><h2>Response</h2><p>{result}</p></section>}
      <section aria-label="Article extraction diagnostic">
        <h2>Wikipedia extraction check</h2>
        <button type="button" onClick={inspectCurrentArticle} disabled={inspecting}>
          {inspecting ? 'Inspecting article…' : 'Inspect current Wikipedia article'}
        </button>
        <p>Only paragraph counts and section labels are shown here. Article prose is not sent to the popup or stored.</p>
        {inspectionError && <p role="alert">{inspectionError}</p>}
        {inspection && <div>
          <p><strong>{inspection.title}</strong> · {inspection.totalParagraphs} paragraphs across {inspection.sections.length} sections</p>
          <ul>
            {inspection.sections.map((section) => (
              <li key={section.id}>{section.heading} (section {section.id}): {section.paragraphCount} paragraphs</li>
            ))}
          </ul>
        </div>}
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<Popup />);
