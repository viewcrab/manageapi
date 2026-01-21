import { Transform } from 'class-transformer';
import { ValueTransformer } from 'typeorm'

export function ToNumber(options: { isFloat?: boolean; min?: number } = {}) {
  return Transform(({ value }) => {
    if (value == null) return undefined;
    const num = options.isFloat ? parseFloat(value) : parseInt(value, 10);
    if (isNaN(num)) return undefined;
    if (options.min !== undefined && num < options.min) return undefined;
    return num;
  });
}

export class ArrayToStringTransformer implements ValueTransformer {
  to(entityValue: string[]): string {
    if (!entityValue) return '[]';
    return JSON.stringify(entityValue);
  }

  from(databaseValue: string): string[] {
    if (!databaseValue) return [];
    try {
      return JSON.parse(databaseValue);
    } catch (e) {
      return []; // 容错处理
    }
  }
}