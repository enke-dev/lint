import type { ReactNode } from 'react';

export function Greeting({ name }: { readonly name: string }): ReactNode {
  return <h1>Hello {name}</h1>;
}
