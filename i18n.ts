import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import uk from './locales/uk.json';
import en from './locales/en.json';

const i18n = createInstance();

export const initI18n = async (language: string) => {
  await i18n.use(initReactI18next).init({
    lng: language,
    fallbackLng: 'uk',
    resources: {
      uk: { translation: uk },
      en: { translation: en },
    },
    interpolation: {
      escapeValue: false,
    },
  });
};

export default i18n;
