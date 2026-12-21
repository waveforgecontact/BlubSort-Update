import * as TrackingTransparency from 'expo-tracking-transparency';
import { useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';
import mobileAds, {
  AdEventType,
  AdsConsent,
  InterstitialAd,
  RewardedAd,
  RewardedAdEventType,
  TestIds,
} from 'react-native-google-mobile-ads';

import { Analytics } from '@/services/analytics';
import { noteAdShown } from '@/services/inAppReview';
import { useGameStore } from '@/store/gameStore';

// __DEV__ iken her zaman Google'ın test ID'leri kullanılır (kendi reklamına tıklama riski yok).
// Release build'de gerçek ad unit ID'leri kullanılır.
const RELEASE_UNIT_IDS = Platform.select({
  // TODO: Yayından önce AdMob'da açılan iOS reklam birimi ID'leriyle değiştir.
  ios: {
    interstitial: TestIds.INTERSTITIAL,
    rewarded: TestIds.REWARDED,
    banner: TestIds.BANNER,
  },
  default: {
    interstitial: 'ca-app-pub-4166860490841357/7743119950',
    rewarded: 'ca-app-pub-4166860490841357/5621273510',
    banner: 'ca-app-pub-4166860490841357/5113087185',
  },
});

export const AD_UNIT_IDS = {
  interstitial: __DEV__ ? TestIds.INTERSTITIAL : RELEASE_UNIT_IDS.interstitial,
  rewarded: __DEV__ ? TestIds.REWARDED : RELEASE_UNIT_IDS.rewarded,
  banner: __DEV__ ? TestIds.BANNER : RELEASE_UNIT_IDS.banner,
};

// Kaç level'da bir interstitial gösterilsin
const LEVELS_BETWEEN_INTERSTITIALS = 3;
// Bu levele gelinene kadar geçiş reklamı gösterilmez ve sayaç işlemez: yeni oyuncu önce oyuna ısınsın.
// (5 ise sayaç 5. level'de başlar, ilk reklam 7. level sonunda çıkar.)
// Firebase verisine göre oyuncular ortalama ~9 level bitiriyor; eski değer 12 olduğu için reklam neredeyse hiç çıkmıyordu.
// Not: Bu değer öğretici level'lerin (TUTORIAL_LAST_LEVEL) üstünde olmalı.
const FIRST_INTERSTITIAL_LEVEL = 5;
// İki interstitial arasındaki minimum süre (ms)
const MIN_INTERSTITIAL_GAP_MS = 90_000;
// Yükleme hatasında ilk yeniden deneme süresi (ms). Her başarısız denemede iki katına çıkar.
const RETRY_DELAY_MS = 30_000;
// Yeniden deneme süresinin üst sınırı (ms)
const MAX_RETRY_DELAY_MS = 5 * 60_000;

type AdHooks = {
  onAdOpen?: () => void;
  onAdClose?: () => void;
};

function errorCode(e: unknown): string {
  const anyE = e as any;
  return String(anyE?.code ?? anyE?.message ?? 'unknown').slice(0, 40);
}

// iOS izin penceresi yalnızca uygulama ön plandayken açılır.
function waitUntilActive(): Promise<void> {
  if (AppState.currentState === 'active') return Promise.resolve();
  return new Promise((resolve) => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') return;
      sub.remove();
      resolve();
    });
  });
}

// iOS: önce onay formu (AdMob panelinde tanımlıysa), sonra takip izni (ATT).
// Hata olursa ya da izin verilmezse reklamlar yine başlar.
async function requestIosConsent() {
  if (Platform.OS !== 'ios') return;
  await waitUntilActive();
  try {
    await AdsConsent.gatherConsent();
  } catch (e) {
    console.warn('[Ads] consent failed', e);
  }
  try {
    await TrackingTransparency.requestTrackingPermissionsAsync();
  } catch (e) {
    console.warn('[Ads] tracking permission failed', e);
  }
}

class AdManagerClass {
  private initialized = false;
  private adsRemoved = false;
  private levelsSinceAd = 0;
  private lastInterstitialAt = 0;
  private hooks: AdHooks = {};

