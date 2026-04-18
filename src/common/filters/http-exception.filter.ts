import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';

interface ErrorPayload {
  ok: false;
  statusCode: number;
  message: string | string[];
  reason?: string;
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const statusCode =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const payload = this.buildPayload(exception, statusCode);
    response.status(statusCode).json(payload);
  }

  private buildPayload(exception: unknown, statusCode: number): ErrorPayload {
    if (exception instanceof HttpException) {
      const response = exception.getResponse();

      if (typeof response === 'string') {
        return {
          ok: false,
          statusCode,
          message: response,
        };
      }

      if (typeof response === 'object' && response !== null) {
        const responseRecord = response as Record<string, unknown>;
        const message =
          typeof responseRecord.message === 'string' || Array.isArray(responseRecord.message)
            ? (responseRecord.message as string | string[])
            : exception.message;
        const reason =
          typeof responseRecord.reason === 'string' ? responseRecord.reason : undefined;

        return {
          ok: false,
          statusCode,
          message,
          ...(reason === undefined ? {} : { reason }),
        };
      }
    }

    return {
      ok: false,
      statusCode,
      message: exception instanceof Error ? exception.message : 'Internal server error',
    };
  }
}
