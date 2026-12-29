const seed = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. ';

export function exactLorem(length: number): string {
  const size = Math.max(1, Math.trunc(length));
  return seed.repeat(Math.ceil(size / seed.length)).slice(0, size);
}
