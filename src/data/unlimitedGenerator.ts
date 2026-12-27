import type { Audience, QuestionCategory, QuestionItem } from '../types';

const list = (s: string) => s.split('|');

// Every template is joined with every topic, so each sentence is different
const BANK: Record<string, [string[], string[]]> = {
  Fun: [
    list('What is your favourite {x}, and why?|Which {x} do you think I would choose?|What {x} reminds you of me?|Describe your dream {x}.|What {x} did you love as a child?|Which {x} should we try together?|What is the funniest {x} story you have?|Which {x} would you never choose?|If I surprised you with any {x}, which should it be?|What {x} matches your personality?|Which {x} do you think everyone overrates?'),
    list('snack|movie|song|dessert|holiday spot|game|outfit|cartoon|restaurant|drink|festival|TV show|weekend plan|gift|street food|hobby|phone app|season|breakfast|road trip|dance step|pet|superpower|book|ice cream flavour|nickname|photo|sport|celebration|costume|teacher|actor|singer|city|fruit|vegetable|car|bike|shop|cafe|emoji|meme|board game|comedy scene|wallpaper|perfume|shoe|chocolate|juice|picnic spot'),
  ],
  Deep: [
    list('What has {x} taught you about yourself?|When did you last think seriously about {x}?|What do people get wrong about {x}?|How has your view of {x} changed?|What did your family teach you about {x}?|What would you tell your younger self about {x}?|What is hardest for you about {x}?|Who changed the way you see {x}?|What do you wish I understood about your view of {x}?|What is one question you still have about {x}?'),
    list('failure|friendship|family|money|success|loneliness|trust|change|time|love|school|work|patience|honesty|forgiveness|fear|hope|growing up|distance|kindness|respect|freedom|health|silence|anger|pride|luck|happiness|career|marriage|home|goodbyes|promises|apologies|jealousy|gratitude|stress|courage|faith|privacy|loyalty|memories|dreams'),
  ],
  Memories: [
    list('What is your happiest memory of {x}?|What is your funniest memory of {x}?|What is your earliest memory of {x}?|What is your most embarrassing memory of {x}?|What is your most peaceful memory of {x}?|What is your proudest memory of {x}?|What is your strangest memory of {x}?|What is your sweetest memory of {x}?|Which memory of {x} would you love to relive?'),
    list('school|a birthday|a trip|your home|a festival|a rainy day|a wedding|your first phone|summer holidays|a best friend|an exam|cooking|a night out|a childhood game|a long journey|a teacher|a neighbour|shopping|a surprise|us|your first job|a power cut|a school trip|a cousin|your grandparents|a lost item|a prize|a train ride|a market|a beach|a prank|a first day'),
  ],
  Flirty: [
    list('How much does {x} matter to you in a partner?|What kind of {x} wins your heart?|What do you secretly notice about someone’s {x}?|What do you like about my {x}?|What would you change about my {x}?|When did someone’s {x} last make you smile?|Describe the perfect {x} in three words.|Has anyone’s {x} ever given you butterflies?'),
    list('smile|voice|laugh|style|sense of humour|way of texting|kindness|confidence|eye contact|compliment|caring side|patience|music taste|hug|honesty|hairstyle|manners|listening|ambition|cooking|dressing|teasing|support|honest advice'),
  ],
  Secret: [
    list('What have you never told anyone about {x}?|What do you sometimes pretend about {x}?|What is your unpopular opinion about {x}?|What small confession can you make about {x}?|What do you secretly enjoy about {x}?|What secretly annoys you about {x}?|What secret wish do you have about {x}?|What did you once hide about {x}?'),
    list('food|your sleep|your phone|school|your family|shopping|movies|exams|your crush|social media|money|your childhood|your room|texting|birthdays|friendships|food orders|selfies|alarms|homework|gifts|parties|cleaning|gossip'),
  ],
};

// Each of these compares two different topics, which gives thousands more questions
const PAIRS: Record<string, string[]> = {
  Fun: list('Which would you give up first, your favourite {x} or your favourite {y}?|Which says more about a person, their favourite {x} or their favourite {y}?|Which should we pick together first: a {x} or a {y}?|Which would you trust me to choose, your {x} or your {y}?|Which has the better story in your life, a {x} or a {y}?|Which would you spend more money on, a {x} or a {y}?'),
  Deep: list('Which matters more to you right now, {x} or {y}?|Which is harder for you to talk about, {x} or {y}?|Which has shaped you more, {x} or {y}?'),
  Memories: list('Which brings back stronger memories, {x} or {y}?|Which would you rather relive, a memory of {x} or of {y}?'),
  Flirty: list('Which wins your heart faster, someone’s {x} or their {y}?'),
  Secret: list('Which would you rather keep private, the truth about {x} or about {y}?'),
};

const pairQuestions = (cat: string) =>
  BANK[cat][1].flatMap((x, i) =>
    BANK[cat][1].slice(i + 1).flatMap((y) =>
      PAIRS[cat].map((t) => ({ cat, text: t.replace('{x}', x).replace('{y}', y) })),
    ),
  );

// A small challenge added to each card: 8 ways to answer every question
const STYLES = list('Answer in one word.|Answer with a short story.|Answer using only emojis first.|Guess their answer first.|Answer in 10 seconds.|Give your top three.|Explain why in one line.|Both answer together.');
const plain = (text: string) => text.toLowerCase().split(' · ')[0];

const KEY = 'duovibe_seen';
export const seenQuestions = (): Set<string> => {
  try {
    return new Set<string>(JSON.parse(localStorage.getItem(KEY) || '[]'));
  } catch {
    return new Set<string>();
  }
};

export function markSeen(text?: string) {
  if (!text) return;
  const all = seenQuestions().add(plain(text));
  try {
    localStorage.setItem(KEY, JSON.stringify([...all]));
  } catch { /* storage full */ }
}

export function generateUnlimitedQuestions(
  audience: Audience,
  category: QuestionCategory,
  count: number,
  existingTexts: Set<string>,
): QuestionItem[] {
  const seen = seenQuestions();
  // Flirty cards are only for partners
  const allowed = Object.keys(BANK).filter((c) => audience === 'couple' || c !== 'Flirty');
  const cats = allowed.includes(category) ? [category as string] : allowed;
  const pool = cats.flatMap((cat) =>
    [
      ...BANK[cat][0].flatMap((t) => BANK[cat][1].map((x) => ({ cat, text: t.replace('{x}', x) }))),
      ...pairQuestions(cat),
    ],
  );
  let fresh = pool.filter((q) => !seen.has(q.text.toLowerCase()) && !existingTexts.has(q.text.toLowerCase()));
  // Only after every question has been used does the list start again
  if (fresh.length === 0) fresh = pool;

  const results: QuestionItem[] = [];
  while (results.length < count && fresh.length > 0) {
    const [q] = fresh.splice(Math.floor(Math.random() * fresh.length), 1);
    existingTexts.add(q.text.toLowerCase());
    const card = `${q.text} · ${STYLES[Math.floor(Math.random() * STYLES.length)]}`;
    results.push({
      id: `gen_${q.text}`,
      text: card,
      audience,
      category: q.cat as QuestionItem['category'],
      intensity: q.cat === 'Deep' ? 'warm' : 'chill',
      isGenerated: true,
    });
  }
  return results;
}
