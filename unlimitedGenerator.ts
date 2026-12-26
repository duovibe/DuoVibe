import type { Audience, QuestionCategory, QuestionItem } from '../types';

const OPENERS: Record<Audience, string[]> = {
  'female-bff': [
    'Honestly bestie,',
    'Between just us girls,',
    'No filter:',
    'Be super real with me—',
    'Late-night bestie check:',
    'Spill the truth:',
    'Quick heart check—',
    'If we’re keeping it 100,',
  ],
  'male-bff': [
    'Real talk bro,',
    'No cap—',
    'Between us:',
    'Honest check:',
    'Be straight with me—',
    'Zero judgment:',
    'Throwback check:',
    'Late-night squad talk:',
  ],
  couple: [
    'Just you and me:',
    'Be completely honest love—',
    'Heart-to-heart:',
    'Quick vibe check—',
    'If you whisper the truth,',
    'Our secret round:',
    'Before the night ends,',
    'Soft question for you—',
  ],
  deep: [
    'When the room goes quiet,',
    'Looking back clearly,',
    'In your most honest moment,',
    'Without rushing the answer,',
    'Deep down,',
    'If nothing held you back,',
    'At this stage of life,',
    'Truly speaking,',
  ],
};

const CORES: Record<Exclude<QuestionCategory, 'All'>, string[]> = {
  Fun: [
    'what completely random talent do you secretly think you’d crush at',
    'which chaotic side-quest would you instantly drag me into',
    'what hilarious red flag in a movie makes you laugh every single time',
    'what weird food combination do you defend like it’s fine dining',
    'what tiny habit of mine gives away my exact mood within seconds',
    'which reality TV challenge would either crown us legends or humble us fast',
    'what song could magically turn a boring car ride into a mini concert',
    'which fictional universe would we accidentally get kicked out of first',
  ],
  Deep: [
    'what quiet lesson took you the longest to finally accept',
    'what kind of loyalty matters more to you than grand gestures',
    'when do you feel the most like your truest, unmasked self',
    'what heavy expectation from other people are you finally ready to drop',
    'how can I show up better for you on your hardest weeks',
    'what small boundary instantly protects your peace the most',
    'what emotion do you usually hide behind humor or staying busy',
    'what makes you trust someone enough to tell them the messy truth',
  ],
  Flirty: [
    'what tiny gesture instantly gives you butterflies without even trying',
    'what compliment secretly lives rent-free in your head',
    'what kind of eye contact or smile completely ruins your focus',
    'what playful tease works on you way faster than you admit',
    'what song sets the exact mood you love for a late-night drive',
    'what effortless energy draws you toward someone right away',
    'what spontaneous midnight plan would you say yes to immediately',
    'what romantic detail feels understated yet unforgettable',
  ],
  Memories: [
    'what tiny shared laugh from our past still catches you off guard',
    'what totally unplanned day turned into one of your favorite memories',
    'what song instantly teleports you back to a golden summer',
    'what old screenshot or photo still makes you smile for no reason',
    'when did you realize we just effortlessly "got" each other',
    'what midnight snack run or detour ended up being iconic',
    'what silly mistake from a while ago is pure comedy today',
    'what exact vibe do you wish we could bottle up and revisit anytime',
  ],
  'Hot Takes': [
    'what popular trend do you quietly think is totally overrated',
    'what green flag do people sleep on way too often',
    'what texting habit should honestly be banned forever',
    'what classic piece of advice actually doesn’t work in real life',
    'what tiny habit instantly tells you a lot about someone’s character',
    'is leaving someone on read worse than replying dryly two days later',
    'what overrated first-date spot deserves to be retired',
    'should close friends always give brutal honesty or gentle honesty first',
  ],
  Dreams: [
    'what city would you wake up in tomorrow if flights were free',
    'what creative project do you secretly want to launch one day',
    'what milestone would make your younger self jump out of their seat',
    'what peaceful routine do you hope becomes your everyday normal',
    'what adventure belongs right at the very top of your bucket list',
    'what skill do you want to brag about mastering next year',
    'what dream home detail are you weirdly obsessed with having',
    'what memory do you want to create together before the year ends',
  ],
  Childhood: [
    'what cartoon or childhood show shaped your humor the most',
    'what ridiculous playground rule did everyone treat like law',
    'what treat or snack instantly tastes like Saturday morning nostalgia',
    'what harmless lie did you totally believe until way too late',
    'what dream job did you enthusiastically announce at age eight',
    'what school-day habit would make us laugh if we saw old video of it',
    'what toy, jersey, or poster meant the whole world to you growing up',
    'what comforting family ritual do you hope you never lose',
  ],
  Secret: [
    'what harmless plot twist have you never quite told the full story about',
    'what guilty-pleasure playlist or show do you keep slightly low-key',
    'what thought did you keep to yourself this week just to stay chill',
    'what wild "what if" scenario crosses your mind late at night',
    'what secret goal are you quietly working toward before telling anyone',
    'what impulse purchase do you refuse to apologize for',
    'what nickname or moment still makes you blush a tiny bit',
    'what funny excuse have you used to dip out of plans early',
  ],
};

