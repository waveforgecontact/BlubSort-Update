// components/ui/RemoveAdsButton.tsx
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Text as SvgText } from 'react-native-svg';

const SIZE = 58;
const X_SIZE = 20;

export function RemoveAdsButton({
  onPress,
  onDismiss,
  label,
}: {
  onPress: () => void;
  onDismiss: () => void;
  label: string;
}) {
  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={({ pressed }) => [pressed && styles.pressed]}
      >
        <View style={styles.ring}>
          <Svg width={46} height={46} viewBox="0 0 60 60">
            {/* Beyaz zemin + kırmızı yasak halkası */}
            <Circle cx="30" cy="30" r="26" fill="#ffffff" stroke="#e53935" strokeWidth={5.5} />
            {/* ADS yazısı */}
            <SvgText
              x="30"
              y="37"
              fontSize="21"
              fontWeight="900"
              fill="#1a1a1a"
              textAnchor="middle"
            >
              ADS
            </SvgText>
            {/* Yasak çizgisi */}
            <Line x1="12.5" y1="12.5" x2="47.5" y2="47.5" stroke="#e53935" strokeWidth={5.5} strokeLinecap="round" />
          </Svg>
        </View>
      </Pressable>

      {/* Kapat: basınca ana ekrandan kaybolur */}
      <Pressable
        onPress={onDismiss}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Close"
        style={styles.closeBtn}
      >
        <Svg width={10} height={10} viewBox="0 0 10 10">
          <Line x1="1.5" y1="1.5" x2="8.5" y2="8.5" stroke="#ffffff" strokeWidth={2} strokeLinecap="round" />
          <Line x1="8.5" y1="1.5" x2="1.5" y2="8.5" stroke="#ffffff" strokeWidth={2} strokeLinecap="round" />
        </Svg>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  // Çarpı rozeti sınırlar içinde kalsın diye (Android dokunma) sağ ve üstte boşluk bırakılır.
  wrap: {
    paddingTop: X_SIZE / 2,
    paddingRight: X_SIZE / 2,
  },
  pressed: { transform: [{ scale: 0.95 }], opacity: 0.92 },
  ring: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 2.5,
    borderColor: 'rgba(255,255,255,0.65)',
    backgroundColor: 'rgba(120,180,230,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtn: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: X_SIZE,
    height: X_SIZE,
    borderRadius: X_SIZE / 2,
    backgroundColor: '#0b2a52',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});