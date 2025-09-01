import { SYSTEM_MESSAGE } from "@/lib/system";
import { rateLimitedClaudeSonnet } from "@/lib/rate-limited-model";
import { Agent } from "@mastra/core/agent";
import { Memory } from "@mastra/memory";
import { PostgresStore, PgVector } from "@mastra/pg";
import { todoTool } from "@/tools/todo-tool";

// Singleton instances to prevent duplicate database connections
let memoryInstance: Memory | null = null;
let builderAgentInstance: Agent | null = null;

function createMemory(): Memory {
  if (!memoryInstance) {
    memoryInstance = new Memory({
      options: {
        lastMessages: 1000,
        semanticRecall: false,
        threads: {
          generateTitle: true,
        },
      },
      vector: new PgVector({
        connectionString: process.env.DATABASE_URL!,
      }),
      storage: new PostgresStore({
        connectionString: process.env.DATABASE_URL!,
      }),
      processors: [],
    });
  }
  return memoryInstance;
}

function createBuilderAgent(): Agent {
  if (!builderAgentInstance) {
    builderAgentInstance = new Agent({
      name: "BuilderAgent",
      model: rateLimitedClaudeSonnet,
      instructions: SYSTEM_MESSAGE,
      memory: createMemory(),
      tools: {
        update_todo_list: todoTool,
      },
    });
  }
  return builderAgentInstance;
}

// Export singleton instances
export const memory = createMemory();
export const builderAgent = createBuilderAgent();
