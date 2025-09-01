import { anthropic } from "@ai-sdk/anthropic";
import { withAnthropicRateLimit } from "./rate-limiter";

// Create a rate-limited wrapper for the Anthropic model
function createRateLimitedModel(modelName: string) {
  const baseModel = anthropic(modelName);
  
  return new Proxy(baseModel, {
    get(target, prop, receiver) {
      const original = Reflect.get(target, prop, receiver);
      
      if (typeof original === 'function') {
        return async function (...args: any[]) {
          return withAnthropicRateLimit(() => original.apply(target, args));
        };
      }
      
      return original;
    }
  });
}

// Export rate-limited models
export const rateLimitedClaudeSonnet = createRateLimitedModel("claude-3-7-sonnet-20250219");
export const rateLimitedClaude4Sonnet = createRateLimitedModel("claude-4-sonnet-20250514");