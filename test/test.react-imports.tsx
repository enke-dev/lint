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

// files of packages, whose exports maps need them as they are
export const packageFiles = [
  () => import('@html-eslint/eslint-plugin/lib/index.js'),
  () => import('eslint-plugin-n/lib/index.js'),
];
