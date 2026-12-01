import type { ReactNode } from 'react';
import { useState } from 'react';

import { Button } from './button.js';

export function Counter(): ReactNode {
  const [count, setCount] = useState(0);
  return (
    <Button
      onPress={() => {
        setCount(count + 1);
      }}
    >
      {count}
    </Button>
  );
}
