import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

// Bonus yüzdesi artınca büyüyerek beliren, sonra yukarı süzülüp kaybolan rozet.
export function BonusBurst({
  value,
  top,
  label,
}: {
  value: number;
  top: number;
  label: (gain: number) => string;
}) {
  const prev = useRef(value);
  const [gain, setGain] = useState(0);
  const scale = useSharedValue(0);
  const rise = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    const diff = value - prev.current;
    prev.current = value;
    if (diff <= 0) return;
    setGain(diff);
    cancelAnimation(scale);
    cancelAnimation(rise);
    cancelAnimation(opacity);
    scale.value = 0.3;
    rise.value = 0;
    opacity.value = 1;
    scale.value = withSequence(withSpring(1.25, { damping: 7, stiffness: 200 }), withSpring(1));
    rise.value = withDelay(1300, withTiming(-40, { duration: 500 }));
    opacity.value = withDelay(1300, withTiming(0, { duration: 500 }));
  }, [value, scale, rise, opacity]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: rise.value }, { scale: scale.value }],
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.wrap, { top }, style]}>
      <Text style={styles.text}>✨ {label(gain)} ✨</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: '#ffd54f',
    borderRadius: 999,
    borderWidth: 3,
    borderColor: '#ffffff',
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  text: { fontSize: 20, fontWeight: '900', color: '#4a3500' },
});
