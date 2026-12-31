import { createRoot } from 'react-dom/client';
import { useMemo, useState } from 'react';
import {
  createLengthBasedQuizUnits,
  DEFAULT_LENGTH_PARTITION_OPTIONS,
} from '../../apps/extension/src/article/length-quiz-units';
import { buildBoundaryCases, toArticle } from '../partition-playground/boundaries';
import './partition-playground.css';

function App() {
  const [options, setOptions] = useState({ ...DEFAULT_LENGTH_PARTITION_OPTIONS });
  const cases = useMemo(() => buildBoundaryCases(options), [options]);
  const warning = options.earlySplitCurrentMinimum >= options.targetMinimum;
  return (
    <main>
      <header>
        <p className="eyebrow">WIKIPEDIA LEARNING · LOCAL EVALUATION</p>
        <h1>Partition playground</h1>
        <p>Explore deterministic paragraph grouping at exact threshold boundaries.</p>
      </header>
      <section className="control-card">
        <div className="card-heading">
          <div>
            <p className="eyebrow">CONTROLS</p>
            <h2>Thresholds</h2>
          </div>
          <button className="quiet" onClick={() => setOptions({ ...DEFAULT_PARTITION_DEFAULTS })}>
            Reset defaults
          </button>
        </div>
        <div className="controls">
          {(
            [
              ['targetMinimum', 'Target minimum'],
              ['remainderThreshold', 'Remainder check'],
              ['earlySplitCurrentMinimum', 'Early-split current minimum'],
              ['earlySplitNextThreshold', 'Early-split next threshold (strict >)'],
            ] as const
          ).map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                type="number"
                min="1"
                value={options[key]}
                onChange={(e) =>
                  setOptions({ ...options, [key]: Math.max(1, Number(e.target.value) || 1) })
                }
              />
            </label>
          ))}
        </div>
        {warning && (
          <p className="warning">
            Early split is unreachable: the target minimum fires before its current-length
            threshold.
          </p>
        )}
      </section>
      <nav className="jumpbar" aria-label="Boundary cases">
        {cases.map((c) => (
          <a href={`#${c.id}`} key={c.id}>
            {c.title}
          </a>
        ))}
      </nav>
      {cases.map((test, index) => {
        const article = toArticle(test);
        const groups = createLengthBasedQuizUnits(article, options)[0]?.groups ?? [];
        const endMap = new Map(groups.map((g, i) => [g.paragraphIds.at(-1), { g, i }]));
        const total = groups.length;
        return (
          <section className="case" id={test.id} key={test.id}>
            <div className="case-title">
              <div>
                <p className="eyebrow">BOUNDARY {String(index + 1).padStart(2, '0')}</p>
                <h2>{test.title}</h2>
                <p>{test.explanation}</p>
              </div>
              <span className="badge">
                {total} {total === 1 ? 'partition' : 'partitions'}
              </span>
            </div>
            <div className="article">
              {article.paragraphs.map((p) => {
                const end = endMap.get(p.id);
                const chars = end?.g.paragraphIds.reduce(
                  (sum, id) =>
                    sum + (article.paragraphs.find((x) => x.id === id)?.text.length ?? 0),
                  0,
                );
                return (
                  <div
                    className={`paragraph ${end ? `partition tint-${end.i % 2}` : ''}`}
                    key={p.id}
                  >
                    <span className="char-count">{p.text.length} chars</span>
                    <p>{p.text}</p>
                    {end && (
                      <div className="partition-head">
                        <strong>
                          Partition {end.i + 1} · {chars} chars
                        </strong>
                        <span>{end.g.paragraphIds.length} paragraphs</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </main>
  );
}
const DEFAULT_PARTITION_DEFAULTS = DEFAULT_LENGTH_PARTITION_OPTIONS;
createRoot(document.getElementById('root')!).render(<App />);
