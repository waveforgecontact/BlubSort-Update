import * as AppleAuthentication from 'expo-apple-authentication';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import {
  deleteCloudAccount,
  isAppleUser,
  signInWithApple,
  signInWithGoogle,
  signOutCloud,
  useCloudUser,
} from '@/services/cloudSave';

// Resmi çok renkli Google "G" logosu (marka kuralı: renkleri değiştirilmez).
function GoogleG({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <Path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <Path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <Path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </Svg>
  );
}

// Rozetin köşesinde "bağlı" göstergesi.
function CheckDot() {
  return (
    <View style={styles.checkDot}>
      <Svg width={10} height={10} viewBox="0 0 24 24">
        <Path
          d="M5 12.5l4.5 4.5L19 7.5"
          fill="none"
          stroke="#ffffff"
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

// Apple ile girişte Google logosu yerine gösterilen bulut ikonu.
function CloudIcon({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M7 18a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 10a4 4 0 0 1-.5 8H7z"
        fill="#4fc3f7"
      />
    </Svg>
  );
}

// Ayarlar ekranına eklenen "hesap bağla" kartı.
export function CloudSaveSection() {
  const { t } = useTranslation();
  const user = useCloudUser();
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      const err = e as { code?: string; message?: string };
      console.warn('[cloudSave]', err.code, err.message);
      const base = t('cloud.error', { defaultValue: 'Something went wrong. Check your connection and try again.' });
      // Geçici teşhis: hata kodu başlıkta kesilmesin diye mesaj kısmında gösterilir.
      Alert.alert(base, `${err.code ?? ''} ${err.message ?? ''}`.trim() || undefined);
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = () =>
    Alert.alert(
      t('cloud.deleteTitle', { defaultValue: 'Delete account?' }),
      t('cloud.deleteBody', {
        defaultValue: 'Your cloud save and account will be deleted. Progress on this device stays.',
      }),
      [
        { text: t('cloud.cancel', { defaultValue: 'Cancel' }), style: 'cancel' },
        {
          text: t('cloud.delete', { defaultValue: 'Delete' }),
          style: 'destructive',
          onPress: () => void run(deleteCloudAccount),
        },
      ]
    );

  const signInLabel = t('cloud.signIn', { defaultValue: 'Sign in with Google' });

  return (
    <View style={[styles.card, user ? styles.cardOn : styles.cardOff]}>
      <View style={styles.header}>
        <View style={styles.badge}>
          {(user ? isAppleUser(user) : Platform.OS === 'ios') ? (
            <CloudIcon size={28} />
          ) : (
            <GoogleG size={26} />
          )}
          {user ? <CheckDot /> : null}
        </View>
        <View style={styles.headerTexts}>
          <Text style={styles.title}>{t('cloud.title', { defaultValue: 'Save your progress' })}</Text>
          <Text style={styles.hint}>
            {user
              ? t('cloud.signedInAs', { name: user.email ?? user.displayName ?? '', defaultValue: 'Signed in as {{name}}' })
              : Platform.OS === 'ios'
                ? t('cloud.hintIos', { defaultValue: 'Sign in to keep your progress on a new phone.' })
                : t('cloud.hint', { defaultValue: 'Link your Google account to keep your progress on a new phone.' })}
          </Text>
        </View>
      </View>

      {user ? (
        <View style={styles.row}>
          <Pressable
            disabled={busy}
            onPress={() => void run(signOutCloud)}
            style={({ pressed }) => [styles.btn, styles.btnGold, pressed && styles.pressed, busy && styles.dim]}
          >
            <Text style={styles.btnGoldText}>{t('cloud.signOut', { defaultValue: 'Sign out' })}</Text>
          </Pressable>
          <Pressable
            disabled={busy}
            onPress={confirmDelete}
            style={({ pressed }) => [styles.btn, styles.btnGhost, pressed && styles.pressed, busy && styles.dim]}
          >
            <Text style={styles.btnGhostText}>{t('cloud.deleteAccount', { defaultValue: 'Delete account' })}</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.signInButtons}>
          {Platform.OS === 'ios' ? (
            <AppleAuthentication.AppleAuthenticationButton
              buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
              buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
              cornerRadius={14}
              style={styles.btnApple}
              onPress={() => void run(signInWithApple)}
            />
          ) : null}
          <Pressable
            disabled={busy}
            onPress={() => void run(signInWithGoogle)}
            accessibilityRole="button"
            accessibilityLabel={signInLabel}
            style={({ pressed }) => [styles.btn, styles.btnGoogle, pressed && styles.pressed, busy && styles.dim]}
          >
            <GoogleG size={22} />
            <Text style={styles.btnGoogleText}>{signInLabel}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 12,
    backgroundColor: 'rgba(6,28,58,0.7)',
    borderWidth: 2,
    borderRadius: 22,
    padding: 14,
  },
  // Bağlı değilken kart dikkat çeker: aqua kenarlık ve hafif parlama.
  cardOff: {
    borderColor: 'rgba(79,195,247,0.65)',
    shadowColor: '#4fc3f7',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
  cardOn: {
    borderColor: 'rgba(129,199,132,0.5)',
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerTexts: { flex: 1, gap: 2 },
  badge: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkDot: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#43a047',
    borderWidth: 2,
    borderColor: '#0b3d5c',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 17, fontWeight: '900', color: '#ffffff' },
  hint: { fontSize: 13, lineHeight: 17, color: '#d3e4ef' },
  row: { flexDirection: 'row', gap: 10 },
  btn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 14,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  signInButtons: { gap: 10 },
  btnApple: { height: 52, alignSelf: 'stretch' },
  // Google'ın standart beyaz düğme görünümü.
  btnGoogle: {
    // Dikey dizilimde btn'deki flex: 1 düğmeyi ezmesin.
    flex: 0,
    minHeight: 52,
    backgroundColor: '#ffffff',
    borderBottomColor: '#b9c4cf',
    flexDirection: 'row',
    gap: 10,
  },
  btnGoogleText: { fontSize: 16, fontWeight: '800', color: '#1f1f1f' },
  btnGold: { backgroundColor: '#ffd54f', borderBottomColor: '#c99a14' },
  btnGoldText: { fontSize: 15, fontWeight: '900', color: '#4a3500' },
  btnGhost: { backgroundColor: 'rgba(255,255,255,0.14)', borderBottomColor: 'rgba(255,255,255,0.07)' },
  btnGhostText: { fontSize: 14, fontWeight: '800', color: '#ffab91' },
  pressed: { transform: [{ translateY: 3 }], opacity: 0.92 },
  dim: { opacity: 0.5 },
});