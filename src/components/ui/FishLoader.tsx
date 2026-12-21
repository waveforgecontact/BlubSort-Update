import { memo, useEffect } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  SharedValue,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { FishSprite } from '@/components/puzzle/FishSprite';

const SIZE = 148;
const C = SIZE / 2;
const R = 66;
const CIRC = 2 * Math.PI * R;
const TAU = Math.PI * 2;
const SAND_H = 170;

// Tam ekran modunda yükselen baloncuklar: x (ekran genişliğine oran), boyut, gecikme, süre.
const BUBBLES = [
  { x: 0.06, size: 10, delay: 0, duration: 5200 },
  { x: 0.15, size: 18, delay: 2600, duration: 7000 },
  { x: 0.24, size: 12, delay: 1400, duration: 6400 },
  { x: 0.33, size: 7, delay: 3400, duration: 5000 },
  { x: 0.45, size: 9, delay: 600, duration: 4800 },
  { x: 0.58, size: 15, delay: 2200, duration: 6000 },
  { x: 0.68, size: 6, delay: 3000, duration: 4600 },
  { x: 0.76, size: 11, delay: 900, duration: 5400 },
  { x: 0.84, size: 22, delay: 4000, duration: 7600 },
  { x: 0.92, size: 9, delay: 1800, duration: 6800 },
];

// Arkada yüzen küçük balık siluetleri: y (ekran yüksekliğine oran), boyut, gecikme, süre, yön.
const SHOAL = [
  { y: 0.16, size: 38, delay: 0, duration: 9000, dir: 1, color: '#8fe3ff' },
  { y: 0.2, size: 26, delay: 500, duration: 9000, dir: 1, color: '#8fe3ff' },
  { y: 0.68, size: 32, delay: 2500, duration: 11000, dir: -1, color: '#ffb37a' },
  { y: 0.31, size: 20, delay: 4200, duration: 12500, dir: -1, color: '#c7a6ff' },
];

// Işık huzmeleri: x (oran), genişlik, faz.
const RAYS = [
  { x: 0.02, width: 50, phase: 0 },
  { x: 0.3, width: 90, phase: 2 },
  { x: 0.68, width: 60, phase: 4 },
];

// Halkanın çevresinde dönen inciler: açı (derece), yarıçap.
const PEARLS = [
  { angle: 150, r: 6 },
  { angle: 128, r: 4.5 },
  { angle: 110, r: 3 },
];

