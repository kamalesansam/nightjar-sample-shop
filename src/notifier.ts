export type Send = (messages: string[]) => Promise<void>;

export class Notifier {
  #send: Send;
  #delayMs: number;
  #pending: string[] = [];
  #timer: NodeJS.Timeout | undefined;
  #sending: Promise<void> = Promise.resolve();

  constructor(send: Send, delayMs: number) {
    this.#send = send;
    this.#delayMs = delayMs;
  }

  notify(message: string): void {
    this.#pending.push(message);
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => void this.flush(), this.#delayMs);
  }

  flush(): Promise<void> {
    clearTimeout(this.#timer);
    if (this.#pending.length > 0) {
      const batch = this.#pending.splice(0);
      this.#sending = this.#sending
        .then(() => this.#send(batch))
        .catch((error: unknown) => console.error('Notification failed', error));
    }
    return this.#sending;
  }
}
