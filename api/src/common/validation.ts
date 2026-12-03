import { BadRequestException, ValidationPipe, type ValidationError } from '@nestjs/common';

export type FieldErrors = Record<string, string[]>;

function collectFieldErrors(errors: ValidationError[], parentPath = '', result: FieldErrors = {}): FieldErrors {
  for (const error of errors) {
    const path = parentPath ? `${parentPath}.${error.property}` : error.property;
    if (error.constraints) {
      result[path] = Object.values(error.constraints);
    }
    if (error.children?.length) {
      collectFieldErrors(error.children, path, result);
    }
  }
  return result;
}

export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    exceptionFactory: (errors) =>
      new BadRequestException({ message: 'Validation failed', fields: collectFieldErrors(errors) }),
  });
}
