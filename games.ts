import type { GameMeta, GameRound, GameType, RelationshipMode } from '../types';
import { storage } from '../lib/storage';

export const GAMES: GameMeta[] = [
  {
    id: 'guess-my-vibe',
    title: 'Guess My Vibe',
    shortTitle: 'Guess Vibe',
    tagline: 'Answer yours & guess theirs at the same time',
    description: 'The flagship sync game! Lock in your real pick AND predict what your bestie or partner chose. Reveals side-by-side!',
    accent: 'from-[#F5CDB8] to-[#C86E82]',
    badge: 'MOST LOVED',
    minRounds: 5,
    defaultRounds: 8,
    iconName: 'sparkles',
  },
  {
    id: 'this-or-that',
    title: 'This or That Sync',
    shortTitle: 'This/That',
    tagline: 'Fast swipe-left or swipe-right choices',
    description: 'Rapid-fire binary picks. Swipe left or right simultaneously to see how insanely aligned your instincts really are.',
    accent: 'from-[#F2B5A7] to-[#9B5B82]',
    badge: 'SWIPE GAME',
    minRounds: 6,
    defaultRounds: 10,
    iconName: 'arrow-left-right',
  },
  {
    id: 'whos-more-likely',
    title: "Who's More Likely?",
    shortTitle: 'Most Likely',
    tagline: 'Call each other out simultaneously',
    description: 'Vote for either player in funny, savage, or sweet scenarios. Reveal together and laugh about who won the vote!',
    accent: 'from-[#E9C1A9] to-[#B76E79]',
    badge: 'PARTY HIT',
    minRounds: 5,
    defaultRounds: 8,
    iconName: 'users',
  },
  {
    id: 'would-you-rather',
    title: 'Would You Rather',
    shortTitle: 'Rather',
    tagline: 'Wild dilemmas & bold picks',
    description: 'Two tricky choices, zero backing out. Lock in together and debate the chaotic reasoning right after reveal.',
    accent: 'from-[#DCA1B5] to-[#7A4B7B]',
    badge: 'SPICY & FUN',
    minRounds: 5,
    defaultRounds: 8,
    iconName: 'flame',
  },
  {
    id: 'rate-it',
    title: 'Read My Score (1–10)',
    shortTitle: 'Rate 1–10',
    tagline: 'Rate it & predict their exact number',
    description: 'Slide from 1 to 10 for your honest score, then guess theirs. Closer guesses earn massive compatibility points!',
    accent: 'from-[#F7D7C4] to-[#C07B7B]',
    badge: 'SYNC TEST',
    minRounds: 5,
    defaultRounds: 6,
    iconName: 'sliders',
  },
  {
    id: 'truth-or-dare',
    title: 'Truth or Dare Live',
    shortTitle: 'Truth/Dare',
    tagline: 'Choose your fate together each round',
    description: 'Pick Truth or Dare simultaneously—then flip the velvet card for a tailored prompt made for your bond.',
    accent: 'from-[#E29CA6] to-[#8C4563]',
    badge: 'LATE NIGHT',
    minRounds: 4,
    defaultRounds: 6,
    iconName: 'heart',
  },
];

