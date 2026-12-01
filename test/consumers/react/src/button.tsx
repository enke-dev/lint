import type { ReactNode } from 'react';

export interface ButtonProps {
  readonly children: ReactNode;
  readonly onPress: () => void;
}

export function Button({ children, onPress }: ButtonProps): ReactNode {
  return (
    <button type="button" onClick={onPress}>
      {children}
    </button>
  );
}
