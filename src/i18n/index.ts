import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import pt from './pt-BR.json';
import tr from './tr.json';

// 'pt' Brezilya Portekizcesini kullanır (cihaz dil kodu 'pt' gelir).
const SUPPORTED = ['en', 'tr', 'es', 'pt', 'fr', 'de'];

// Cihaz dili desteklenenlerden biriyse onu kullan, değilse İngilizce.
const deviceLang = getLocales()[0]?.languageCode ?? 'en';

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    tr: { translation: tr },
    es: { translation: es },
    pt: { translation: pt },
    fr: { translation: fr },
    de: { translation: de },
  },
  lng: SUPPORTED.includes(deviceLang) ? deviceLang : 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
});

export default i18n;