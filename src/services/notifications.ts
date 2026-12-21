import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { HUNGRY_AFTER_H } from '@/game/fishMood';

const REMINDER_ID = 'feed-reminder';
const CHANNEL_ID = 'fish-feeding';
const HOUR_MS = 3600000;

// Bildirim, kullanıcı uygulamayı açtıktan en az bu kadar sonra gelir (arka arkaya bildirim olmasın).
const MIN_DELAY_MS = 6 * HOUR_MS;
// Gece rahatsız etmemek için: bu saatler arasına denk gelirse sabah 09:00'a ertelenir.
const QUIET_START_H = 22;
const QUIET_END_H = 9;

type Message = { title: string; body: string };
// named: {name} yerine balığın oyuncunun verdiği ismi yazılır.
type Texts = { channel: string; messages: Message[]; named: Message[] };
type Lang = 'en' | 'tr' | 'de' | 'es' | 'fr' | 'pt';

// Seçili oyun diline göre bildirim metinleri. Bilinmeyen dilde İngilizce kullanılır.
const TEXTS: Record<Lang, Texts> = {
  en: {
    channel: 'Fish feeding',
    messages: [
      { title: 'Your fish are hungry 🐟', body: 'They are waiting for you. Come feed them!' },
      { title: 'Tummies are rumbling 💙', body: 'Your aquarium misses you. Time for a snack!' },
      { title: 'Psst… 🫧', body: 'Your fish are getting hungry. Drop by and feed them.' },
    ],
    named: [
      { title: '{name} misses you 🥺', body: 'Come say hi and bring a snack!' },
      { title: '{name} is waiting for you 💙', body: 'Stop by your aquarium.' },
      { title: 'A bubble from {name} 🫧', body: '“Where have you been?”' },
    ],
  },
  tr: {
    channel: 'Balık besleme',
    messages: [
      { title: 'Balıkların acıktı 🐟', body: 'Seni bekliyorlar. Gel de besle!' },
      { title: 'Karınlar zil çalıyor 💙', body: 'Akvaryumun seni özledi. Atıştırma zamanı!' },
      { title: 'Psst… 🫧', body: 'Balıkların acıkmaya başladı. Uğrayıp besler misin?' },
    ],
    named: [
      { title: '{name} seni özledi 🥺', body: 'Gel bir selam ver, yanında yem de getir!' },
      { title: '{name} seni bekliyor 💙', body: 'Akvaryumuna bir uğra.' },
      { title: '{name} sana baloncuk yolladı 🫧', body: '“Neredesin?” diyor.' },
    ],
  },
  de: {
    channel: 'Fische füttern',
    messages: [
      { title: 'Deine Fische haben Hunger 🐟', body: 'Sie warten auf dich. Komm und füttere sie!' },
      { title: 'Die Bäuche knurren 💙', body: 'Dein Aquarium vermisst dich. Snackzeit!' },
      { title: 'Psst… 🫧', body: 'Deine Fische bekommen Hunger. Schau vorbei.' },
    ],
    named: [
      { title: '{name} vermisst dich 🥺', body: 'Sag Hallo und bring Futter mit!' },
      { title: '{name} wartet auf dich 💙', body: 'Schau in deinem Aquarium vorbei.' },
      { title: 'Ein Bläschen von {name} 🫧', body: '„Wo bleibst du?“' },
    ],
  },
  es: {
    channel: 'Comida de los peces',
    messages: [
      { title: 'Tus peces tienen hambre 🐟', body: 'Te están esperando. ¡Ven a alimentarlos!' },
      { title: 'Suenan las barrigas 💙', body: 'Tu acuario te echa de menos. ¡Hora de merendar!' },
      { title: 'Psst… 🫧', body: 'A tus peces les está entrando hambre. Pásate.' },
    ],
    named: [
      { title: '{name} te echa de menos 🥺', body: '¡Ven a saludar y trae comida!' },
      { title: '{name} te está esperando 💙', body: 'Pásate por tu acuario.' },
      { title: 'Una burbuja de {name} 🫧', body: '«¿Dónde estás?»' },
    ],
  },
  fr: {
    channel: 'Repas des poissons',
    messages: [
      { title: 'Tes poissons ont faim 🐟', body: 'Ils t\'attendent. Viens les nourrir !' },
      { title: 'Les ventres gargouillent 💙', body: 'Ton aquarium s\'ennuie de toi. C\'est l\'heure du goûter !' },
      { title: 'Psst… 🫧', body: 'Tes poissons commencent à avoir faim. Passe les voir.' },
    ],
    named: [
      { title: '{name} s\'ennuie de toi 🥺', body: 'Viens dire bonjour avec à manger !' },
      { title: '{name} t\'attend 💙', body: 'Passe voir ton aquarium.' },
      { title: 'Une bulle de {name} 🫧', body: '« Tu es où ? »' },
    ],
  },
  pt: {
    channel: 'Alimentação dos peixes',
    messages: [
      { title: 'Seus peixes estão com fome 🐟', body: 'Eles esperam por você. Venha alimentá-los!' },
      { title: 'As barrigas estão roncando 💙', body: 'Seu aquário sente sua falta. Hora do lanche!' },
      { title: 'Psst… 🫧', body: 'Seus peixes estão ficando com fome. Passe por aqui.' },
    ],
    named: [
      { title: '{name} está com saudade 🥺', body: 'Venha dar um oi e traga um petisco!' },
      { title: '{name} está esperando você 💙', body: 'Passe no seu aquário.' },
      { title: 'Uma bolha de {name} 🫧', body: '“Cadê você?”' },
    ],
  },
};

