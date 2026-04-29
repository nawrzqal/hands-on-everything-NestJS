import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { map, type Observable } from 'rxjs';

type SerializableValue =
  | null
  | boolean
  | number
  | string
  | Date
  | Record<string, unknown>
  | SerializableValue[];

const PRISMA_ENUM_VALUES = new Set([
  'CLERK',
  'ADMIN',
  'ACTIVE',
  'INACTIVE',
  'MAIN',
  'EMPLOYEE',
  'BUY',
  'SELL',
  'PENDING',
  'APPROVED',
  'CANCELLED',
]);

@Injectable()
export class SerializeInterceptor implements NestInterceptor {
  intercept(
    _context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    return next
      .handle()
      .pipe(
        map((value: unknown) => this.serialize(value as SerializableValue)),
      );
  }

  private serialize(value: SerializableValue): unknown {
    if (value === null || value === undefined) {
      return value;
    }

    if (value instanceof Date) {
      return value.getTime();
    }

    if (Array.isArray(value)) {
      return value.map((item) => this.serialize(item));
    }

    if (typeof value === 'string') {
      return PRISMA_ENUM_VALUES.has(value) ? value.toLowerCase() : value;
    }

    if (typeof value !== 'object') {
      return value;
    }

    if (this.isDecimalLike(value)) {
      return value.toNumber();
    }

    return Object.entries(value).reduce<Record<string, unknown>>(
      (accumulator, [key, nested]) => {
        if (key === 'password' || key === 'passwordHash') {
          return accumulator;
        }

        accumulator[key] = this.serialize(nested as SerializableValue);
        return accumulator;
      },
      {},
    );
  }

  private isDecimalLike(value: object): value is { toNumber(): number } {
    const candidate = value as {
      constructor?: { name?: string };
      toNumber?: () => number;
    };
    return (
      candidate.constructor?.name === 'Decimal' &&
      typeof candidate.toNumber === 'function'
    );
  }
}
