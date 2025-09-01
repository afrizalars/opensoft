import { anthropic } from "@ai-sdk/anthropic";
import { withAnthropicRateLimit } from "./rate-limiter";

export const ANTHROPIC_MODEL = anthropic("claude-4-sonnet-20250514");

// Wrapper for rate-limited Anthropic API calls
export async function callAnthropicWithRateLimit<T>(
  apiCall: () => Promise<T>,
  retries: number = 3
): Promise<T> {
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      return await withAnthropicRateLimit(apiCall);
    } catch (error: any) {
      lastError = error;
      
      // Check if it's a rate limit error
      if (error.statusCode === 429 || error.message?.includes('rate limit')) {
        const delay = Math.pow(2, attempt) * 1000; // Exponential backoff
        console.warn(`Rate limit hit, retrying in ${delay}ms (attempt ${attempt + 1}/${retries})`);
        
        if (attempt < retries - 1) {
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }
      }
      
      // If it's not a rate limit error, don't retry
      throw error;
    }
  }
  
  throw lastError || new Error('Max retries exceeded');
}