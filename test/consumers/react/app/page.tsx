import type { ReactNode } from 'react';

import { Greeting } from './greeting';

export default function Page(): ReactNode {
  return (
    <main>
      <Greeting name="Next" />
    </main>
  );
}
