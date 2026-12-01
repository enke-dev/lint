import { expect, test } from 'bun:test';

import { answer } from '../src/answer.js';

test('answer', () => {
  expect(answer).toBe(42);
});
