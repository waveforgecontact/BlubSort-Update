import { Platform } from 'react-native';

// Uygulamanın dış bağlantıları. Adresler değişirse yalnızca burayı güncelle.

// Geri bildirim formu (Formspree).
export const FEEDBACK_URL = 'https://formspree.io/f/xnpjweby';

// Gizlilik politikası sayfası.
export const PRIVACY_POLICY_URL = 'https://waveforgecontact.github.io/PrivacyPolicyAquarium/';

// Ship out sayfası (App Store / Play Store).
// iOS'ta boş: App Store, uygulama içinde başka mağazaya yönlendirmeyi reddeder.
// Ship Out App Store'da yayınlanınca ios adresini buraya ekle.
export const SHIP_OUT_URL: string = Platform.select({
  android: 'https://play.google.com/store/apps/details?id=com.shipout.app',
  default: '',
});