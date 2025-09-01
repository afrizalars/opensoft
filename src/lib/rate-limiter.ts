class RateLimiter {
  private requests: number = 0;
  private windowStart: number = Date.now();
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private queue: Array<{ resolve: Function; reject: Function }> = [];
  private processing: boolean = false;

  constructor(maxRequests: number, windowMs: number) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  private resetWindow(): void {
    const now = Date.now();
    if (now - this.windowStart >= this.windowMs) {
      this.requests = 0;
      this.windowStart = now;
    }
  }

  private async processQueue(): Promise<void> {
    if (this.processing || this.queue.length === 0) {
      return;
    }

    this.processing = true;

    while (this.queue.length > 0) {
      this.resetWindow();

      if (this.requests < this.maxRequests) {
        const { resolve } = this.queue.shift()!;
        this.requests++;
        resolve();
      } else {
        // Wait until the next window
        const waitTime = this.windowMs - (Date.now() - this.windowStart);
        await new Promise(resolve => setTimeout(resolve, waitTime));
      }
    }

    this.processing = false;
  }

  async acquire(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.queue.push({ resolve, reject });
      this.processQueue();
    });
  }

  async withRateLimit<T>(fn: () => Promise<T>): Promise<T> {
    await this.acquire();
    return fn();
  }
}

// Anthropic rate limits: 20,000 input tokens per minute
// Conservative approach: limit to 15 requests per minute to stay well under token limits
export const anthropicRateLimiter = new RateLimiter(15, 60 * 1000);

export async function withAnthropicRateLimit<T>(fn: () => Promise<T>): Promise<T> {
  return anthropicRateLimiter.withRateLimit(fn);
}