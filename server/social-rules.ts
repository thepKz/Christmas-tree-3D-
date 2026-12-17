export const durations = {
  hands: 0, hug: 5, sit: 0, dance: 24, throw: 3.6, build: 5.5, lantern: 7, photo: 6, write: 4,
  carry: 0, gift: 8, stars: 0, kiss: 6,
};
export type Activity = keyof typeof durations;
export const invitationMs = 10_000;
export const radius = 1.5;
export const filters = ['winter', 'amber', 'silver'] as const;
export type Filter = typeof filters[number];
export type Anchor = { x: number; z: number; yaw: number };
export type Keepsake = Anchor & { kind: 'build' | 'write'; text: string };
export type Pair = Anchor & {
  id: string; kind: Activity; mine: boolean; active: boolean; text: string; reply: string;
  filter: Filter; lead: 'her' | 'him';
};

export function cleanText(value: unknown, max = 200) {
  if (typeof value !== 'string' || /[\ud800-\udfff]/u.test(value)) return '';
  const text = value.normalize('NFC').replace(/[\p{Cc}\u2028-\u202e\u2066-\u2069]/gu, ' ')
    .replace(/[\u00b7\u2014]/gu, ',').trim();
  return Array.from(text).length <= max && /[^\p{Z}\p{Cf}]/u.test(text) ? text : '';
}
