// src/services/inAppReview.ts
// Uygulama içi puanlama isteği (Google Play / App Store native dialog).
// Kurulum: npx expo install expo-store-review
import * as StoreReview from 'expo-store-review';
import * as MMKVLib from 'react-native-mmkv';

// MMKV v2 (new MMKV) ve v3/v4 (createMMKV) ikisiyle de çalışır.
const storage: any =
  'createMMKV' in (MMKVLib as any)
    ? (MMKVLib as any).createMMKV({ id: 'review' })
    : new (MMKVLib as any).MMKV({ id: 'review' });

const KEY = 'review.state.v1';

// Ayarlar (rahatsız etmemek için bilerek sıkı tutuldu)
const MIN_LEVELS = 10;          // en az bu kadar seviye bitmiş olmalı
const MIN_DAYS_SINCE_FIRST = 1; // ilk uygun andan en az 1 gün sonra (geri dönen kullanıcı)
const MIN_GAP_DAYS = 60;        // iki istek arası minimum gün
const MAX_PROMPTS = 3;          // toplam en fazla deneme
const DELAY_MS = 1800;          // sonuç kartındaki ödülü görsün, sonra çıksın
const AD_COOLDOWN_MS = 60_000;  // reklamın hemen ardından çıkmasın

const DAY = 24 * 60 * 60 * 1000;

type ReviewState = { firstSeenAt: number; lastPromptAt: number; prompts: number };

function load(): ReviewState {
  try {
    const raw = storage.getString(KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { firstSeenAt: 0, lastPromptAt: 0, prompts: 0 };
}

function save(s: ReviewState) {
  try {
    storage.set(KEY, JSON.stringify(s));
  } catch {}
}

let lastAdAt = 0;
let timer: ReturnType<typeof setTimeout> | null = null;
let epoch = 0;

// ads.ts reklam gösterince çağırır.
export function noteAdShown() {
  lastAdAt = Date.now();
}

// Oyuncu sonuç kartından ayrılırsa bekleyen istek iptal olur (deneme hakkı harcanmaz).
export function cancelPendingReview() {
  epoch += 1;
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
}

/**
 * Sakin geçen bir level sonunda çağır. Koşullar sağlanmazsa hiçbir şey yapmaz.
 * Deneme hakkı yalnızca dialog gerçekten istenirken harcanır.
 */
export async function maybeRequestReview(opts: { levelsCompleted: number }): Promise<void> {
  try {
    if (Date.now() - lastAdAt < AD_COOLDOWN_MS) return;
    if (opts.levelsCompleted < MIN_LEVELS) return;

    const now = Date.now();
    const s = load();

    // İlk uygun anda sadece saati başlat; ilk gün asla sorma.
    if (!s.firstSeenAt) {
      save({ ...s, firstSeenAt: now });
      return;
    }

    if (now - s.firstSeenAt < MIN_DAYS_SINCE_FIRST * DAY) return;
    if (s.prompts >= MAX_PROMPTS) return;
    if (s.lastPromptAt && now - s.lastPromptAt < MIN_GAP_DAYS * DAY) return;

    const myEpoch = epoch;
    if (!(await StoreReview.isAvailableAsync())) return;
    if (!(await StoreReview.hasAction())) return;
    if (myEpoch !== epoch) return; // bu arada iptal edildi

    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      if (Date.now() - lastAdAt < AD_COOLDOWN_MS) return;
      const t = Date.now();
      save({ ...load(), lastPromptAt: t, prompts: load().prompts + 1 });
      StoreReview.requestReview().catch(() => {});
    }, DELAY_MS);
  } catch {
    // puanlama asla oyunu bozmasın
  }
}