  private interstitial = InterstitialAd.createForAdRequest(AD_UNIT_IDS.interstitial);
  private rewarded = RewardedAd.createForAdRequest(AD_UNIT_IDS.rewarded);
  private interstitialLoaded = false;
  private rewardedLoaded = false;
  private interstitialLoading = false;
  private rewardedLoading = false;
  private interstitialRetries = 0;
  private rewardedRetries = 0;
  private interstitialTimer: ReturnType<typeof setTimeout> | null = null;
  private rewardedTimer: ReturnType<typeof setTimeout> | null = null;
  private rewardedListeners = new Set<() => void>();

  // Ödüllü reklam durumu değişince arayüzü yenilemek için (useRewardedReady kullanır).
  subscribeRewarded = (listener: () => void) => {
    this.rewardedListeners.add(listener);
    return () => {
      this.rewardedListeners.delete(listener);
    };
  };

  private setRewardedLoaded(value: boolean) {
    if (this.rewardedLoaded === value) return;
    this.rewardedLoaded = value;
    this.rewardedListeners.forEach((l) => l());
  }

  /**
   * Uygulama açılışında bir kez çağır.
   * hooks: reklam açılınca müziği durdurmak, kapanınca devam ettirmek için.
   */
  async init(hooks: AdHooks = {}) {
    if (this.initialized) return;
    this.initialized = true;
    this.hooks = hooks;

    await requestIosConsent();

    try {
      await mobileAds().initialize();
    } catch (e) {
      console.warn('[Ads] init failed', e);
      Analytics.adLoadFailed('init', errorCode(e));
      return;
    }

    this.setupInterstitial();
    this.setupRewarded();
    this.loadInterstitial();
    this.loadRewarded();
  }

  // RevenueCat'te "reklamları kaldır" satın alımı olursa buradan kapat/aç
  setAdsRemoved(value: boolean) {
    this.adsRemoved = value;
  }

  get isAdsRemoved() {
    return this.adsRemoved;
  }

  /**
   * Yüklü reklam yoksa ve yükleme sürmüyorsa yeniden yüklemeyi başlatır.
   * Level ekranı açılırken ve yenileme penceresi açılırken çağırmak güvenlidir.
   */
  ensureLoaded() {
    if (!this.initialized) return;
    this.loadInterstitial();
    this.loadRewarded();
  }

  private loadInterstitial() {
    if (this.interstitialLoaded || this.interstitialLoading) return;
    this.interstitialLoading = true;
    try {
      this.interstitial.load();
    } catch (e) {
      this.interstitialLoading = false;
      console.warn('[Ads] interstitial load threw', e);
    }
  }

  private loadRewarded() {
    if (this.rewardedLoaded || this.rewardedLoading) return;
    this.rewardedLoading = true;
    try {
      this.rewarded.load();
    } catch (e) {
      this.rewardedLoading = false;
      console.warn('[Ads] rewarded load threw', e);
    }
  }

  private scheduleInterstitialRetry() {
    if (this.interstitialTimer) clearTimeout(this.interstitialTimer);
    const delay = Math.min(RETRY_DELAY_MS * 2 ** this.interstitialRetries, MAX_RETRY_DELAY_MS);
    this.interstitialRetries += 1;
    this.interstitialTimer = setTimeout(() => {
      this.interstitialTimer = null;
      this.loadInterstitial();
    }, delay);
  }

  private scheduleRewardedRetry() {
    if (this.rewardedTimer) clearTimeout(this.rewardedTimer);
    const delay = Math.min(RETRY_DELAY_MS * 2 ** this.rewardedRetries, MAX_RETRY_DELAY_MS);
    this.rewardedRetries += 1;
    this.rewardedTimer = setTimeout(() => {
      this.rewardedTimer = null;
      this.loadRewarded();
    }, delay);
  }

  private setupInterstitial() {
    this.interstitial.addAdEventListener(AdEventType.LOADED, () => {
      this.interstitialLoaded = true;
      this.interstitialLoading = false;
      this.interstitialRetries = 0;
    });
    this.interstitial.addAdEventListener(AdEventType.OPENED, () => {
      this.hooks.onAdOpen?.();
    });
    this.interstitial.addAdEventListener(AdEventType.CLOSED, () => {
      this.interstitialLoaded = false;
      this.interstitialLoading = false;
      this.hooks.onAdClose?.();
      this.loadInterstitial();
    });
    this.interstitial.addAdEventListener(AdEventType.ERROR, (e) => {
      console.warn('[Ads] interstitial error', e);
      this.interstitialLoaded = false;
      this.interstitialLoading = false;
      // Hata kodu Firebase'de ad_load_failed olayında görünür (type: interstitial).
      Analytics.adLoadFailed('interstitial', errorCode(e));
      this.scheduleInterstitialRetry();
    });
  }

