import { createRoot } from 'react-dom/client';
import { useRef, useState } from 'react';
import {
  ARTICLE_EXTRACTION_REQUEST,
  type ArticleExtractionDiagnostics,
  type ArticleExtractionResponse,
} from '../../src/article/extract-paragraphs';
import { partitionArticleSections, type SectionPartition } from '../../src/ai/partition-article';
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
  const [partitions, setPartitions] = useState<SectionPartition[] | null>(null);
  const [inspectionError, setInspectionError] = useState('');
  const [inspecting, setInspecting] = useState(false);
  const [partitionProgress, setPartitionProgress] = useState('');
  const controller = useRef<AbortController | null>(null);

  async function inspectCurrentArticle() {
    setInspecting(true);
    setInspection(null);
    setPartitions(null);
    setInspectionError('');
    setPartitionProgress('Reading article…');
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
      if (!response || typeof response !== 'object' || !('ok' in response)) {
        throw new Error('The content script did not return an article response. Reload the Wikipedia tab and try again.');
      }
      if (!response.ok) throw new Error(response.error);
      setInspection(response.diagnostics);
      setPartitions(await partitionArticleSections(response.article, chromePromptProvider, (progress) => {
        setPartitionProgress(`Partitioning section ${progress.sectionIndex}/${progress.sectionCount}: ${progress.sectionHeading}${progress.attempt > 1 ? ' (retry)' : ''}`);
      }));
      setPartitionProgress('Partitioning complete.');
    } catch (error) {
      setInspectionError(error instanceof Error
        ? error.message
        : 'Open an English Wikipedia article and try again.');
      setPartitionProgress('Partitioning stopped.');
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
          {inspecting ? 'Extracting and partitioning…' : 'Inspect and partition current article'}
        </button>
        <p>Article prose is sent to the popup transiently for on-device section partitioning and is not stored.</p>
        {partitionProgress && <p role="status" aria-live="polite">{partitionProgress}</p>}
        {inspectionError && <p role="alert">{inspectionError}</p>}
        {inspection && <div>
          <p><strong>{inspection.title}</strong> · {inspection.totalParagraphs} paragraphs across {inspection.sections.length} sections</p>
          <ul>
            {inspection.sections.map((section) => (
              <li key={section.id}>{section.heading} (section {section.id}): {section.paragraphCount} paragraphs</li>
            ))}
          </ul>
        </div>}
        {partitions && <div aria-label="Validated article partitions">
          <h3>Validated quiz groups</h3>
          {partitions.map((section) => <section key={section.sectionId}>
            <h4>{section.sectionHeading}</h4>
            <ul>
              {section.groups.map((group, index) => <li key={`${section.sectionId}-${index}`}>
                Group {index + 1}: {group.paragraphIds.join(', ')} · {group.quizWorthy ? 'quiz-worthy' : 'skip'}
              </li>)}
            </ul>
          </section>)}
        </div>}
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<Popup />);
