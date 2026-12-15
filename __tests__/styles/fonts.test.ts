import { font, fontFamilyFor, fonts, setFigtreeAvailable } from '@/styles/fonts';

describe('fontFamilyFor', () => {
  it('uses the regular file when no weight is given', () => {
    expect(fontFamilyFor(undefined)).toBe('Figtree_400Regular');
    expect(fontFamilyFor('normal')).toBe('Figtree_400Regular');
  });

  it('rounds weights lighter than 400 up to regular, the lightest file that ships', () => {
    expect(fontFamilyFor('300')).toBe('Figtree_400Regular');
    expect(fontFamilyFor('100')).toBe('Figtree_400Regular');
  });

  it('maps each shipped weight to its own file', () => {
    expect(fontFamilyFor('400')).toBe('Figtree_400Regular');
    expect(fontFamilyFor('500')).toBe('Figtree_500Medium');
    expect(fontFamilyFor('600')).toBe('Figtree_600SemiBold');
    expect(fontFamilyFor('700')).toBe('Figtree_700Bold');
    expect(fontFamilyFor('800')).toBe('Figtree_800ExtraBold');
  });

  it('accepts numeric weights and the "bold" keyword', () => {
    expect(fontFamilyFor(600)).toBe('Figtree_600SemiBold');
    expect(fontFamilyFor('bold')).toBe('Figtree_700Bold');
  });

  it('rounds 900 down to extrabold, the heaviest file that ships', () => {
    expect(fontFamilyFor('900')).toBe('Figtree_800ExtraBold');
  });

  it("understands React Native's named weights", () => {
    expect(fontFamilyFor('light')).toBe('Figtree_400Regular');
    expect(fontFamilyFor('medium')).toBe('Figtree_500Medium');
    expect(fontFamilyFor('semibold')).toBe('Figtree_600SemiBold');
    expect(fontFamilyFor('heavy')).toBe('Figtree_800ExtraBold');
    expect(fontFamilyFor('black')).toBe('Figtree_800ExtraBold');
  });

  it('falls back to regular for a value it does not know', () => {
    expect(fontFamilyFor('banana')).toBe('Figtree_400Regular');
  });
});

describe('font', () => {
  it('returns the family and neutralises fontWeight so Android does not fake-bold a bold file', () => {
    expect(font('700')).toEqual({ fontFamily: 'Figtree_700Bold', fontWeight: 'normal' });
    expect(font()).toEqual({ fontFamily: 'Figtree_400Regular', fontWeight: 'normal' });
  });
});

describe('fonts', () => {
  it('names the five weights the design uses', () => {
    expect(fonts).toEqual({
      regular: 'Figtree_400Regular',
      medium: 'Figtree_500Medium',
      semibold: 'Figtree_600SemiBold',
      bold: 'Figtree_700Bold',
      extrabold: 'Figtree_800ExtraBold',
    });
  });
});

describe('when the Figtree files could not be loaded', () => {
  afterEach(() => setFigtreeAvailable(true));

  it('hands the weight back to the system font instead of naming a family that is not there', () => {
    setFigtreeAvailable(false);
    expect(font('700')).toEqual({ fontWeight: '700' });
    expect(font(600)).toEqual({ fontWeight: 600 });
  });

  it('adds nothing when there is no weight to keep', () => {
    setFigtreeAvailable(false);
    expect(font()).toEqual({});
  });

  it('goes back to the files once they are available again', () => {
    setFigtreeAvailable(false);
    setFigtreeAvailable(true);
    expect(font('700')).toEqual({ fontFamily: 'Figtree_700Bold', fontWeight: 'normal' });
  });
});
