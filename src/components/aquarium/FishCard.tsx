import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { FishSprite } from '@/components/puzzle/FishSprite';
import { FISH } from '@/data';
import { FISH_NAME_MAX, MAX_FAVORITES, useGameStore } from '@/store/gameStore';

const DAY_MS = 86400000;

// Balık kartı: isim verme, favori yapma, kaç gündür seninle ve kaç kez beslendiği.
export function FishCard({ id, onClose }: { id: number; onClose: () => void }) {
  const { t } = useTranslation();
  const fish = FISH.find((f) => f.id === id);
  const bond = useGameStore((s) => s.fishBond[id]);
  const renameFish = useGameStore((s) => s.renameFish);
  const toggleFavorite = useGameStore((s) => s.toggleFavorite);
  const [name, setName] = useState(bond?.name ?? '');
  const [full, setFull] = useState(false);

  if (!fish) return null;

  const days = Math.floor((Date.now() - (bond?.since ?? Date.now())) / DAY_MS) + 1;
  const close = () => {
    renameFish(id, name);
    onClose();
  };

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={close}>
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <Pressable style={styles.backdrop} onPress={close} />
        <View style={styles.card}>
          <FishSprite id={id} width={120} tail={false} />
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            onEndEditing={() => renameFish(id, name)}
            placeholder={t('fishCard.namePlaceholder', { defaultValue: 'Give me a name ✎' })}
            placeholderTextColor="rgba(255,255,255,0.45)"
            maxLength={FISH_NAME_MAX}
            returnKeyType="done"
          />
          <Text style={styles.species}>
            {fish.name} · {t(`rarity.${fish.rarity}`)}
          </Text>

          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{days}</Text>
              <Text style={styles.statLabel}>
                {t('fishCard.days', { defaultValue: 'days with you' })}
              </Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{bond?.fed ?? 0}</Text>
              <Text style={styles.statLabel}>
                {t('fishCard.fed', { defaultValue: 'times fed' })}
              </Text>
            </View>
          </View>

          <Pressable
            style={[styles.favBtn, bond?.fav && styles.favBtnOn]}
            onPress={() => setFull(!toggleFavorite(id))}
          >
            <Text style={styles.favText}>
              {bond?.fav
                ? t('fishCard.favOn', { defaultValue: '♥ Favorite' })
                : t('fishCard.favOff', { defaultValue: '♡ Add to favorites' })}
            </Text>
          </Pressable>
          {full && (
            <Text style={styles.warn}>
              {t('fishCard.favFull', {
                n: MAX_FAVORITES,
                defaultValue: 'You can have up to {{n}} favorites',
              })}
            </Text>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(3,14,30,0.7)' },
  card: {
    width: '100%',
    maxWidth: 340,
    alignItems: 'center',
    gap: 10,
    padding: 20,
    borderRadius: 24,
    backgroundColor: '#0e3a5f',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  input: {
    alignSelf: 'stretch',
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '800',
    color: '#ffffff',
    borderBottomWidth: 2,
    borderBottomColor: 'rgba(255,255,255,0.25)',
    paddingVertical: 6,
  },
  species: { color: 'rgba(255,255,255,0.7)', fontSize: 13, fontWeight: '700' },
  stats: { flexDirection: 'row', gap: 12, alignSelf: 'stretch' },
  stat: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  statValue: { color: '#ffd54f', fontSize: 20, fontWeight: '900' },
  statLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 12, fontWeight: '700' },
  favBtn: {
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 9,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  favBtnOn: { backgroundColor: '#ff6f91' },
  favText: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
  warn: { color: '#ffcc80', fontSize: 12, fontWeight: '700' },
});