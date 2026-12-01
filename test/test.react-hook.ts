import { useState } from 'react';

// conditional hook
export function useToggle(enabled: boolean) {
  if (!enabled) {
    return false;
  }
  const [value] = useState(false);
  return value;
}