const GUESS_PROMPTS: Record<RelationshipMode | 'shared', Array<{ prompt: string; options: string[] }>> = {
  shared: [
    { prompt: 'Ideal Friday night energy?', options: ['Late-night drive', 'Cozy movie marathon', 'Loud café / party', 'Gaming / music jam'] },
    { prompt: 'Comfort food emergency?', options: ['Loaded pizza', 'Spicy noodles', 'Ice cream tub', 'Street tacos / fries'] },
    { prompt: 'First thing checked in the morning?', options: ['Messages', 'Music / reels', 'Time & sleep more', 'Notifications'] },
    { prompt: 'Dream vacation vibe?', options: ['Mountain cabin', 'Sunset beach', 'Neon big city', 'Spontaneous road trip'] },
    { prompt: 'Texting personality?', options: ['Instant replier', 'Long voice notes', 'Meme sender', 'Replies in 3 business days'] },
    { prompt: 'Biggest instant mood lifter?', options: ['Favorite song loud', 'Good food surprise', 'Deep vent call', 'Long uninterrupted nap'] },
    { prompt: 'Preferred weather mood?', options: ['Rainy midnight', 'Golden sunset', 'Cool crisp breeze', 'Bright sunny morning'] },
    { prompt: 'What makes someone unforgettable?', options: ['Warm humor', 'Quiet loyalty', 'Fearless confidence', 'Thoughtful details'] },
    { prompt: 'Pick a superpower right now:', options: ['Read minds', 'Teleport anywhere', 'Pause time', 'Replay best memories'] },
    { prompt: 'Best surprise gift?', options: ['Handwritten note', 'Surprise hangout', 'Favorite snack box', 'Something handmade'] },
    { prompt: 'Go-to drink when vibing?', options: ['Iced coffee', 'Fresh smoothie', 'Hot chocolate', 'Sparkling mocktail'] },
    { prompt: 'Phone battery hits 5%—reaction?', options: ['Panic instantly', 'Lower brightness', 'Text bye in advance', 'Accept the darkness'] },
    { prompt: 'Ideal Sunday afternoon?', options: ['Cafe hopping', 'Binge-watching a show', 'Long nap + rain', 'Creative hobby'] },
    { prompt: 'Movie genre you never skip?', options: ['Thriller / mystery', 'Rom-com', 'Sci-fi / fantasy', 'Comedy chaos'] },
    { prompt: 'How do you recharge after a long week?', options: ['Quiet alone time', 'Talking to my person', 'Music & night walk', 'Food + zero alarms'] },
    { prompt: 'Biggest green flag in a person?', options: ['Remembers small things', 'Consistent energy', 'Makes you laugh easy', 'Calm during stress'] },
    { prompt: 'Secretly spends way too much on?', options: ['Snacks & food delivery', 'Outfits & shoes', 'Tech / gadgets', 'Coffee & treats'] },
    { prompt: 'First app opened when bored?', options: ['Instagram / reels', 'YouTube', 'Music / Spotify', 'Chats'] },
    { prompt: 'Preferred seating on a long trip?', options: ['Window seat dreamer', 'Aisle seat freedom', 'Shotgun DJ', 'Sleeping in back'] },
    { prompt: 'Favorite time of day?', options: ['Early sunrise', 'Golden hour', 'Midnight calm', 'Rainy afternoon'] },
    { prompt: 'When music hits just right, you…', options: ['Replay it 20 times', 'Send it to someone', 'Act like a movie main character', 'Start dancing'] },
    { prompt: 'What gives instant nostalgia?', options: ['Old playlist', 'Childhood cartoon', 'Rain smell', 'Throwback photos'] },
    { prompt: 'Go-to stress reliever?', options: ['Deep playlist', 'Venting to bestie', 'Comfort food', 'Long hot shower'] },
    { prompt: 'Ideal birthday celebration?', options: ['Intimate dinner', 'Surprise mini trip', 'Late-night cake & laughs', 'Low-key spa/chill day'] },
    { prompt: 'What turns a bad day around fast?', options: ['Random sweet text', 'Favorite meal', 'Good meme', 'A warm hug'] },
  ],
  'female-bff': [
    { prompt: 'Getting-ready vibe before going out?', options: ['Full glam & pop anthems', 'Chaotic outfit swaps', 'Chill & early', 'Running 20 min late'] },
    { prompt: 'Bestie crisis protocol?', options: ['FaceTime ASAP', 'Show up with snacks', 'Voice note essay', 'Power walk & roast'] },
    { prompt: 'Dream girls-day plan?', options: ['Iced coffee + thrift shop', 'Spa + rom-coms', 'Sunset picnic + photos', 'Bottomless brunch gossip'] },
    { prompt: 'Secret weakness in a crush?', options: ['Smells amazing', 'Makes me laugh nonstop', 'Protective & calm', 'Great music taste'] },
    { prompt: 'Camera roll is 80% full of?', options: ['Selfies & fits', 'Screenshots of tea', 'Food & sky pics', 'Funny videos of us'] },
    { prompt: 'When a song matches your mood:', options: ['Story post immediately', 'Loop on headphones', 'Car concert solo', 'Text bestie the lyrics'] },
  ],
  'male-bff': [
    { prompt: 'Best weekend hangout?', options: ['Gaming tournament', 'Late-night drive + food', 'Watch party & debates', 'Gym / sports showdown'] },
    { prompt: 'How do you handle awkward silence?', options: ['Crack a dumb joke', 'Pull out a meme', 'Start a hot take', 'Just vibe in peace'] },
    { prompt: 'First thing you flex when hyped?', options: ['Music playlist', 'Fit check', 'Wild story', 'Clutch win'] },
    { prompt: 'Road trip shotgun rule?', options: ['Controls aux cord', 'Snack supplier', 'Navigator', 'Co-pilot sleeper'] },
    { prompt: 'Group chat personality?', options: ['Lurker until chaos', 'Sticker spammer', 'Late-night philosopher', 'Instant roaster'] },
    { prompt: 'Emergency midnight craving?', options: ['Burgers & fries', 'Loaded maggi / ramen', 'Cold coffee', 'Shawarma / tacos'] },
  ],
  couple: [
    { prompt: 'Top love language in action?', options: ['Quality time', 'Physical closeness', 'Sweet words', 'Thoughtful favors'] },
    { prompt: 'Ultimate romantic date?', options: ['Rooftop stargazing', 'Cooking together', 'Midnight city walk', 'Cozy blanket fort'] },
    { prompt: 'Cute couple habit we love most?', options: ['Random forehead kisses', 'Sending reels all day', 'Inside jokes', 'Late-night deep talks'] },
    { prompt: 'Who plans the surprise anniversary?', options: ['Spontaneous adventurer', 'Pinterest planner', 'Both wing it', 'Quiet thoughtful one'] },
    { prompt: 'Ideal cozy night together?', options: ['Cook + movie cuddles', 'Slow music & talking', 'Board/card game battle', 'Order food in pajamas'] },
    { prompt: 'Sweetest random gesture?', options: ['Morning "safe day" text', 'Favorite snack drop-off', 'Long unexpected hug', 'A playlist made for me'] },
  ],
  mixed: [],
};

