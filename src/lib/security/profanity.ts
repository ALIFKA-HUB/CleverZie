const LEETSPEAK_MAP: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
};

const BLOCKED_WORDS = new Set([
  'anjing',
  'anjir',
  'anjrit',
  'anjay',
  'asu',
  'babi',
  'bajingan',
  'bangsat',
  'bego',
  'bencong',
  'berak',
  'brengsek',
  'cok',
  'colmek',
  'coli',
  'cunt',
  'dick',
  'ewe',
  'faggot',
  'fuck',
  'fucking',
  'goblok',
  'goblog',
  'jablay',
  'jancok',
  'jancuk',
  'jembut',
  'kafir',
  'kampret',
  'keparat',
  'kimak',
  'kontol',
  'kunyuk',
  'lonte',
  'memek',
  'monyet',
  'ngentot',
  'ngewe',
  'nigga',
  'nigger',
  'pantek',
  'peju',
  'pelacur',
  'pepek',
  'perek',
  'pukimak',
  'pussy',
  'shit',
  'sialan',
  'sundal',
  'tai',
  'taik',
  'tempik',
  'titit',
  'toket',
  'tolol',
  'bitch',
  'asshole',
]);

const SUFFIXES = ['nya', 'mu', 'ku', 'lah', 'kah', 'an', 'in'];

function normalizeToken(rawToken: string): string {
  const stripped = rawToken.toLowerCase().replace(/[^a-z0-9]/g, '');
  let mapped = '';
  for (const ch of stripped) {
    mapped += LEETSPEAK_MAP[ch] ?? ch;
  }
  return mapped;
}

function isBlockedWord(token: string): boolean {
  if (!token) return false;
  if (BLOCKED_WORDS.has(token)) return true;

  // Collapse consecutive duplicate characters (e.g. anjiiing -> anjing)
  const collapsed = token.replace(/(.)\1+/g, '$1');
  if (BLOCKED_WORDS.has(collapsed)) return true;

  for (const suffix of SUFFIXES) {
    if (token.length > suffix.length + 2 && token.endsWith(suffix)) {
      const stem = token.slice(0, -suffix.length);
      if (BLOCKED_WORDS.has(stem)) return true;
    }
  }

  return false;
}

/**
 * Checks whether input text contains Indonesian/English profanity or slurs
 * after normalizing case, leetspeak digits, and inline punctuation separators.
 */
export function containsProfanity(text: string): boolean {
  if (!text) return false;

  const rawTokens = text.trim().split(/\s+/);
  const normalizedTokens = rawTokens.map(normalizeToken).filter(Boolean);

  for (const token of normalizedTokens) {
    if (isBlockedWord(token)) {
      return true;
    }
  }

  // Detect single-character obfuscation separated by spaces (e.g. "a n j i n g").
  let singleCharRun = '';
  for (const token of normalizedTokens) {
    if (token.length === 1) {
      singleCharRun += token;
    } else {
      if (singleCharRun.length >= 3 && isBlockedWord(singleCharRun)) {
        return true;
      }
      singleCharRun = '';
    }
  }
  if (singleCharRun.length >= 3 && isBlockedWord(singleCharRun)) {
    return true;
  }

  return false;
}
