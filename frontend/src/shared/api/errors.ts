/** An error answer of the API in RFC 9457 form, or a network failure. */
export class ApiError extends Error {
  readonly status: number;
  readonly title: string;

  constructor(status: number, title: string, detail?: string) {
    super(detail ?? title);
    this.name = 'ApiError';
    this.status = status;
    this.title = title;
  }

  get isConflict(): boolean {
    return this.status === 409;
  }
}
