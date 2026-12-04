// Детерміноване перемішування за seed сесії: порядок майстрів однаковий для одного учасника
// і різний для різних учасників, щоб вибір не залежав від позиції в списку.
function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T extends { slug: string }>(items: T[], seed: number): T[] {
  const arr = [...items].sort((a, b) => a.slug.localeCompare(b.slug));
  const rnd = mulberry32(seed);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