const THIS_OR_THAT_POOL: Array<[string, string, string]> = [
  ['Morning Coffee', 'Iced Matcha', 'Daily Fuel'],
  ['Late Night Drive', 'Movie Marathon', 'Night Vibe'],
  ['Call for 1 Hour', 'Text All Day', 'Communication'],
  ['Ocean Waves', 'Mountain Stars', 'Escape'],
  ['Sweet Dessert', 'Spicy Snacks', 'Cravings'],
  ['Truth Always', 'Gentle White Lie', 'Honesty'],
  ['First Text First', 'Wait for Them', 'Bold Move'],
  ['Spontaneous Trip', 'Planned Itinerary', 'Travel Style'],
  ['Golden Hour Pics', 'Candlelit Dinner', 'Aesthetic'],
  ['Big Friend Group', 'One Ride-or-Die', 'Circle'],
  ['Voice Note Rants', 'Short Paragraphs', 'Tea Spilling'],
  ['Steal Their Hoodie', 'Share Headphones', 'Cute Move'],
  ['Sunrise Chaser', 'Midnight Owl', 'Sleep Rhythm'],
  ['Retro Throwbacks', 'Brand New Drops', 'Music Taste'],
  ['Deep Talk at 2 AM', 'Uncontrolled Laughs', 'Core Memory'],
  ['Street Food', 'Fancy Restaurant', 'Dinner Choice'],
  ['Rainy Cozy Day', 'Crisp Sunny Breeze', 'Weather'],
  ['Cats', 'Dogs', 'Pet Energy'],
  ['Horror Night', 'Rom-Com Marathon', 'Watchlist'],
  ['Digital Photos', 'Polaroid Prints', 'Memories'],
  ['Sneakers Always', 'Dress-Up Glam', 'Style'],
  ['Surprise Party', 'Quiet Dinner for 2', 'Celebration'],
  ['Beach Bonfire', 'Rooftop City View', 'Hangout'],
  ['Pancakes', 'Waffles', 'Breakfast'],
  ['Audiobook', 'Late-Night Podcast', 'Audio Vibe'],
  ['Window Seat', 'Aux Cord Control', 'Road Trip'],
  ['Chocolate Cake', 'Cheesecake', 'Dessert'],
  ['Winter Hoodies', 'Summer Shades', 'Season'],
  ['Save Money', 'Live in the Moment', 'Mindset'],
  ['Comedy Show', 'Live Concert', 'Night Out'],
  ['Homemade Meal', 'Midnight Takeout', 'Food Mood'],
  ['Love Letter', 'Surprise Bouquet', 'Romance'],
];

