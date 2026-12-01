import { answer } from './test.answer';

export const lazyAnswer = () => import('./test.answer.js');

export { answer };