  private setupRewarded() {
    this.rewarded.addAdEventListener(RewardedAdEventType.LOADED, () => {
      this.setRewardedLoaded(true);
      this.rewardedLoading = false;
      this.rewardedRetries = 0;
    });
    this.rewarded.addAdEventListener(AdEventType.OPENED, () => {
      this.hooks.onAdOpen?.();
    });
    this.rewarded.addAdEventListener(AdEventType.CLOSED, () => {
      this.setRewardedLoaded(false);
      this.rewardedLoading = false;
      this.hooks.onAdClose?.();
      this.loadRewarded();
    });
    this.rewarded.addAdEventListener(AdEventType.ERROR, (e) => {
      console.warn('[Ads] rewarded error', e);
      this.setRewardedLoaded(false);
      this.rewardedLoading = false;
      // Hata kodu Firebase'de ad_load_failed olayında görünür (type: rewarded).
      Analytics.adLoadFailed('rewarded', errorCode(e));
      this.scheduleRewardedRetry();
    });
  }

  /**
   * Level bittiğinde çağır. Sıra gelmişse, aralık dolmuşsa ve reklam hazırsa gösterir.
   * Dönüş değeri: reklam gösterildi mi.
   */
  maybeShowInterstitialAfterLevel(level?: number): boolean {
    // Kayıtlı noAds de kontrol edilir: RevenueCat henüz yanıt vermediyse (açılış, çevrimdışı) reklam çıkmasın.
    if (this.adsRemoved || useGameStore.getState().noAds) return false;
    if (level !== undefined && level < FIRST_INTERSTITIAL_LEVEL) return false;

    this.levelsSinceAd += 1;
    if (this.levelsSinceAd < LEVELS_BETWEEN_INTERSTITIALS) return false;
    if (Date.now() - this.lastInterstitialAt < MIN_INTERSTITIAL_GAP_MS) return false;
    if (!this.interstitialLoaded) {
      // Sıra gelmiş ama reklam hazır değil: bir sonraki fırsat için yüklemeyi tetikle.
      this.loadInterstitial();
      return false;
    }

    this.levelsSinceAd = 0;
    this.lastInterstitialAt = Date.now();
    this.interstitial.show();
    Analytics.adShown('interstitial', 'level_end');
    noteAdShown();
    return true;
  }

  get isRewardedReady() {
    return this.rewardedLoaded;
  }

  /**
   * Ödüllü reklam gösterir. Kullanıcı ödülü kazandıysa true döner.
   * Reklam hazır değilse hemen false döner ve yüklemeyi tetikler.
   */
  showRewarded(): Promise<boolean> {
    return new Promise((resolve) => {
      if (!this.rewardedLoaded) {
        this.loadRewarded();
        resolve(false);
        return;
      }

      let earned = false;
      const unsubEarned = this.rewarded.addAdEventListener(
        RewardedAdEventType.EARNED_REWARD,
        () => {
          earned = true;
        }
      );
      const unsubClosed = this.rewarded.addAdEventListener(AdEventType.CLOSED, () => {
        unsubEarned();
        unsubClosed();
        noteAdShown();
        // Ödüllü reklam izleyen oyuncuya hemen ardından geçiş reklamı gösterilmez.
        if (earned) this.lastInterstitialAt = Date.now();
        resolve(earned);
      });

      this.rewarded.show();
    });
  }
}

export const AdManager = new AdManagerClass();

/**
 * Ödüllü reklam hazır olunca bileşeni yeniden çizer.
 * Düz `AdManager.isRewardedReady` okuması sadece o anki çizimde geçerliydi;
 * reklam sonradan yüklenirse düğme açılmıyordu.
 */
export function useRewardedReady(): boolean {
  return useSyncExternalStore(
    AdManager.subscribeRewarded,
    () => AdManager.isRewardedReady,
    () => false
  );
}