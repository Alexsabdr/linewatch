import type { z } from 'zod';
import { apiBase } from '@/shared/config/env';
import { ApiError } from './errors';

type Query = Record<string, string | number | readonly string[] | undefined>;

export function buildUrl(path: string, query?: Query): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === '') continue;
    if (Array.isArray(value)) value.forEach((v) => params.append(key, v));
    else params.append(key, String(value));
  }
  const qs = params.toString();
  return `${apiBase}${path}${qs ? `?${qs}` : ''}`;
}

export async function request<T>(
  schema: z.ZodType<T>,
  path: string,
  init: RequestInit & { query?: Query } = {},
): Promise<T> {
  const { query, ...options } = init;
  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      ...options,
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...options.headers },
    });
  } catch {
    throw new ApiError(0, 'Сервер недоступен', 'Проверьте подключение к сети');
  }
  if (!response.ok) {
    const problem = (await response.json().catch(() => ({}))) as { title?: string; detail?: string };
    throw new ApiError(response.status, problem.title ?? response.statusText, problem.detail);
  }
  return schema.parse(await response.json());
}
