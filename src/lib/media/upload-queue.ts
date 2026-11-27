export type UploadItemStatus =
  | 'queued'
  | 'compressing'
  | 'uploading'
  | 'done'
  | 'error';

export type QueueResult<R> =
  | { status: 'fulfilled'; value: R }
  | { status: 'rejected'; reason: unknown };

export interface QueueItemBase {
  id: string;
  status: UploadItemStatus;
}

/**
 * Returns only items in 'error' status so retries never re-process completed items.
 */
export function getRetryableItems<T extends QueueItemBase>(items: T[]): T[] {
  return items.filter((item) => item.status === 'error');
}

/**
 * Runs an async worker across items with a strict maximum concurrency cap,
 * preserving result order and allowing partial failures without aborting peers.
 */
export async function runConcurrentQueue<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<Array<QueueResult<R>>> {
  if (items.length === 0) {
    return [];
  }

  const normalizedConcurrency = Math.max(
    1,
    Math.min(Math.floor(concurrency) || 1, items.length)
  );
  const results: Array<QueueResult<R>> = new Array(items.length);
  let nextIndex = 0;

  async function runWorker(): Promise<void> {
    while (true) {
      const currentIndex = nextIndex;
      nextIndex += 1;

      if (currentIndex >= items.length) {
        return;
      }

      try {
        const value = await worker(items[currentIndex], currentIndex);
        results[currentIndex] = { status: 'fulfilled', value };
      } catch (reason) {
        results[currentIndex] = { status: 'rejected', reason };
      }
    }
  }

  await Promise.all(
    Array.from({ length: normalizedConcurrency }, () => runWorker())
  );

  return results;
}
