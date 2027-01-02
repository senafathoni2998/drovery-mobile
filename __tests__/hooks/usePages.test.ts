import { act, renderHook } from '@testing-library/react-native';
import { usePages } from '@/hooks/usePages';

type Row = { id: string };
const rows = (from: number, to: number): Row[] =>
  Array.from({ length: to - from + 1 }, (_, i) => ({ id: `d-${from + i}` }));
const ids = (items: Row[]) => items.map((item) => item.id);

/** A server with `count` rows, three to a page. */
const server = (count: number) =>
  jest.fn((page: number) =>
    Promise.resolve({ items: rows(1, count).slice((page - 1) * 3, page * 3), total: count }),
  );

describe('usePages', () => {
  it('adds page after page, until everything is there', async () => {
    const load = server(7);
    const { result } = await renderHook(() => usePages(load, 3));
    expect(ids(result.current.items)).toEqual(['d-1', 'd-2', 'd-3']);
    expect(result.current).toMatchObject({ total: 7, hasMore: true });
    await act(() => result.current.loadMore());
    expect(ids(result.current.items)).toHaveLength(6);
    await act(() => result.current.loadMore());
    expect(ids(result.current.items)).toEqual(ids(rows(1, 7)));
    expect(result.current.hasMore).toBe(false);
    await act(() => result.current.loadMore());
    expect(load).toHaveBeenCalledTimes(3);
  });

  it('asks for a page once, also when the list asks twice', async () => {
    const load = server(9);
    const { result } = await renderHook(() => usePages(load, 3));
    await act(() => Promise.all([result.current.loadMore(), result.current.loadMore()]));
    expect(load).toHaveBeenCalledTimes(2);
    expect(result.current.loadingMore).toBe(false);
  });

  it('shows a row once when something new moved it to the next page', async () => {
    const load = jest
      .fn()
      .mockResolvedValueOnce({ items: rows(2, 4), total: 6 })
      .mockResolvedValueOnce({ items: rows(4, 6), total: 7 })
      .mockResolvedValueOnce({ items: rows(7, 7), total: 7 });
    const { result } = await renderHook(() => usePages(load, 3));
    await act(() => result.current.loadMore());
    expect(ids(result.current.items)).toEqual(ids(rows(2, 6)));
    await act(() => result.current.loadMore());
    expect(load).toHaveBeenLastCalledWith(3);
  });

  it('stops at a page that is not full, whatever the total says', async () => {
    const load = jest
      .fn()
      .mockResolvedValueOnce({ items: rows(1, 3), total: 9 })
      .mockResolvedValueOnce({ items: rows(4, 4), total: 9 });
    const { result } = await renderHook(() => usePages(load, 3));
    await act(() => result.current.loadMore());
    // Otherwise the list waits for more for ever.
    expect(result.current.hasMore).toBe(false);
  });

  it('keeps what is there when a page fails, and can ask for it again', async () => {
    const load = server(6);
    const { result } = await renderHook(() => usePages(load, 3));
    load.mockRejectedValueOnce(new Error('No connection'));
    await act(() => result.current.loadMore());
    expect(result.current).toMatchObject({ moreError: 'No connection', error: null, hasMore: true });
    expect(result.current.items).toHaveLength(3);
    await act(() => result.current.loadMore());
    expect(result.current.moreError).toBeNull();
    expect(ids(result.current.items)).toEqual(ids(rows(1, 6)));
  });

  it('starts again with the first page when it is loaded again', async () => {
    const load = server(6);
    const { result } = await renderHook(() => usePages(load, 3));
    await act(() => result.current.loadMore());
    await act(() => result.current.refetch());
    expect(ids(result.current.items)).toEqual(ids(rows(1, 3)));
    await act(() => result.current.loadMore());
    expect(load).toHaveBeenLastCalledWith(2);
  });

  it('starts again for another question, without the pages of the one before', async () => {
    const load = jest.fn((question: string, page: number) =>
      Promise.resolve({ items: [{ id: `${question}-${page}` }], total: 3 }),
    );
    const { result, rerender } = await renderHook(
      ({ question }: { question: string }) => usePages((page) => load(question, page), 1, question),
      { initialProps: { question: 'current' } },
    );
    await act(() => result.current.loadMore());
    expect(ids(result.current.items)).toEqual(['current-1', 'current-2']);
    await rerender({ question: 'canceled' });
    expect(ids(result.current.items)).toEqual(['canceled-1']);
    await act(() => result.current.loadMore());
    expect(ids(result.current.items)).toEqual(['canceled-1', 'canceled-2']);
  });
});