const MOST_LIKELY_POOL: string[] = [
  'Accidentally send a risky text to the wrong chat?',
  'Cry first at a wholesome movie ending?',
  'Fall asleep 10 minutes into a movie night?',
  'Spend way too much on snacks during a "quick" store run?',
  'Forget where they put their phone while holding it?',
  'Say "I’m 5 minutes away" before even getting dressed?',
  'Start a chaotic late-night debate over nothing?',
  'Become famous on the internet for something completely accidental?',
  'Secretly reread cute old texts and smile?',
  'Laugh during a moment that is supposed to be serious?',
  'Plan the best surprise hangout out of nowhere?',
  'Adopt a stray pet within five minutes of meeting it?',
  'Be the calm one when everything suddenly goes wrong?',
  'Overthink a 2-word text message for half an hour?',
  'Order two dishes just because they couldn’t choose one?',
  'Forget someone’s name two seconds after hearing it?',
  'Stay awake scrolling reels until 4 AM?',
  'Make friends with a complete stranger in a coffee line?',
  'Screenshot a message just to react to it properly?',
  'Burst out laughing while trying to tell a serious story?',
  'Check their hair in every single mirror or car window?',
  'Give the best 2 AM life advice out of nowhere?',
  'Keep an old ticket or receipt purely for the memory?',
  'Trip over literally nothing while walking on flat ground?',
  'Defend a weirdly specific food combination forever?',
  'Forget to reply in their head and realize three days later?',
];

const WOULD_YOU_RATHER_POOL: Array<[string, string]> = [
  ['Read each other’s minds for 10 min', 'Swap phones with full gallery access for 10 min'],
  ['Never lie again for a whole year', 'Never keep a secret from each other again'],
  ['Relive our funniest memory together', 'Fast-forward to our dream vacation'],
  ['Always know when someone has a crush on you', 'Always know when someone is bluffing'],
  ['Sing your most-played song on a rooftop', 'Share your last 3 embarrassing search queries'],
  ['Have unlimited free flights together', 'Have a dream cozy house by the coast'],
  ['Go 48 hours without phones on a trip', 'Pull an all-nighter talking under the stars'],
  ['Always pick the movie forever', 'Always control the car playlist forever'],
  ['Get a spontaneous midnight food run', 'Get a surprise handwritten letter'],
  ['Hear brutally honest feedback instantly', 'Hear the kindest compliment from a stranger'],
  ['Only listen to one playlist all year', 'Never watch a new movie for a year'],
  ['Be 10 minutes late everywhere forever', 'Be 1 hour early everywhere forever'],
  ['Travel 5 years to the past', 'Peek 5 years into the future'],
  ['Win a free weekend beach villa', 'Win front-row tickets to your dream concert'],
  ['Always say what you’re thinking out loud', 'Never speak above a whisper for a week'],
  ['Give up coffee/tea for a month', 'Give up late-night snacks for a month'],
  ['Live in a glass mountain cabin', 'Live in a neon downtown loft'],
  ['Forget every funny inside joke', 'Forget every embarrassing memory'],
];

