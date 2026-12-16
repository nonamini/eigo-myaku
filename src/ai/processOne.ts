import { generateJson } from './gemini';
import { buildProcessOnePrompt } from './prompts';
import { PROCESS_ONE_SCHEMA, parseProcessOne, type Direction, type ProcessOneResult } from './schemas';

export interface ProcessOneInput {
  apiKey: string;
  model: string;
  original: string;
  direction: Direction;
  userTranslation: string;
  fetchImpl?: typeof fetch;
}

export async function processOne(input: ProcessOneInput): Promise<ProcessOneResult> {
  const json = await generateJson({
    apiKey: input.apiKey,
    model: input.model,
    prompt: buildProcessOnePrompt(input.original, input.direction, input.userTranslation),
    schema: PROCESS_ONE_SCHEMA,
    fetchImpl: input.fetchImpl,
  });
  const result = parseProcessOne(json);
  // No user translation -> no verdict / upgrade, regardless of what the model returned.
  return input.userTranslation.trim() === '' ? { ...result, meaningVerdict: null, upgradeSuggestion: null } : result;
}