function textsFor(lang: string): Texts {
  const code = lang.toLowerCase().slice(0, 2);
  return code in TEXTS ? TEXTS[code as Lang] : TEXTS.en;
}

type Bond = Record<number, { name?: string; fav?: boolean }>;

// İsimli balıklardan birini seçer; favoriler önceliklidir. İsimli balık yoksa undefined döner.
function pickName(fishIds: number[], bond: Bond): string | undefined {
  const named = fishIds.filter((id) => bond[id]?.name);
  const favs = named.filter((id) => bond[id]?.fav);
  const pool = favs.length ? favs : named;
  return pool.length ? bond[pool[Math.floor(Math.random() * pool.length)]]?.name : undefined;
}

// Sessiz saatlere denk gelen zamanı sabah 09:00'a taşır.
function avoidQuietHours(ts: number): number {
  const d = new Date(ts);
  const h = d.getHours();
  if (h >= QUIET_START_H) {
    d.setDate(d.getDate() + 1);
    d.setHours(QUIET_END_H, 0, 0, 0);
  } else if (h < QUIET_END_H) {
    d.setHours(QUIET_END_H, 0, 0, 0);
  }
  return d.getTime();
}

async function ensureChannel(lang: string): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: textsFor(lang).channel,
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

// İzin ister. Android 13+ için kanal, izin isteğinden önce oluşturulmalıdır.
export async function requestNotificationPermission(lang = 'en'): Promise<boolean> {
  try {
    await ensureChannel(lang);
    const cur = await Notifications.getPermissionsAsync();
    if (cur.granted) return true;
    if (!cur.canAskAgain) return false;
    const res = await Notifications.requestPermissionsAsync();
    return res.granted;
  } catch {
    return false;
  }
}

type SyncArgs = {
  lastFed: Record<number, number>;
  fishIds: number[];
  enabled: boolean;
  lang: string;
  bond?: Bond;
};

// Tek bir "balıklar acıkacak" bildirimi planlar: henüz acıkmamış balıklardan en erken acıkacak olanın
// zamanına göre. Her çağrıda eskisi iptal edilip yenisi kurulur (besleme, dil değişimi, ayar kapatma).
export async function syncFeedReminder({
  lastFed,
  fishIds,
  enabled,
  lang,
  bond = {},
}: SyncArgs): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(REMINDER_ID);
    if (!enabled || fishIds.length === 0) return;

    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return;

    const now = Date.now();
    const upcoming = fishIds
      .map((id) => lastFed[id])
      .filter((v): v is number => v !== undefined)
      .map((v) => v + HUNGRY_AFTER_H * HOUR_MS)
      .filter((t) => t > now);
    if (upcoming.length === 0) return;

    const at = avoidQuietHours(Math.max(Math.min(...upcoming), now + MIN_DELAY_MS));

    await ensureChannel(lang);
    const { messages, named } = textsFor(lang);
    const name = pickName(fishIds, bond);
    const list = name ? named : messages;
    const msg = list[Math.floor(Math.random() * list.length)];
    // Fonksiyonla değiştirme: isimdeki "$" gibi karakterler olduğu gibi kalsın.
    const fill = (text: string) => text.replace('{name}', () => name ?? '');

    await Notifications.scheduleNotificationAsync({
      identifier: REMINDER_ID,
      content: { title: fill(msg.title), body: fill(msg.body) },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(at),
        channelId: CHANNEL_ID,
      },
    });
  } catch {
    // Bildirim planlanamazsa oyun etkilenmesin.
  }
}