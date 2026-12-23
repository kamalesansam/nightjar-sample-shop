import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Notifier } from '../src/notifier.ts';

const compress = promisify(gzip);

function recorder() {
  const batches: string[][] = [];
  const send = async (messages: string[]) => {
    batches.push(messages);
  };
  return { batches, send };
}

describe('notifier', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('waits for a quiet spell before sending', async () => {
    vi.useFakeTimers();
    const { batches, send } = recorder();
    const notifier = new Notifier(send, 100);
    notifier.notify('one');
    await vi.advanceTimersByTimeAsync(99);
    expect(batches).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    expect(batches).toEqual([['one']]);
  });

  it('restarts the wait on every new message', async () => {
    vi.useFakeTimers();
    const { batches, send } = recorder();
    const notifier = new Notifier(send, 100);
    notifier.notify('one');
    await vi.advanceTimersByTimeAsync(60);
    notifier.notify('two');
    await vi.advanceTimersByTimeAsync(60);
    expect(batches).toEqual([]);
    await vi.advanceTimersByTimeAsync(40);
    expect(batches).toEqual([['one', 'two']]);
  });

  it('sends at once when flushed', async () => {
    const { batches, send } = recorder();
    const notifier = new Notifier(send, 60_000);
    notifier.notify('one');
    await notifier.flush();
    expect(batches).toEqual([['one']]);
  });

  it('sends nothing when there is nothing to say', async () => {
    const { batches, send } = recorder();
    await new Notifier(send, 10).flush();
    expect(batches).toEqual([]);
  });

  it('delivers a burst of messages as one batch', async () => {
    vi.useFakeTimers();
    const sizes: number[] = [];
    const { promise: delivered, resolve } = Promise.withResolvers<void>();
    const notifier = new Notifier(async (messages) => {
      await compress(messages.join('\n'));
      sizes.push(messages.length);
      resolve();
    }, 20);
    for (let i = 0; i < 20_000; i += 1) {
      notifier.notify(`NJ-${i}: ₹${(i * 7.31).toFixed(2)} on 2026-12-28`);
    }
    await vi.advanceTimersByTimeAsync(20);
    await delivered;
    await notifier.flush();
    expect(sizes).toEqual([20_000]);
  });
});
