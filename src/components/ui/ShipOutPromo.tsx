import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { SHIP_OUT_URL } from '@/config/links';

const SCENE_H = 120;

// 0 → 1 arasında sürekli dönen animasyon değeri.
function useLoop(duration: number) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(v);
  }, [duration, v]);
  return v;
}

function Ship() {
  return (
    <Svg width={104} height={78} viewBox="0 0 80 60">
      <Rect x="38" y="4" width="2.5" height="20" fill="#5d4037" />
      <Path d="M40.5 5 L56 10 L40.5 15 Z" fill="#ff5252" />
      <Rect x="24" y="22" width="30" height="16" rx="3" fill="#ffffff" />
      <Circle cx="31" cy="30" r="3" fill="#4fc3f7" />
      <Circle cx="40" cy="30" r="3" fill="#4fc3f7" />
      <Circle cx="49" cy="30" r="3" fill="#4fc3f7" />
      <Path d="M8 36 H72 L62 52 Q60 55 56 55 H22 Q18 55 16 52 Z" fill="#e53935" />
      <Path d="M11 41 H69 L67 45 H13 Z" fill="#ffd54f" />
    </Svg>
  );
}

// Dalga, kayarken boşluk kalmasın diye görünen genişlikten bir periyot uzun çizilir.
function wavePath(width: number, y: number) {
  let d = `M0 ${y}`;
  for (let x = 0; x < width + 80; x += 80) d += ` q20 -10 40 0 t40 0`;
  return `${d} V${SCENE_H} H0 Z`;
}

export function ShipOutPromo() {
  const { t } = useTranslation();
  const [width, setWidth] = useState(0);
  const bob = useLoop(2400);
  const wave = useLoop(2800);
  const shine = useLoop(3200);
  const pulse = useLoop(1400);

  const shipStyle = useAnimatedStyle(() => {
    const a = bob.value * Math.PI * 2;
    return { transform: [{ translateY: Math.sin(a) * 4 }, { rotate: `${Math.sin(a + 1) * 4}deg` }] };
  });
  const backWave = useAnimatedStyle(() => ({ transform: [{ translateX: -80 + wave.value * 80 }] }));
  const frontWave = useAnimatedStyle(() => ({ transform: [{ translateX: -wave.value * 80 }] }));
  // Parıltı ilk %40'ta kartı boydan boya geçer, sonra bekler.
  const shineStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -90 + Math.min(1, shine.value / 0.4) * (width + 180) }, { rotate: '20deg' }],
  }));
  const btnStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + Math.sin(pulse.value * Math.PI * 2) * 0.07 }],
  }));

  if (!SHIP_OUT_URL) return null;

  return (
    <Pressable
      onPress={() => void Linking.openURL(SHIP_OUT_URL).catch(() => {})}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessibilityRole="link"
      accessibilityLabel="Ship Out"
      style={({ pressed }) => [styles.card, pressed && { transform: [{ scale: 0.97 }] }]}
    >
      <View style={styles.scene}>
        {width > 0 && (
          <>
            <Svg width={width} height={SCENE_H} style={styles.layer}>
              <Defs>
                <LinearGradient id="shipSky" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#5e35b1" />
                  <Stop offset="0.55" stopColor="#ff7043" />
                  <Stop offset="1" stopColor="#ffd54f" />
                </LinearGradient>
              </Defs>
              <Rect width={width} height={SCENE_H} fill="url(#shipSky)" />
              <Circle cx={width * 0.78} cy={56} r={26} fill="#fff3c4" />
              <Circle cx={width * 0.14} cy={24} r={2} fill="#ffffff" />
              <Circle cx={width * 0.3} cy={14} r={1.5} fill="#ffffff" />
              <Circle cx={width * 0.62} cy={20} r={1.5} fill="#ffffff" />
            </Svg>
            <Animated.View style={[styles.layer, backWave]}>
              <Svg width={width + 160} height={SCENE_H}>
                <Path d={wavePath(width + 80, 84)} fill="#29b6f6" />
              </Svg>
            </Animated.View>
            <Animated.View style={[styles.ship, { left: width / 2 - 52 }, shipStyle]}>
              <Ship />
            </Animated.View>
            <Animated.View style={[styles.layer, frontWave]}>
              <Svg width={width + 160} height={SCENE_H}>
                <Path d={wavePath(width + 80, 100)} fill="#0d5c91" />
              </Svg>
            </Animated.View>
          </>
        )}
      </View>

      <View style={styles.bottom}>
        <View style={styles.texts}>
          <Text style={styles.tag}>{t('promo.tag', { defaultValue: 'Our other game' })}</Text>
          <Text style={styles.name}>Ship Out</Text>
          <Text style={styles.hint}>
            {t('promo.hint', { defaultValue: 'Get the ships out and solve the puzzle!' })}
          </Text>
        </View>
        <Animated.View style={[styles.btn, btnStyle]}>
          <Text style={styles.btnText}>{t('promo.play', { defaultValue: 'Play' })}</Text>
        </Animated.View>
      </View>

      <Animated.View pointerEvents="none" style={[styles.shine, shineStyle]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: '#ffd54f',
    backgroundColor: '#0d5c91',
  },
  scene: { height: SCENE_H, overflow: 'hidden' },
  layer: { position: 'absolute', top: 0, left: 0 },
  ship: { position: 'absolute', top: 30 },
  bottom: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingBottom: 14 },
  texts: { flex: 1 },
  tag: { fontSize: 11, fontWeight: '800', color: '#ffd54f' },
  name: {
    fontSize: 26,
    fontWeight: '900',
    color: '#ffffff',
    textShadowColor: 'rgba(0,20,50,0.6)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 3,
  },
  hint: { fontSize: 12, color: '#d6efff' },
  btn: {
    backgroundColor: '#ffd54f',
    borderRadius: 999,
    borderBottomWidth: 5,
    borderBottomColor: '#c99a14',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  btnText: { fontSize: 16, fontWeight: '900', color: '#4a2d00' },
  shine: {
    position: 'absolute',
    top: -60,
    left: 0,
    width: 44,
    height: 320,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
});
