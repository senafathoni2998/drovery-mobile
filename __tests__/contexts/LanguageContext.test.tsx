import React from 'react';
import { Text } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import { LanguageProvider, useLanguage } from '@/contexts/LanguageContext';
import { currentLanguage, setLanguage, t } from '@/i18n';

const saved = SecureStore.getItemAsync as jest.Mock;
const save = SecureStore.setItemAsync as jest.Mock;
const phone = jest.spyOn(Intl, 'DateTimeFormat');
const phoneIs = (locale: string) =>
  phone.mockImplementation(() => ({ resolvedOptions: () => ({ locale }) }) as never);

const drawn = jest.fn();
function Screen() {
  const { choose } = useLanguage();
  React.useEffect(() => drawn(), []);
  return <Text onPress={() => choose('id')}>{t('Home')}</Text>;
}
const chooseIndonesian = () => fireEvent.press(screen.getByText('Home'));
const start = async () => {
  await render(
    <LanguageProvider>
      <Screen />
    </LanguageProvider>,
  );
  await act(async () => undefined);
};

beforeEach(() => {
  jest.clearAllMocks();
  saved.mockResolvedValue(null);
  save.mockResolvedValue(undefined);
  phoneIs('en-US');
});
afterEach(() => setLanguage('en'));
afterAll(() => phone.mockRestore());

describe('LanguageProvider', () => {
  it.each([
    ['id-ID', 'Beranda'],
    ['in-ID', 'Beranda'],
    ['en-GB', 'Home'],
    ['de-DE', 'Home'],
  ])('starts a phone in %s with "%s"', async (locale, text) => {
    phoneIs(locale);
    await start();
    expect(screen.getByText(text)).toBeOnTheScreen();
  });

  it('goes by what was chosen in the app, and not by the phone', async () => {
    phoneIs('id-ID');
    saved.mockResolvedValue('en');
    await start();
    expect(screen.getByText('Home')).toBeOnTheScreen();
  });

  it.each([
    ['cannot be read', () => saved.mockRejectedValue(new Error('locked'))],
    ['is not a language of the app', () => saved.mockResolvedValue('klingon')],
  ])('goes by the phone when what was chosen %s', async (_why, prepare) => {
    prepare();
    phoneIs('id-ID');
    await start();
    expect(screen.getByText('Beranda')).toBeOnTheScreen();
  });

  it('draws everything again in the chosen language, and remembers it', async () => {
    await start();
    expect(drawn).toHaveBeenCalledTimes(1);
    await chooseIndonesian();

    expect(screen.getByText('Beranda')).toBeOnTheScreen();
    expect(currentLanguage()).toBe('id');
    expect(drawn).toHaveBeenCalledTimes(2); // from the start: a text that stayed would stay English
    expect(save).toHaveBeenCalledWith('drovery_language', 'id');
  });

  it('speaks it also when that could not be written down', async () => {
    save.mockRejectedValue(new Error('full'));
    await start();
    await chooseIndonesian();
    expect(screen.getByText('Beranda')).toBeOnTheScreen();
  });
});
