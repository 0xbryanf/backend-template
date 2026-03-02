export class HttpException extends Error {
  public readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'HttpException';
    Error.captureStackTrace(this, this.constructor);
  }
}