const RATE_IT_POOL: string[] = [
  'How romantic are you honestly?',
  'How fast do you forgive someone you truly care about?',
  'How chaotic is your sleep schedule right now?',
  'How good are you at keeping a big surprise secret?',
  'How obsessed are you with late-night deep conversations?',
  'How stubborn are you during a friendly debate?',
  'How jealous do you get—be 100% honest?',
  'How likely are you to drop everything for a spontaneous trip?',
  'How well do you actually read other people’s moods?',
  'How funny do you genuinely think you are?',
  'How loyal are you to your inner circle?',
  'How dramatic do you get when you’re hungry?',
  'How good is your memory for small details about people?',
  'How confident are you in your music playlist taste?',
  'How easily do you catch feelings or get attached?',
  'How patient are you when plans suddenly change?',
  'How adventurous are you with trying new food?',
  'How organized is your life right now honestly?',
  'How addicted are you to checking your phone?',
  'How good are you at cheering someone up fast?',
];

const TRUTH_DARE_POOL: Array<{ truth: string; dare: string }> = [
  { truth: 'What is the very first impression you had of the other person?', dare: 'Record a dramatic 5-second voice compliment about them right now.' },
  { truth: 'What is one tiny habit of theirs that secretly makes you smile?', dare: 'Do your best 5-second impression of how they act when excited.' },
  { truth: 'What song reminds you of them instantly—even if it’s embarrassing?', dare: 'Show the 3rd most recent non-private photo in your camera roll.' },
  { truth: 'What bold thing have you wanted to say or ask lately?', dare: 'Text them one sweet nickname you’ve never used before.' },
  { truth: 'When was the last time you felt genuinely proud of them?', dare: 'Maintain unbroken eye contact for 10 seconds without smiling or laughing!' },
  { truth: 'What is your most unexpected green flag in close relationships?', dare: 'Pick a song and lip-sync the chorus for 10 seconds like a music video.' },
  { truth: 'What is the funniest white lie you told this month?', dare: 'Let the other person pick your next phone wallpaper for 10 minutes.' },
  { truth: 'What was your most dramatic overthinking moment recently?', dare: 'Send a random voice note humming your favorite childhood tune.' },
  { truth: 'What is one compliment you still remember word-for-word?', dare: 'Describe the other person using only 3 movie titles.' },
  { truth: 'Who was your very first celebrity crush?', dare: 'Try to say the alphabet backwards as fast as you can in 15 seconds.' },
  { truth: 'What secret skill do you think you’re underrated at?', dare: 'Strike your best red-carpet pose and let them take a silly pic.' },
  { truth: 'If you could redo one moment from this year, which one?', dare: 'Speak only in rhymes for the next 2 minutes!' },
];

