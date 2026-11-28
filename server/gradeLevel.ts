export type GradeTier = 'JHS' | 'SHS' | 'Kolehiyo' | 'Pangkalahatan';

/** Maps a free-text student Baitang/Antas value to its educational level tier. */
export function inferGradeTier(rawGradeLevel: string | null | undefined): GradeTier {
  const val = (rawGradeLevel ?? '').trim().toLowerCase();
  if (!val) return 'Pangkalahatan';

  if (/\b(11|12)\b|shs|senior\s*high|stem|humss|abm|tvl|gas/i.test(val)) {
    return 'SHS';
  }
  if (
    /kolehiyo|college|unibersidad|university|tertiary|(?:1st|2nd|3rd|4th)\s*y(?:ear|r)?|\byear\s*[1-5]\b|\bbs[a-z]{1,6}\b|\b(?:ab|ba)\s+[a-z]{2,}\b|\b(?:ab|ba|bped|btled)\b|educ|nursing|engineering/i.test(
      val
    )
  ) {
    return 'Kolehiyo';
  }
  if (/\b([1-9]|10)\b|baitang|grade|jhs|junior\s*high|hayskul|high\s*school|elem/i.test(val)) {
    return 'JHS';
  }
  return 'Pangkalahatan';
}

export function getGradeTierLabel(tier: GradeTier): string {
  if (tier === 'JHS') return 'Junior High (Baitang 7–10)';
  if (tier === 'SHS') return 'Senior High (Baitang 11–12)';
  if (tier === 'Kolehiyo') return 'Kolehiyo';
  return 'Pangkalahatan';
}
