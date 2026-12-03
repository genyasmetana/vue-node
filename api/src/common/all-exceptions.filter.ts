import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Response } from 'express';
import { STATUS_CODES } from 'node:http';
import type { FieldErrors } from './validation.js';

export interface ApiErrorBody {
  statusCode: number;
  error: string;
  message: string;
  fields?: FieldErrors;
}

interface HttpExceptionResponse {
  message?: string | string[];
  fields?: FieldErrors;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();
    const body = this.toBody(exception);
    res.status(body.statusCode).json(body);
  }

  private toBody(exception: unknown): ApiErrorBody {
    if (!(exception instanceof HttpException)) {
      this.logger.error(exception instanceof Error ? exception.stack : exception);
      return {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        error: STATUS_CODES[HttpStatus.INTERNAL_SERVER_ERROR] ?? 'Error',
        message: 'Internal server error',
      };
    }

    const statusCode = exception.getStatus();
    const response = exception.getResponse();
    const details: HttpExceptionResponse = typeof response === 'string' ? { message: response } : response;
    const message = Array.isArray(details.message) ? details.message.join('. ') : details.message;

    return {
      statusCode,
      error: STATUS_CODES[statusCode] ?? 'Error',
      message: message ?? exception.message,
      ...(details.fields && { fields: details.fields }),
    };
  }
}
