export interface RetryOptions {
  maxRetries?: number;
  initialDelay?: number;
  maxDelay?: number;
  backoffMultiplier?: number;
  retryableErrors?: (error: any) => boolean;
}

const defaultOptions: Required<RetryOptions> = {
  maxRetries: 5,
  initialDelay: 1000,
  maxDelay: 60000,
  backoffMultiplier: 2,
  retryableErrors: (error: any) => {
    // Retry on network errors, timeouts, 429 (rate limit), and 5xx errors
    if (error instanceof TypeError || error.message?.includes('fetch')) {
      return true;
    }
    // Check for HTTP status codes in error message or status property
    const status = error.status || (error.message?.match(/\d{3}/)?.[0] ? parseInt(error.message.match(/\d{3}/)?.[0] || '0', 10) : 0);
    if (status === 429 || (status >= 500 && status < 600)) {
      return true;
    }
    return false;
  },
};

export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const opts = { ...defaultOptions, ...options };
  let delay = opts.initialDelay;
  let lastError: any;

  for (let attempt = 0; attempt <= opts.maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;

      if (attempt === opts.maxRetries) {
        break;
      }

      if (!opts.retryableErrors(error)) {
        throw error;
      }

      const status = error.status || (error.message?.match(/\d{3}/)?.[0] ? parseInt(error.message.match(/\d{3}/)?.[0] || '0', 10) : 0);
      const errorType = status === 429 ? 'rate limit' : status >= 500 ? 'server error' : 'network error';
      
      console.warn(`[Retry] Attempt ${attempt + 1}/${opts.maxRetries} after ${delay}ms (${errorType})`, error.message);
      
      await new Promise(resolve => setTimeout(resolve, delay));
      delay = Math.min(delay * opts.backoffMultiplier, opts.maxDelay);
    }
  }

  throw lastError;
}
