// missing extension, conditional hook, image without alt text, list items without key,
// number leaking into the markup (type-checked only)
import { useState } from 'react';

import { Button } from '../src/button';

export function List({ items }: { items: string[] }) {
  if (items.length > 0) {
    useState(0);
  }
  return (
    <Button onPress={() => {}}>
      <img src="/logo.png" />
      {items.map(item => (
        <span>{item}</span>
      ))}
      {items.length && <span>{items.length}</span>}
    </Button>
  );
}
