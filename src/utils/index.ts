export function getTimeInt(): number {
  return Math.floor(new Date().getTime() / 1000);
}

export * from './preciseMath';
