import { draftOf, draftParams, isComplete, readDraft, type Draft } from '@/features/delivery/utils/draft';

const DRAFT: Draft = {
  from: 'Jl. Sudirman No. 5',
  to: 'Jl. Gatot Subroto No. 12',
  receiver: 'Budi',
  receiverPhone: '0812 3456 7890',
  packages: 'Papers',
  packageSize: 'Medium',
  packageWeight: '1,2',
  packageTypes: ['document', 'fragile'],
  pickupDate: '2026-03-16',
  pickupTime: '09:30',
};

describe('a draft order', () => {
  it('comes out of the route params as it went in', () => {
    expect(readDraft(draftParams(DRAFT))).toEqual({ ...DRAFT, packageTypes: ['document', 'fragile'] });
  });

  it.each([
    ['nothing', undefined],
    ['no JSON', '{"a":'],
    ['no list', '"document"'],
    ['things that are not types', '["rocket", 7, null]'],
  ])('has no package types when a link has %s for them', (_, packageTypes) => {
    expect(readDraft({ packageTypes })).toMatchObject({ packageTypes: [], from: '' });
  });

  it('is complete without a time, which means as soon as possible', () => {
    expect(isComplete({ ...DRAFT, pickupDate: '', pickupTime: '' })).toBe(true);
    for (const missing of ['from', 'to', 'receiver', 'packages', 'packageSize', 'packageWeight'] as const)
      expect(isComplete({ ...DRAFT, [missing]: '' })).toBe(false);
    expect(isComplete({ ...DRAFT, packageTypes: [] })).toBe(false);
    expect(isComplete({ ...DRAFT, receiverPhone: '' })).toBe(true);
  });

  it('is made of an earlier delivery, for now and not for its time', () => {
    const delivery = {
      fromAddress: DRAFT.from,
      toAddress: DRAFT.to,
      receiver: 'Budi',
      receiverPhone: '0812 3456 7890',
      packages: 'Papers',
      packageSize: 'Medium',
      packageWeight: 1.2,
      packageTypes: ['document'],
      pickupDate: '2025-01-01',
      pickupTime: '08:00',
    };
    expect(draftOf(delivery)).toEqual({
      ...DRAFT,
      packageWeight: '1.2',
      packageTypes: ['document'],
      pickupDate: '',
      pickupTime: '',
    });
  });
});
