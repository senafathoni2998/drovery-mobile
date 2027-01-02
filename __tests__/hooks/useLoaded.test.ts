import { act, renderHook } from '@testing-library/react-native';
import { useLoaded } from '@/hooks/useLoaded';

/** An answer that comes when the test says so. */
function later<T>() {
  let answer!: (value: T) => void;
  let fail!: (reason: unknown) => void;
  const promise = new Promise<T>((resolve, reject) => {
    answer = resolve;
    fail = reject;
  });
  return { promise, answer, fail };
}

describe('useLoaded', () => {
  it('does not know anything until the first answer is there', async () => {
    const first = later<string[]>();
    const { result } = await renderHook(() => useLoaded(() => first.promise));
    expect(result.current).toMatchObject({ data: undefined, error: null, loading: true });
    await act(async () => first.answer([]));
    // An empty answer is an answer.
    expect(result.current).toMatchObject({ data: [], error: null, loading: false });
  });

  it('says why it failed, and knows nothing', async () => {
    const { result } = await renderHook(() => useLoaded(() => Promise.reject(new Error('No connection'))));
    expect(result.current).toMatchObject({ data: undefined, error: 'No connection', loading: false });
  });

  it('has words of its own for a failure without any', async () => {
    const { result } = await renderHook(() => useLoaded(() => Promise.reject(undefined)));
    expect(result.current.error).toBe('Something went wrong. Please try again.');
  });

  it('keeps what it had when it fails later, and drops the error once it works again', async () => {
    const load = jest.fn().mockResolvedValueOnce('old').mockRejectedValueOnce(new Error('No connection'));
    const { result } = await renderHook(() => useLoaded<string>(load));
    await act(() => result.current.refetch());
    expect(result.current).toMatchObject({ data: 'old', error: 'No connection', loading: false });
    load.mockResolvedValueOnce('new');
    await act(() => result.current.refetch());
    expect(result.current).toMatchObject({ data: 'new', error: null, loading: false });
  });

  it('keeps the error in view while it tries again', async () => {
    const load = jest.fn().mockRejectedValueOnce(new Error('No connection'));
    const { result } = await renderHook(() => useLoaded<string>(load));
    const second = later<string>();
    load.mockReturnValueOnce(second.promise);
    await act(async () => void result.current.refetch());
    expect(result.current).toMatchObject({ error: 'No connection', loading: true });
    await act(async () => second.answer('there'));
    expect(result.current).toMatchObject({ data: 'there', error: null, loading: false });
  });

  describe('when something else is asked for', () => {
    const open = (load: (question: string) => Promise<string>) =>
      renderHook(({ question }: { question: string }) => useLoaded(() => load(question), question), {
        initialProps: { question: 'current' },
      });

    it('loads that, and shows nothing of before in the meantime', async () => {
      const second = later<string>();
      const load = jest.fn((question: string) =>
        question === 'current' ? Promise.resolve('on its way') : second.promise,
      );
      const { result, rerender } = await open(load);
      expect(result.current.data).toBe('on its way');
      await rerender({ question: 'canceled' });
      // Or the deliveries of one tab are shown under another.
      expect(result.current).toMatchObject({ data: undefined, loading: true });
      await act(async () => second.answer('called off'));
      expect(result.current).toMatchObject({ data: 'called off', loading: false });
    });

    it('shows nothing of before when that fails either', async () => {
      const { result, rerender } = await open((question) =>
        question === 'current' ? Promise.resolve('on its way') : Promise.reject(new Error('No connection')),
      );
      await rerender({ question: 'canceled' });
      expect(result.current).toMatchObject({ data: undefined, error: 'No connection', loading: false });
    });

    it('drops an answer to the earlier question that comes in last', async () => {
      const slow = later<string>();
      const { result, rerender } = await open((question) =>
        question === 'current' ? slow.promise : Promise.resolve('called off'),
      );
      await rerender({ question: 'canceled' });
      await act(async () => slow.answer('on its way'));
      expect(result.current).toMatchObject({ data: 'called off', loading: false });
    });

    it('drops a failure of the earlier question as well', async () => {
      const slow = later<string>();
      const { result, rerender } = await open((question) =>
        question === 'current' ? slow.promise : Promise.resolve('called off'),
      );
      await rerender({ question: 'canceled' });
      await act(async () => slow.fail(new Error('Too late')));
      expect(result.current).toMatchObject({ data: 'called off', error: null, loading: false });
    });
  });

  it('asks once for the same thing, however often the screen is drawn', async () => {
    const load = jest.fn().mockResolvedValue('there');
    const { rerender } = await renderHook(() => useLoaded(() => load()));
    await rerender({});
    await rerender({});
    expect(load).toHaveBeenCalledTimes(1);
  });
});
