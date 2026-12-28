import { createRoot } from 'react-dom/client';
import { useState } from 'react';
import './style.css';

function Popup() {
  const [status, setStatus] = useState('Ready to check Chrome’s on-device model.');
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState('');
  const [running, setRunning] = useState(false);

  async function runPrompt() {
    setRunning(true);
    setProgress(null);
    setResult('');

    if (typeof LanguageModel === 'undefined') {
      setStatus('Prompt API is not available in this Chrome context.');
      setRunning(false);
      return;
    }

    let session: LanguageModel | undefined;
    try {
      setStatus('Checking model availability…');
      const options = {
        expectedInputs: [{ type: 'text' as const, languages: ['en'] }],
        expectedOutputs: [{ type: 'text' as const, languages: ['en'] }],
      };
      const availability = await LanguageModel.availability(options);

      if (availability === 'unavailable') {
        setStatus('The on-device model is unavailable on this device or Chrome version.');
        return;
      }

      setStatus(
        availability === 'available'
          ? 'Model available. Starting generation…'
          : availability === 'downloading'
            ? 'Model is downloading. You can keep this popup open…'
            : 'Starting the model download…',
      );
      session = await LanguageModel.create({
        ...options,
        monitor(monitor) {
          monitor.addEventListener('downloadprogress', (event) => {
            const percent = Math.round(event.loaded * 100);
            setProgress(percent);
            setStatus(`Downloading on-device model: ${percent}%`);
          });
        },
      });

      setStatus('Generating a response on this device…');
      const response = await session.prompt(
        'In one sentence, explain how retrieval practice can support learning.',
      );
      setResult(response);
      setStatus('Generation complete.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      setStatus(`Prompt API error: ${message}`);
    } finally {
      session?.destroy();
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
      <p role="status" aria-live="polite">{status}</p>
      {progress !== null && <progress max="100" value={progress} aria-label="Model download progress" />}
      {result && <section aria-label="Model response"><h2>Response</h2><p>{result}</p></section>}
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<Popup />);
