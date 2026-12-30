// Joins short parts together, so there are thousands of different dares
const ACTS = 'Sing a few lines about|Tell a story about|Act out, without words,|Draw in the air|Give a speech about|Make up a joke about|Explain to a five year old|Invent an advert for|Share a memory of|Make a short rhyme about'.split('|');
const THINGS = 'your breakfast|a lost slipper|your school days|a rainy day|your phone|a busy bus|your best friend|a wedding|an exam|your dream house|a crowded market|a power cut|your favourite film|a lazy Sunday|a festival|a long train ride|a stray puppy|your first job|a birthday cake|a mosquito|an auto ride|your pillow|a surprise test|street food|your grandparents|a cricket match|the moon|a broken umbrella|your morning alarm|a picnic'.split('|');
const TWISTS = 'in slow motion|with your eyes closed|standing on one leg|with a serious face|while smiling all the time|in under 20 seconds|as if you are very sleepy|as a movie hero|using your hands a lot|like a shy person|as if it is breaking news|with a surprise ending'.split('|');
const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)];
export const dare = () => `${pick(ACTS)} ${pick(THINGS)}, ${pick(TWISTS)}.`;
export const dares = (n: number) => Array.from({ length: n }, dare);
export const DARE_COUNT = ACTS.length * THINGS.length * TWISTS.length;
