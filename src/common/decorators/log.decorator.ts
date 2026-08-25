// src/common/decorators/log.decorator.ts
import { Logger } from '@nestjs/common';

/**
 * 方法级操作日志装饰器：记录方法开始/完成/失败，可选业务描述。
 * 用法：
 *   @Log('创建流程')
 *   createFlow(...) { ... }
 *
 * 仅输出日志，不改变业务行为（不捕获、不吞错，异常原样抛出）。
 */
export const Log = (description?: string) => {
  return (
    target: object,
    propertyKey: string | symbol,
    descriptor: PropertyDescriptor,
  ) => {
    const original = descriptor.value;
    const logger = new Logger(target.constructor.name);
    const label = `${String(propertyKey)}${
      description ? `(${description})` : ''
    }`;

    descriptor.value = function (this: unknown, ...args: unknown[]) {
      logger.log(`▶ ${label}`);
      try {
        const result = original.apply(this, args);
        if (result && typeof (result as Promise<unknown>).then === 'function') {
          return (result as Promise<unknown>).then(
            (data) => {
              logger.log(`✔ ${label} 完成`);
              return data;
            },
            (error: unknown) => {
              logger.warn(
                `✘ ${label} 失败: ${error instanceof Error ? error.message : String(error)}`,
              );
              throw error;
            },
          );
        }
        logger.log(`✔ ${label} 完成`);
        return result;
      } catch (error) {
        logger.warn(
          `✘ ${label} 失败: ${error instanceof Error ? error.message : String(error)}`,
        );
        throw error;
      }
    };
    return descriptor;
  };
};
