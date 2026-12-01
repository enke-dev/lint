import { html } from 'lit';

export function greeting(name: string) {
  return html` <p>Hello ${name}</p> `;
}
