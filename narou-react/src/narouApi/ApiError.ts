export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
  toString(): string {
    return `${this.name} ${this.status} ${this.message}`;
  }
  /** なろう側がメンテナンス中であることをサーバーが通知している */
  get isMaintenance(): boolean {
    return this.status === 503 && this.message.startsWith('Under Maintenance');
  }
}
