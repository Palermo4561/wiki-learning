export type ModelAvailability = Availability;

export type ProviderErrorCode = 'unsupported' | 'unavailable' | 'cancelled' | 'failed';

export class ProviderError extends Error {
  constructor(
    readonly code: ProviderErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'ProviderError';
  }
}

export interface GenerateOptions {
  signal?: AbortSignal;
  onStatus?: (status: 'checking' | 'starting' | 'generating') => void;
  onDownloadProgress?: (percent: number) => void;
  responseConstraint?: Record<string, unknown>;
}

export interface TextGenerationProvider {
  getAvailability(): Promise<ModelAvailability>;
  generate(prompt: string, options?: GenerateOptions): Promise<string>;
}
