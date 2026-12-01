import { Button as A } from './test.react-button';
import { Button as B } from './test.react-button.js';
import { Button as C } from './test.react-button.jsx';
import { Button as D } from './test.react-button.tsx';

export const buttons = [A, B, C, D];

export const lazyButtons = [
  () => import('./test.react-button'),
  () => import('./test.react-button.js'),
  () => import('./test.react-button.jsx'),
  () => import('./test.react-button.tsx'),
];
