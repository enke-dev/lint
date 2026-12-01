import { answer } from './answer.js';

export const double = answer * 2;

export async function lazyAnswer(): Promise<number> {
  const module = await import('./answer.js');
  return module.answer;
}
