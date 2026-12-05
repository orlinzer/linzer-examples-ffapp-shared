import createClient, { type ClientOptions } from 'openapi-fetch';
import { ProblemDetailsSchema, type ProblemDetails } from '@ffapp/contracts';
import type { paths } from './schema';

export type { paths };

export class ApiProblemError extends Error {
  public readonly problem: ProblemDetails;

  constructor(problem: ProblemDetails) {
    super(`${problem.title} (${problem.status}): ${problem.detail}`);
    this.name = 'ApiProblemError';
    this.problem = problem;
  }
}

export function parseProblemDetails(raw: unknown): ProblemDetails | null {
  const parsed = ProblemDetailsSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

export function createFfappClient(options: ClientOptions) {
  return createClient<paths>(options);
}
