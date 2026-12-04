import { expect, it, vi } from 'vitest';
import { EngineLifecycle } from '../../src/engine-lifecycle.js';

it('runs the latest request after an earlier attachment fails', async () => {
  const pass = vi
    .fn<() => Promise<void>>()
    .mockRejectedValueOnce(new Error('old'))
    .mockResolvedValue(undefined);
  const fail = vi.fn();
  const lifecycle = new EngineLifecycle(pass, fail);
  const first = lifecycle.run();
  void lifecycle.run();
  await first;
  expect(pass).toHaveBeenCalledTimes(2);
  expect(fail).not.toHaveBeenCalled();
});

it('reports a failure of the current request once', async () => {
  const fail = vi.fn();
  await new EngineLifecycle(async () => {
    throw new Error('current');
  }, fail).run();
  expect(fail).toHaveBeenCalledTimes(1);
});
