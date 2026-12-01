// script extension, plain image element
import { Greeting } from '../app/greeting.js';

export function Logo() {
  return (
    <header>
      <Greeting name="Next" />
      <img src="/logo.png" alt="Logo" />
    </header>
  );
}
