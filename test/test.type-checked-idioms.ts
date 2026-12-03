function log(message: string): void {
  process.stdout.write(message);
}

const count = 3;
const done = false;
const missing = process.env.MISSING;

// allowed: numbers and booleans in templates, void returned by an arrow shorthand
export const label = `${count} items`;
export const key = `item-${done}`;
export const onClick = () => log(label);

// flagged: nullish values in templates, void within another expression
export const broken = `${missing} items`;
export const confusing = () => [log(label)];
