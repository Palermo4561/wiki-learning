import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { useRef, useState } from 'react';
import fixture from '../fixtures/partition/section-groups-synthetic.json';
import { chromePromptProvider } from '../../apps/extension/src/ai/chrome-prompt-provider';
import { buildPartitionPrompt } from '../../apps/extension/src/ai/prompts/partition';
import {
  partitionResponseConstraint,
  validatePartitionResult,
} from '../../apps/extension/src/ai/schemas/partition';
import type { ModelAvailability } from '../../apps/extension/src/ai/provider';
import {
  checkPartitionInvariants,
  describePreferredGroupingDifferences,
} from './partition-evaluation';
import './style.css';

type Fixture = typeof fixture;

function App() {
  const [availability, setAvailability] = useState<ModelAvailability | 'not checked'>(
    'not checked',
  );
  const [status, setStatus] = useState(`Ready to evaluate ${fixture.title}.`);
  const [progress, setProgress] = useState<number | null>(null);
  const [rawOutput, setRawOutput] = useState('');
  const [validatedOutput, setValidatedOutput] = useState('');
  const [referenceFailures, setReferenceFailures] = useState<string[]>([]);
  const [preferredGroupingNotes, setPreferredGroupingNotes] = useState<string[]>([]);
  const [validationError, setValidationError] = useState('');
  const [elapsedMs, setElapsedMs] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const abortController = useRef<AbortController | null>(null);
  const testFixture: Fixture = fixture;

  async function checkAvailability() {
    setStatus('Checking Prompt API availability…');
    try {
      const nextAvailability = await chromePromptProvider.getAvailability();
      setAvailability(nextAvailability);
      setStatus(`Model availability: ${nextAvailability}.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Availability check failed.');
    }
  }

  async function runPartition() {
    const controller = new AbortController();
    abortController.current = controller;
    setRunning(true);
    setProgress(null);
    setRawOutput('');
    setValidatedOutput('');
    setReferenceFailures([]);
    setPreferredGroupingNotes([]);
    setValidationError('');
    setElapsedMs(null);
    const startedAt = performance.now();

    try {
      const output = await chromePromptProvider.generate(
        buildPartitionPrompt(testFixture.paragraphs),
        {
          signal: controller.signal,
          responseConstraint: partitionResponseConstraint,
          onStatus(nextStatus) {
            if (nextStatus === 'checking')
              setStatus('Checking availability and preparing generation…');
            if (nextStatus === 'starting') setStatus('Starting model or download…');
            if (nextStatus === 'generating') setStatus('Generating partitions…');
          },
          onDownloadProgress(percent) {
            setProgress(percent);
            setStatus(`Downloading on-device model: ${percent}%`);
          },
        },
      );
      setRawOutput(output);
      setElapsedMs(Math.round(performance.now() - startedAt));

      try {
        const parsed: unknown = JSON.parse(output);
        const validated = validatePartitionResult(
          parsed,
          testFixture.paragraphs.map((paragraph) => paragraph.id),
        );
        setValidatedOutput(JSON.stringify(validated, null, 2));
        const failures = checkPartitionInvariants(validated, testFixture.referenceInvariants);
        const preferredNotes = describePreferredGroupingDifferences(validated, {
          groups: testFixture.preferredGroups,
        });
        setReferenceFailures(failures);
        setPreferredGroupingNotes(preferredNotes);
        setStatus(
          failures.length === 0
            ? 'Structural validation and fixture invariants passed.'
            : 'Structural validation passed, but fixture invariants failed.',
        );
      } catch (error) {
        setValidationError(error instanceof Error ? error.message : 'Output validation failed.');
        setStatus('Model returned output that did not pass validation.');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Generation failed.';
      setValidationError(message);
      setElapsedMs(Math.round(performance.now() - startedAt));
      setStatus(message);
    } finally {
      abortController.current = null;
      setRunning(false);
    }
  }

  return (
    <main>
      <h1>Evaluation harness</h1>
      <p>Partition pipeline · Wikipedia lead excerpt · production provider and validator</p>

      <section>
        <h2>Fixture: {testFixture.title}</h2>
        <p>
          Source:{' '}
          <a href={testFixture.source.revisionUrl} target="_blank" rel="noreferrer">
            Wikipedia revision {testFixture.source.revisionId}
          </a>{' '}
          · {testFixture.source.license}
        </p>
        <p>{testFixture.source.changes}</p>
        <ol>
          {testFixture.paragraphs.map((paragraph) => (
            <li key={paragraph.id}>
              <code>{paragraph.id}</code> {paragraph.text}
            </li>
          ))}
        </ol>
        <details>
          <summary>Preferred grouping example (boundaries are review guidance)</summary>
          <pre>{JSON.stringify(testFixture.preferredGroups, null, 2)}</pre>
        </details>
      </section>

      <section className="controls">
        <button type="button" onClick={checkAvailability} disabled={running}>
          Check availability
        </button>
        <button type="button" onClick={runPartition} disabled={running}>
          Run partition
        </button>
        {running && (
          <button
            type="button"
            className="secondary"
            onClick={() => abortController.current?.abort()}
          >
            Cancel
          </button>
        )}
        <p>
          <strong>Availability:</strong> {availability}
        </p>
        <p role="status" aria-live="polite">
          {status}
        </p>
        {progress !== null && (
          <progress max="100" value={progress} aria-label="Model download progress" />
        )}
        {elapsedMs !== null && (
          <p>
            <strong>Elapsed:</strong> {elapsedMs} ms
          </p>
        )}
      </section>

      {rawOutput && (
        <section>
          <h2>Raw model output</h2>
          <pre>{rawOutput}</pre>
        </section>
      )}
      {validatedOutput && (
        <section>
          <h2>Validated partitions</h2>
          <pre>{validatedOutput}</pre>
        </section>
      )}
      {validatedOutput && (
        <section className={referenceFailures.length ? 'error' : 'reference-pass'}>
          <h2>Fixture invariants</h2>
          {referenceFailures.length === 0 ? (
            <p>All configured content and grouping invariants passed.</p>
          ) : (
            <ul>
              {referenceFailures.map((failure) => (
                <li key={failure}>{failure}</li>
              ))}
            </ul>
          )}
          {preferredGroupingNotes.length > 0 && (
            <div className="review-note">
              <h3>Preferred grouping notes</h3>
              <p>
                These boundary differences are for human review and do not fail the invariant check.
              </p>
              <ul>
                {preferredGroupingNotes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
      {validationError && (
        <section className="error">
          <h2>Validation or provider error</h2>
          <pre>{validationError}</pre>
        </section>
      )}
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
