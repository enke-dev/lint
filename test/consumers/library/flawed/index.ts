// missing extension and node protocol, floating promise (type-checked only)
import { join } from 'path';

import { answer } from '../src/answer';

export function logAnswer(): void {
  Promise.resolve(join(String(answer)));
}
