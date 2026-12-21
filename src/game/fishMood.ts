// Balık ruh hali: son beslenmeden geçen süreye göre hesaplanır, state'te tutulmaz.
export type Mood = 'happy' | 'hungry' | 'sad';

const HOUR_MS = 3600000;

// Cömert süreler: 8 saat sonra aç, 24 saat sonra mutsuz. Balık ölmez, beslenince hemen düzelir.
export const HUNGRY_AFTER_H = 8;
export const SAD_AFTER_H = 24;

// "Hepsini besle" kaç yem harcar (aç/mutsuz kaç balık olursa olsun sabit).
export const FEED_ALL_COST = 1;

export function getMood(lastFedAt: number | undefined, now: number = Date.now()): Mood {
  // Kaydı olmayan balık mutlu sayılır (ensureFed ilk açılışta kaydı oluşturur).
  if (lastFedAt === undefined) return 'happy';
  // Telefon saati geriye alınırsa negatif süre çıkmasın.
  const hours = Math.max(0, now - lastFedAt) / HOUR_MS;
  if (hours < HUNGRY_AFTER_H) return 'happy';
  if (hours < SAD_AFTER_H) return 'hungry';
  return 'sad';
}