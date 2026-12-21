import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SoundManager } from '@/audio/SoundManager';
import { PearlIcon } from '@/components/aquarium/EggArt';
import { dayKey } from '@/game/daily';
import { AD_PEARLS } from '@/game/economy';
import { AdManager } from '@/services/ads';
import { Analytics } from '@/services/analytics';
import { useGameStore } from '@/store/gameStore';

// Mağaza kartı: ödüllü reklam izle, inci kazan (günlük sınırlı).
export function AdPearlCard() {
  const { t } = useTranslation();
  const adPearls = useGameStore((s) => s.adPearls);
  const claimAdPearls = useGameStore((s) => s.claimAdPearls);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const used = adPearls.day === dayKey() ? adPearls.count : 0;
  const left = Math.max(0, AD_PEARLS.dailyLimit - used);
  const disabled = busy || left === 0;

  const watch = async () => {
    if (disabled) return;
    setBusy(true);
    setFailed(false);
    const wasReady = AdManager.isRewardedReady;
    const ok = await AdManager.showRewarded();
    if (ok) {
      Analytics.adShown('rewarded', 'shop_pearls');
      Analytics.adRewarded('shop_pearls');
      claimAdPearls();
      SoundManager.play('helperUse');
    } else {
      Analytics.adFailed('shop_pearls', wasReady ? 'no_reward' : 'not_ready');
      setFailed(true);
    }
    setBusy(false);
  };

  return (
    <View style={styles.card}>
      <PearlIcon size={34} />
      <View style={styles.info}>
        <Text style={styles.name}>+{AD_PEARLS.amount}</Text>
        <Text style={styles.sub}>
          {failed
            ? t('play.adFailed')
            : t('shop.adPearls.left', { n: left, defaultValue: 'Bugün kalan: {{n}}' })}
        </Text>
      </View>
      <Pressable
        disabled={disabled}
        onPress={watch}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        style={[styles.btn, disabled && styles.btnDisabled]}
      >
        <Text style={styles.btnText}>
          {t('shop.adPearls.watch', { defaultValue: '▶ Reklam izle' })}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(6,28,58,0.62)',
    borderWidth: 1.5,
    borderColor: '#ffd54f',
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  info: { flex: 1 },
  name: { fontSize: 18, fontWeight: '900', color: '#ffffff' },
  sub: { fontSize: 12, color: '#b0c8d8' },
  btn: {
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 14,
    borderBottomWidth: 4,
    paddingHorizontal: 14,
    backgroundColor: '#ffd54f',
    borderBottomColor: '#c99a14',
  },
  btnDisabled: { opacity: 0.4 },
  btnText: { fontSize: 14, fontWeight: '900', color: '#4a3500' },
});