// Dynamic fallback generators so games never run out or repeat even after dozens of sessions!
const DYNAMIC_TOT_PAIRS: Array<[string, string, string]> = [
  ['Early Bird', 'Night Gremlin', 'Energy'],
  ['Text Back Fast', 'Double Text', 'Chat'],
  ['Sweet Tea', 'Cold Soda', 'Drink'],
  ['City Rooftop', 'Quiet Forest', 'View'],
  ['Bookstore Date', 'Arcade Battle', 'Hangout'],
  ['Karaoke Star', 'Silent Listener', 'Music'],
  ['Spicy Ramen', 'Cheesy Pasta', 'Midnight Bite'],
  ['Solo Movie', 'Pack of Friends', 'Vibe'],
  ['Vintage Thrift', 'Fresh Luxury', 'Wardrobe'],
  ['Beach Sunset', 'Snowy Fireplace', 'Mood'],
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function normKey(s: string): string {
  return s.trim().toLowerCase();
}

/**
 * Picks items from `pool` that have NOT been played before for this `gameType`.
 * If fewer than `needed` unseen items remain, resets ONLY when the entire pool
 * is exhausted (while still prioritizing all remaining unseen items first!), and
 * immediately marks the selected prompts as seen in localStorage so the NEXT game
 * will serve completely different questions without repeating.
 */
function pickFreshItems<T>(
  gameType: GameType,
  pool: T[],
  keyFn: (item: T) => string,
  needed: number,
): T[] {
  const seenSet = new Set(storage.getSeenGamePrompts(gameType));
  const unseen = shuffle(pool.filter((item) => !seenSet.has(normKey(keyFn(item)))));

  let chosen: T[] = [];
  if (unseen.length >= needed) {
    chosen = unseen.slice(0, needed);
  } else {
    // Use every remaining unseen prompt first so nothing is wasted
    chosen = [...unseen];
    const chosenKeys = new Set(chosen.map((item) => normKey(keyFn(item))));
    // Clear old history for this game type once exhausted so a fresh cycle begins cleanly
    storage.resetSeenGamePrompts(gameType);
    const refill = shuffle(pool.filter((item) => !chosenKeys.has(normKey(keyFn(item)))));
    chosen = [...chosen, ...refill].slice(0, needed);
  }

  storage.addSeenGamePrompts(
    gameType,
    chosen.map((item) => normKey(keyFn(item))),
  );
  return chosen;
}

export function generateGameRounds(
  gameType: GameType,
  relationshipMode: RelationshipMode,
  totalRounds: number,
  hostName = 'Player 1',
  partnerName = 'Player 2',
): GameRound[] {
  if (gameType === 'guess-my-vibe') {
    const extra = relationshipMode === 'mixed' ? [] : GUESS_PROMPTS[relationshipMode] || [];
    const pool = [...extra, ...GUESS_PROMPTS.shared];
    const picked = pickFreshItems(gameType, pool, (item) => item.prompt, totalRounds);
    return picked.map((item, idx) => ({
      id: `gmv_${Date.now()}_${idx}`,
      prompt: item.prompt,
      options: item.options,
      kind: 'choice-guess',
      subLabel: 'Pick your answer & guess theirs',
    }));
  }

  if (gameType === 'this-or-that') {
    const pool = [...THIS_OR_THAT_POOL, ...DYNAMIC_TOT_PAIRS];
    const picked = pickFreshItems(gameType, pool, ([a, b]) => `${a}|${b}`, totalRounds);
    return picked.map(([a, b, tag], idx) => ({
      id: `tot_${Date.now()}_${idx}`,
      prompt: `${a} or ${b}?`,
      options: [a, b],
      kind: 'binary-match',
      subLabel: tag,
    }));
  }

  if (gameType === 'whos-more-likely') {
    const picked = pickFreshItems(gameType, MOST_LIKELY_POOL, (p) => p, totalRounds);
    return picked.map((prompt, idx) => ({
      id: `wml_${Date.now()}_${idx}`,
      prompt: `Who is more likely to ${prompt.charAt(0).toLowerCase()}${prompt.slice(1)}`,
      options: [hostName, partnerName],
      kind: 'player-vote',
      subLabel: 'Vote at the exact same time',
    }));
  }

  if (gameType === 'would-you-rather') {
    const picked = pickFreshItems(gameType, WOULD_YOU_RATHER_POOL, ([a, b]) => `${a}|${b}`, totalRounds);
    return picked.map(([a, b], idx) => ({
      id: `wyr_${Date.now()}_${idx}`,
      prompt: 'Would you rather...',
      options: [a, b],
      kind: 'binary-match',
      subLabel: 'No skipping allowed',
    }));
  }

  if (gameType === 'rate-it') {
    const picked = pickFreshItems(gameType, RATE_IT_POOL, (p) => p, totalRounds);
    return picked.map((prompt, idx) => ({
      id: `rat_${Date.now()}_${idx}`,
      prompt,
      options: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
      kind: 'slider-guess',
      subLabel: 'Slide your score & predict theirs',
    }));
  }

  // truth-or-dare
  const picked = pickFreshItems(gameType, TRUTH_DARE_POOL, (item) => `${item.truth}|${item.dare}`, totalRounds);
  return picked.map((item, idx) => ({
    id: `tod_${Date.now()}_${idx}`,
    prompt: 'Choose your card for this round',
    options: ['Truth', 'Dare'],
    kind: 'truth-dare',
    subLabel: 'Tap Truth or Dare',
    truthText: item.truth,
    dareText: item.dare,
  }));
}
