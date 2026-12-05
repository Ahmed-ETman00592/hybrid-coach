import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { Language } from '../domain/types';
import ar from './ar.json';
import en from './en.json';

export function applyDocumentDirection(lang: Language): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.lang = lang;
  root.dir = lang === 'ar' ? 'rtl' : 'ltr';
}

const initialLang: Language =
  typeof window !== 'undefined' &&
  window.localStorage.getItem('hc_lang') === 'en'
    ? 'en'
    : 'ar';

applyDocumentDirection(initialLang);

void i18n.use(initReactI18next).init({
  resources: {
    ar: { translation: ar },
    en: { translation: en },
  },
  lng: initialLang,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export function changeAppLanguage(lang: Language): void {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem('hc_lang', lang);
  }
  applyDocumentDirection(lang);
  void i18n.changeLanguage(lang);
}

export default i18n;
