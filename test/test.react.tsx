import { useEffect, useState } from 'react';

import { Button } from './test.react-button.jsx';

export function Counter({ start, items }: { start: number; items: string[] }) {
  const [count, setCount] = useState(start);

  // conditional hook
  if (count > 10) {
    useEffect(() => {
      setCount(0);
    }, []);
  }

  // click handler without keyboard support on a static element, image without alt text,
  // list items without key, number leaking into the markup when zero
  return (
    <div onClick={() => setCount(count + 1)}>
      <img src="/logo.png" />
      <Button />
      <ul>
        {items.map(item => (
          <li>{item}</li>
        ))}
      </ul>
      {count && <span>{count}</span>}
    </div>
  );
}
