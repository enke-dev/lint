// A Playwright fixture: its `use` callback is no React hook.
interface Fixtures {
  greeting: string;
}

type Fixture<T> = (args: object, use: (value: T) => Promise<void>) => Promise<void>;

export const fixtures: { [K in keyof Fixtures]: Fixture<Fixtures[K]> } = {
  greeting: async (_args, use) => {
    await use('hello');
  },
};