const CLOSERS: Record<Audience, string[]> = {
  'female-bff': [
    '?',
    '—and be honest!',
    'right now?',
    'no skipping allowed?',
    'between the two of us?',
    'if I pinky-promise not to judge?',
  ],
  'male-bff': [
    '?',
    '—no dodging!',
    'for real?',
    'if you had to pick one?',
    'right off the top of your head?',
    'without overthinking it?',
  ],
  couple: [
    '?',
    'with me?',
    'tonight?',
    'when you think about us?',
    'if you tell me honestly?',
    '—I’ll answer right after you!',
  ],
  deep: [
    '?',
    'right now?',
    'even if it feels vulnerable?',
    'without editing yourself?',
    'if you could pause time to reflect?',
    '—take your time.',
  ],
};

const ALL_CATEGORIES: Array<Exclude<QuestionCategory, 'All'>> = [
  'Fun',
  'Deep',
  'Flirty',
  'Memories',
  'Hot Takes',
  'Dreams',
  'Childhood',
  'Secret',
];

let genCounter = 0;

/**
 * Generates an endless stream of natural, non-repeating questions tailored to
 * Female Best Friend, Male Best Friend, Couple, or Late Night Deep.
 */
export function generateUnlimitedQuestions(
  audience: Audience,
  category: QuestionCategory,
  count: number,
  existingTexts: Set<string>,
): QuestionItem[] {
  const results: QuestionItem[] = [];
  const openers = OPENERS[audience];
  const closers = CLOSERS[audience];
  let safety = 0;

  while (results.length < count && safety < count * 20) {
    safety++;
    const chosenCat =
      category === 'All'
        ? ALL_CATEGORIES[Math.floor(Math.random() * ALL_CATEGORIES.length)]
        : category;
    const cores = CORES[chosenCat];

    const opener = openers[Math.floor(Math.random() * openers.length)];
    const core = cores[Math.floor(Math.random() * cores.length)];
    const closer = closers[Math.floor(Math.random() * closers.length)];

    const formattedCloser =
      core.endsWith('?') ? '' : closer === '?' ? '?' : closer.startsWith('—') ? `? ${closer}` : ` ${closer}`;
    const rawText = `${opener} ${core}${formattedCloser}`.replace(/\s+\?/g, '?').replace(/\?\?/g, '?');
    const normalized = rawText.toLowerCase();

    if (existingTexts.has(normalized)) continue;
    existingTexts.add(normalized);

    genCounter++;
    results.push({
      id: `gen_${audience}_${chosenCat}_${Date.now()}_${genCounter}`,
      text: rawText,
      audience,
      category: chosenCat,
      intensity: chosenCat === 'Flirty' || chosenCat === 'Secret' ? 'spicy' : chosenCat === 'Deep' ? 'warm' : 'chill',
      isGenerated: true,
    });
  }

  return results;
}
