import { parseWeight } from '@/features/delivery/utils/weight';

describe('parseWeight', () => {
  // An Indonesian number pad has a comma where an English one has a point.
  it.each([
    ['1,5', 1.5],
    ['0,5', 0.5],
    ['1.5', 1.5],
    ['3', 3],
    [' 2,25 ', 2.25],
    [',5', 0.5],
  ])('reads %j as %d', (typed, kg) => {
    expect(parseWeight(typed)).toBe(kg);
  });

  it('reads a number that is still being typed', () => {
    expect(parseWeight('1,')).toBe(1);
  });

  it.each(['', ',', 'abc', '1,5,2', '1.234,5', '1 kg', '-1', '1e3'])('refuses %j instead of guessing', (typed) => {
    expect(parseWeight(typed)).toBeNull();
  });
});
