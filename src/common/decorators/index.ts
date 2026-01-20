import { Transform } from 'class-transformer';

export function ToNumber(options: { isFloat?: boolean; min?: number } = {}) {
  return Transform(({ value }) => {
    if (value == null) return undefined;
    const num = options.isFloat ? parseFloat(value) : parseInt(value, 10);
    if (isNaN(num)) return undefined;
    if (options.min !== undefined && num < options.min) return undefined;
    return num;
  });
}
