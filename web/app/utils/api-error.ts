import type { FormError } from '@nuxt/ui';
import { FetchError } from 'ofetch';

interface ApiErrorBody {
  statusCode: number;
  error: string;
  message: string;
  fields?: Record<string, string[]>;
}

function getBody(error: unknown): ApiErrorBody | undefined {
  return error instanceof FetchError ? (error.data as ApiErrorBody | undefined) : undefined;
}

export function isUnauthorized(error: unknown): boolean {
  return error instanceof FetchError && error.statusCode === 401;
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof FetchError) {
    return getBody(error)?.message ?? (error.statusCode ? `Request failed with status ${error.statusCode}` : 'Network error');
  }
  return 'Something went wrong';
}

export function getFieldErrors(error: unknown): FormError[] {
  const fields = getBody(error)?.fields ?? {};
  return Object.entries(fields).map(([name, messages]) => ({ name, message: messages.join('. ') }));
}