const Bubble = memo(function Bubble({
  x,
  size,
  delay,
  duration,
  h,
  w,
}: {
  x: number;
  size: number;
  delay: number;
  duration: number;
  h: number;
  w: number;
}) {
  const t = useSharedValue(0);

  useEffect(() => {
    t.value = 0;
    t.value = withDelay(delay, withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(t);
  }, [delay, duration, t]);

  const style = useAnimatedStyle(() => ({
    opacity: 0.85 * (1 - t.value * 0.6),
    transform: [
      { translateY: h + size - t.value * (h + size * 2) },
      { translateX: Math.sin(t.value * Math.PI * 5 + x * 9) * 10 },
      { scale: 0.7 + t.value * 0.45 },
    ],
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.abs, { left: x * w, top: 0 }, style]}>
      <Svg width={size} height={size} viewBox="0 0 20 20">
        <Circle cx={10} cy={10} r={9} fill="rgba(190,238,255,0.18)" stroke="rgba(255,255,255,0.75)" strokeWidth={1.2} />
        <Ellipse cx={6.8} cy={6.2} rx={2.8} ry={1.9} fill="#ffffff" transform="rotate(-35 6.8 6.2)" />
        <Circle cx={13.8} cy={14} r={1.1} fill="rgba(255,255,255,0.6)" />
      </Svg>
    </Animated.View>
  );
});

const Swimmer = memo(function Swimmer({
  y,
  size,
  delay,
  duration,
  dir,
  color,
  h,
  w,
}: (typeof SHOAL)[number] & { h: number; w: number }) {
  const t = useSharedValue(0);

  useEffect(() => {
    t.value = 0;
    t.value = withDelay(delay, withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(t);
  }, [delay, duration, t]);

  const style = useAnimatedStyle(() => {
    const travel = -size + t.value * (w + size * 2);
    return {
      transform: [
        { translateX: dir > 0 ? travel : w - travel - size },
        { translateY: Math.sin(t.value * TAU * 3) * 10 },
        { scaleX: dir },
        { rotate: `${Math.sin(t.value * TAU * 14) * 5}deg` },
      ],
    };
  });

  return (
    <Animated.View pointerEvents="none" style={[styles.abs, { left: 0, top: y * h, opacity: 0.3 }, style]}>
      <Svg width={size} height={size * 0.6} viewBox="0 0 50 30">
        <Path d="M14 15 L1 4 Q6 15 1 26 Z" fill={color} />
        <Path d="M10 15 Q28 -4 49 15 Q28 34 10 15 Z" fill={color} />
        <Circle cx={39} cy={12} r={2.4} fill="#0b3d5c" />
      </Svg>
    </Animated.View>
  );
});

const Ray = memo(function Ray({
  x,
  width,
  phase,
  h,
  w,
  clock,
}: (typeof RAYS)[number] & { h: number; w: number; clock: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({
    opacity: 0.65 + Math.sin(clock.value * TAU + phase) * 0.35,
    transform: [{ translateX: Math.sin(clock.value * TAU + phase) * 14 }, { rotate: '14deg' }],
  }));

  return (
    <Animated.View style={[styles.abs, { left: x * w, top: -50 }, style]}>
      <Svg width={width} height={h * 0.8}>
        <Defs>
          <LinearGradient id="ray" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#d8f7ff" stopOpacity={0.22} />
            <Stop offset="1" stopColor="#d8f7ff" stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Path d={`M${width * 0.3} 0 L${width * 0.7} 0 L${width} ${h * 0.8} L0 ${h * 0.8} Z`} fill="url(#ray)" />
      </Svg>
    </Animated.View>
  );
});

// Dipten salınan yosun.
const Weed = memo(function Weed({
  left,
  height,
  color,
  phase,
  clock,
}: {
  left: number;
  height: number;
  color: string;
  phase: number;
  clock: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${Math.sin(clock.value * TAU + phase) * 6}deg` }],
  }));

  return (
    <Animated.View style={[styles.abs, styles.weed, { left, height }, style]}>
      <Svg width={40} height={height} viewBox="0 0 40 100" preserveAspectRatio="none">
        <Path d="M16 100 C0 76 34 60 18 40 C8 26 22 14 22 0 C38 16 22 28 30 40 C46 62 12 76 26 100 Z" fill={color} />
        <Path d="M21 98 C10 76 32 60 22 40 C16 28 24 16 23 6" stroke="rgba(255,255,255,0.28)" strokeWidth={2} fill="none" />
      </Svg>
    </Animated.View>
  );
});

// Kum tepeleri, mercanlar, taşlar, deniz yıldızı ve istiridye.
const Seabed = memo(function Seabed({ w }: { w: number }) {
  return (
    <Svg width={w} height={SAND_H} style={styles.seabed}>
      <Path
        d={`M0 80 Q${w * 0.22} 40 ${w * 0.48} 78 T${w} 66 V${SAND_H} H0 Z`}
        fill="#8f7a52"
      />
      {/* Sol mercan */}
      <G stroke="#ff6f7d" strokeWidth={9} strokeLinecap="round" fill="none">
        <Path d={`M${w * 0.1} 112 V62 M${w * 0.1} 94 Q${w * 0.1 - 24} 90 ${w * 0.1 - 22} 66 M${w * 0.1} 82 Q${w * 0.1 + 22} 78 ${w * 0.1 + 22} 52`} />
      </G>
      {/* Sağ mercan */}
      <G fill="#a86be0">
        <Rect x={w * 0.84} y={64} width={14} height={52} rx={7} />
        <Rect x={w * 0.84 + 17} y={48} width={14} height={68} rx={7} />
        <Rect x={w * 0.84 + 34} y={76} width={13} height={40} rx={6.5} />
        <Ellipse cx={w * 0.84 + 7} cy={67} rx={4} ry={2} fill="#e4c4ff" />
        <Ellipse cx={w * 0.84 + 24} cy={51} rx={4} ry={2} fill="#e4c4ff" />
        <Ellipse cx={w * 0.84 + 40} cy={79} rx={3.5} ry={2} fill="#e4c4ff" />
      </G>

      <Path
        d={`M0 108 Q${w * 0.3} 80 ${w * 0.58} 112 T${w} 102 V${SAND_H} H0 Z`}
        fill="#e3c27a"
      />
      <Path
        d={`M0 108 Q${w * 0.3} 80 ${w * 0.58} 112 T${w} 102`}
        stroke="#ffe7ad"
        strokeWidth={4}
        fill="none"
      />

      {/* Taşlar */}
      <Ellipse cx={w * 0.2} cy={126} rx={22} ry={13} fill="#7d8da6" />
      <Ellipse cx={w * 0.2 - 6} cy={121} rx={9} ry={4} fill="#aab8cd" />
      <Ellipse cx={w * 0.27} cy={132} rx={12} ry={8} fill="#66758f" />

      {/* Deniz yıldızı */}
      <G transform={`translate(${w * 0.68} 134) rotate(14)`}>
        <Path
          d="M0 -18 L5 -6 L18 -5 L8 3 L11 16 L0 9 L-11 16 L-8 3 L-18 -5 L-5 -6 Z"
          fill="#ff9f43"
          stroke="#e8741f"
          strokeWidth={4}
          strokeLinejoin="round"
        />
        <Circle cx={0} cy={0} r={2} fill="#ffd9a8" />
        <Circle cx={0} cy={-8} r={1.4} fill="#ffd9a8" />
        <Circle cx={7} cy={-2} r={1.4} fill="#ffd9a8" />
        <Circle cx={-7} cy={-2} r={1.4} fill="#ffd9a8" />
      </G>

      {/* İstiridye ve inci */}
      <G transform={`translate(${w * 0.43} 138)`}>
        <Path d="M-20 0 Q-18 -24 0 -24 Q18 -24 20 0 Z" fill="#f4a7c3" />
        <Path d="M0 0 L-13 -17 M0 0 V-23 M0 0 L13 -17" stroke="#d97ba0" strokeWidth={2} />
        <Path d="M-21 0 Q0 18 21 0 Z" fill="#d97ba0" />
        <Circle cx={0} cy={0} r={6} fill="#fffaf0" />
        <Circle cx={-2} cy={-2} r={2} fill="#ffffff" />
      </G>
    </Svg>
  );
});

// Ortada cam fanusta balık, çevresinde dönen halka ve inciler.
// fullscreen: gradyan su, ışık huzmeleri, balık sürüsü, baloncuklar ve deniz tabanı.
function FishLoaderBase({ fullscreen = false }: { fullscreen?: boolean }) {
  const { width, height } = useWindowDimensions();
  const spin = useSharedValue(0);
  const bob = useSharedValue(0);
  const glow = useSharedValue(0);
  const clock = useSharedValue(0);

  useEffect(() => {
    spin.value = withRepeat(withTiming(1, { duration: 1500, easing: Easing.linear }), -1, false);
    bob.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }), -1, true);
    glow.value = withRepeat(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.quad) }), -1, true);
    clock.value = withRepeat(withTiming(1, { duration: 3600, easing: Easing.linear }), -1, false);
    return () => {
      cancelAnimation(spin);
      cancelAnimation(bob);
      cancelAnimation(glow);
      cancelAnimation(clock);
    };
  }, [spin, bob, glow, clock]);

  const ringStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value * 360}deg` }] }));
  const fishStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: (bob.value - 0.5) * 10 },
      { translateX: Math.sin(clock.value * TAU) * 5 },
      { rotate: `${Math.sin(clock.value * TAU * 3) * 6}deg` },
      { scale: 1 + bob.value * 0.04 },
    ],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: 0.55 + glow.value * 0.45,
    transform: [{ scale: 0.95 + glow.value * 0.12 }],
  }));

  return (
    <View pointerEvents="none" style={fullscreen ? [StyleSheet.absoluteFill, styles.full] : styles.inline}>
      {fullscreen && (
        <>
          <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#2bb3d6" />
                <Stop offset="0.45" stopColor="#116a99" />
                <Stop offset="1" stopColor="#082a4a" />
              </LinearGradient>
            </Defs>
            <Rect width={width} height={height} fill="url(#sea)" />
          </Svg>

          {RAYS.map((r, i) => (
            <Ray key={i} {...r} h={height} w={width} clock={clock} />
          ))}
          {SHOAL.map((s, i) => (
            <Swimmer key={i} {...s} h={height} w={width} />
          ))}

          <Weed left={width * 0.02} height={150} color="#1f8a63" phase={0} clock={clock} />
          <Weed left={width * 0.08} height={105} color="#37b57d" phase={1.6} clock={clock} />
          <Weed left={width * 0.74} height={95} color="#37b57d" phase={3} clock={clock} />
          <Weed left={width * 0.92 - 12} height={140} color="#1f8a63" phase={4.4} clock={clock} />

          <Seabed w={width} />

          {BUBBLES.map((b, i) => (
            <Bubble key={i} {...b} h={height} w={width} />
          ))}
        </>
      )}

      <View style={styles.box}>
        <Animated.View style={[styles.abs, glowStyle]}>
          <Svg width={SIZE + 80} height={SIZE + 80}>
            <Defs>
              <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
                <Stop offset="0.5" stopColor="#7fe8ff" stopOpacity={0.5} />
                <Stop offset="1" stopColor="#7fe8ff" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={C + 40} cy={C + 40} r={C + 40} fill="url(#halo)" />
          </Svg>
        </Animated.View>

        {/* Cam fanus */}
        <Svg width={SIZE} height={SIZE} style={styles.abs}>
          <Defs>
            <RadialGradient id="bowl" cx="40%" cy="32%" r="70%">
              <Stop offset="0" stopColor="#c9f6ff" stopOpacity={0.95} />
              <Stop offset="0.55" stopColor="#4cc3e6" stopOpacity={0.85} />
              <Stop offset="1" stopColor="#12608f" stopOpacity={0.95} />
            </RadialGradient>
          </Defs>
          <Circle cx={C} cy={C} r={R - 7} fill="url(#bowl)" />
          <Circle cx={C} cy={C} r={R} stroke="#0a3a5e" strokeWidth={13} fill="none" />
          <Circle cx={C} cy={C} r={R} stroke="rgba(255,255,255,0.2)" strokeWidth={7} fill="none" />
        </Svg>

        <Animated.View style={fishStyle}>
          <FishSprite id={0} width={90} />
        </Animated.View>

        {/* Cam parlaması balığın önünde */}
        <Svg width={SIZE} height={SIZE} style={styles.abs}>
          <Path
            d={`M${C - 47} ${C - 8} Q${C - 42} ${C - 42} ${C - 8} ${C - 48}`}
            stroke="rgba(255,255,255,0.8)"
            strokeWidth={6}
            strokeLinecap="round"
            fill="none"
          />
          <Circle cx={C - 47} cy={C + 8} r={3} fill="rgba(255,255,255,0.8)" />
          <Path
            d={`M${C + 46} ${C + 18} Q${C + 38} ${C + 38} ${C + 20} ${C + 47}`}
            stroke="rgba(255,255,255,0.35)"
            strokeWidth={4}
            strokeLinecap="round"
            fill="none"
          />
        </Svg>

        {/* Dönen altın yay ve inciler */}
        <Animated.View style={[StyleSheet.absoluteFill, ringStyle]}>
          <Svg width={SIZE} height={SIZE}>
            <Circle
              cx={C}
              cy={C}
              r={R}
              stroke="#ffd45c"
              strokeWidth={7}
              strokeLinecap="round"
              strokeDasharray={`${CIRC * 0.27} ${CIRC}`}
              fill="none"
            />
            {PEARLS.map((p) => (
              <Circle
                key={p.angle}
                cx={C + Math.cos((p.angle * Math.PI) / 180) * R}
                cy={C + Math.sin((p.angle * Math.PI) / 180) * R}
                r={p.r}
                fill="#fff3c4"
              />
            ))}
          </Svg>
        </Animated.View>
      </View>
    </View>
  );
}

export const FishLoader = memo(FishLoaderBase);

const styles = StyleSheet.create({
  full: { backgroundColor: '#0b3d5c', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  inline: { alignItems: 'center', justifyContent: 'center' },
  abs: { position: 'absolute' },
  box: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  weed: { bottom: 55, width: 40, transformOrigin: 'bottom' },
  seabed: { position: 'absolute', left: 0, bottom: 0 },
});