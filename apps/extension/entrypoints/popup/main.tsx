import { createRoot } from 'react-dom/client';
import { useRef, useState } from 'react';
import { chromePromptProvider } from '../../src/ai/chrome-prompt-provider';
import { ProviderError } from '../../src/ai/provider';
import './style.css';

function Popup() {
  const [status, setStatus] = useState('Ready to check Chrome’s on-device model.');
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState('');
  const [running, setRunning] = useState(false);
  const controller = useRef<AbortController | null>(null);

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
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<Popup />);
