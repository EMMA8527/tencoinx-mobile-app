/** The server answered with something that is not what was asked for: whether it did the work is not known. */
export class UnreadableAnswerError extends Error {
  /** Read by `requestOutcome` as an unknown outcome, never a refusal. */
  readonly status = 502;
  constructor() {
    super('The answer could not be read');
    this.name = 'UnreadableAnswerError';
  }
}

/** The `data` of an API answer, still to be checked by a parser. */
export function dataOf(answer: unknown): unknown {
  return typeof answer === 'object' && answer !== null && 'data' in answer ? answer.data : undefined;
}
