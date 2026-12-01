import { answer } from './test.answer';

export const lazyAnswer = () => import('./test.answer.js');
export const lazyAnswerWithout = () => import('./test.answer');

export { answer };
