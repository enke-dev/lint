import { html } from 'lit';

// duplicate id and binding in an inline template
export function card(first: string, second: string) {
  return html`
    <div id="card" .title=${first} .title=${second}></div>
    <div id="card"></div>
  `;
}
