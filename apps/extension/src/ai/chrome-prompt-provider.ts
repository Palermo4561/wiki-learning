import { ProviderError, type GenerateOptions, type TextGenerationProvider } from './provider';

const modelOptions = {
  expectedInputs: [{ type: 'text' as const, languages: ['en'] }],
  expectedOutputs: [{ type: 'text' as const, languages: ['en'] }],
};

function getLanguageModel(): typeof LanguageModel {
  if (typeof LanguageModel === 'undefined') {
    throw new ProviderError(
      'unsupported',
      'Prompt API is not available in this Chrome context.',
    );
  }
  return LanguageModel;
}

function asProviderError(error: unknown, signal?: AbortSignal): ProviderError {
  if (signal?.aborted) {
    return new ProviderError('cancelled', 'Generation was cancelled.');
  }
  if (error instanceof ProviderError) return error;

  const message = error instanceof Error ? error.message : 'Unknown error';
  return new ProviderError('failed', `Prompt API error: ${message}`);
}

export class ChromePromptProvider implements TextGenerationProvider {
  async getAvailability() {
    try {
      return await getLanguageModel().availability(modelOptions);
    } catch (error) {
      throw asProviderError(error);
    }
  }

  async generate(prompt: string, options: GenerateOptions = {}) {
    const { signal, onStatus, onDownloadProgress } = options;
    let session: LanguageModel | undefined;

    try {
      onStatus?.('checking');
      const model = getLanguageModel();
      const availability = await model.availability(modelOptions);
      if (availability === 'unavailable') {
        throw new ProviderError(
          'unavailable',
          'The on-device model is unavailable on this device or Chrome version.',
        );
      }
      if (signal?.aborted) throw new ProviderError('cancelled', 'Generation was cancelled.');

      onStatus?.('starting');
      session = await model.create({
        ...modelOptions,
        signal,
        monitor(monitor) {
          monitor.addEventListener('downloadprogress', (event) => {
            onDownloadProgress?.(Math.round(event.loaded * 100));
          });
        },
      });

      onStatus?.('generating');
      return await session.prompt(prompt, {
        signal,
        responseConstraint: options.responseConstraint,
      });
    } catch (error) {
      throw asProviderError(error, signal);
    } finally {
      session?.destroy();
    }
  }
}

export const chromePromptProvider = new ChromePromptProvider();
