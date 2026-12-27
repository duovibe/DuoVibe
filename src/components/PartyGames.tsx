import { useEffect, useState } from 'react';

const GAMES = {
  '🙈 Never Have I Ever': 'sung loudly in the bathroom|forgotten a friend’s birthday|pretended to be asleep|sent a message to the wrong person|laughed at the wrong moment|cried during a movie|eaten food that fell down|faked being busy|got lost in my own town|talked to myself|replied “on my way” from bed|googled my own name'.split('|').map((t) => `Never have I ever ${t}.`),
  '⚡ Rapid Fire': 'Tea or coffee?|Name my favourite food.|Beach or hills?|One word for me.|Your last photo was of?|Morning or night?|Name a song right now.|Call or text?|Your biggest fear?|Rich or famous?|Favourite colour of mine?|Sweet or spicy?'.split('|'),
  '🎬 Emoji Movie Guess': '🦁👑 = The Lion King|🚢🧊💔 = Titanic|🕷️🧑 = Spider-Man|🐠🔍 = Finding Nemo|❄️👸 = Frozen|🏏🇮🇳🌾 = Lagaan|3️⃣🤓🎓 = 3 Idiots|🤼‍♀️👨‍👧 = Dangal|🦖🏝️ = Jurassic Park|🐀👨‍🍳 = Ratatouille|🎈🏠👴 = Up|🧙‍♂️⚡👓 = Harry Potter'.split('|'),
  '📖 Story Builder': 'a talking auto rickshaw|a lost phone on a train|a wedding with no food|a dog who became mayor|rain that smelled like chocolate|a secret door in school|a phone call from the future|a festival on the moon'.split('|').map((t) => `Take turns, one line each. Your story: ${t}.`),
  '🤥 Two Truths One Lie': 'your childhood|school|food|travel|family|dreams|your phone|your fears'.split('|').map((t) => `Say two truths and one lie about ${t}. Others guess the lie.`),
  '✍️ Finish My Sentence': 'I feel happiest when|You make me laugh when|My secret talent is|One day we will|I can never say no to|The best thing about us is|I get annoyed when|I wish I could'.split('|').map((t) => `${t}...`),
  '🔥 Hot Seat': 'What is my best quality?|What habit of mine should change?|What was your first thought about me?|Which animal am I?|What would I do with a lakh rupees?|What am I most likely to forget?|Which film role suits me?|When did I last surprise you?'.split('|'),
  '🎭 Act It Out': 'cooking with no gas|missing a bus|a shy hero|a cat in the rain|writing an exam|taking a selfie|a sleepy teacher|eating very spicy food'.split('|').map((t) => `Act without speaking: ${t}.`),
  '⏱️ Category Blitz': 'fruits|movies|cities|sweets|animals|songs|cricket players|things in a kitchen'.split('|').map((t) => `Take turns naming ${t}. No repeats!`),
  '🎲 Dare Dice': 'Speak in rhymes for one minute|Do your best dance step|Sing the last song you heard|Give three compliments|Make a funny face for a selfie|Imitate the other player|Say a tongue twister three times|Walk like a model'.split('|'),
};
// name | sentence | choices for the blank
const EXTRA = `Would I Know|Guess my favourite _.|food,colour,movie,song,place,sport
Name 5|Name five _ in ten seconds.|fruits,films,heroes,birds,countries,sweets
Draw It|Draw a _ with your finger in the air. Others guess.|house,elephant,cycle,cake,boat,crown
Hum It|Hum a _ song. Others guess.|sad,dance,cartoon,old,wedding,rain
Mimic|Copy the voice of a _.|teacher,baby,newsreader,robot,villain,shopkeeper
Debate|Argue for 30 seconds: why _ is the best.|tea,summer,dosa,night,rain,Monday
Alphabet|Take turns, A to Z, naming _.|foods,animals,places,names,films,objects
Memory Lane|Tell a memory about _.|school,a gift,a trip,a fight,a festival,food
Rank It|Rank your top three _.|snacks,films,holidays,apps,songs,dreams
Future|Predict our _ in ten years.|jobs,homes,friendship,hobbies,trips,looks
Compliments|Compliment their _.|smile,kindness,style,voice,effort,humour
Silent Signs|Without talking, explain _.|hunger,joy,a film,cooking,being late,cricket
Rhyme Time|Take turns rhyming with _.|cat,day,light,blue,song,ring
One Word|Describe _ in one word.|me,yourself,today,love,school,family
Superpower|How would you use _ for one day?|flying,invisibility,mind reading,time travel,super speed,teleporting
Desert Island|Pick three _ to take to an island.|foods,books,people,gadgets,songs,games
Shop Owner|Sell me a _ in 30 seconds.|pencil,broken fan,sock,stone,spoon,leaf
News Flash|Read breaking news about _.|our friendship,a missing samosa,a flying cow,homework,rain,a new pet
Backwards|Say the word _ backwards.|friend,banana,holiday,school,chocolate,rainbow
Counting|Count to 20 together, skipping multiples of _.|3,4,5,6,7,8
Odd One Out|Say four _, one not matching. Others find it.|colours,foods,tools,sports,animals,cities
Who Said It|Quote a famous _ line. Others guess.|movie,cartoon,teacher,parent,advert,song
Plan A Day|Plan a perfect day with only _.|100 rupees,a bicycle,your home,a park,one friend,rain
Riddle Me|Make up a riddle about a _.|clock,mango,shoe,phone,cloud,key
Balance|Balance on one leg while naming _.|months,planets,colours,vegetables,states,films
Movie Scene|Act a _ movie scene together.|comedy,action,horror,romantic,family,detective
Chef Battle|Invent a dish using _.|banana,rice,bread,chocolate,potato,curd
Teach Me|Teach me _ in one minute.|a dance step,a word,a trick,a recipe,a game,a doodle
Interview|Interview them as a famous _.|actor,cricketer,chef,astronaut,singer,scientist
Lucky Pick|Winner chooses the other's next _.|song,snack,profile emoji,joke,pose,game
Gratitude|Say thank you for one thing about _.|today,our talks,your help,home,food,this week`.split('\n').map((row) => row.split('|'));
const ALL: Record<string, string[]> = {
  ...GAMES,
  ...Object.fromEntries(EXTRA.map(([name, line, items]) => [`🎯 ${name}`, items.split(',').map((x) => line.replace('_', x))])),
};
type Name = string;

export function PartyGames() {
  const [game, setGame] = useState<Name | null>(null);
  const [left, setLeft] = useState<string[]>([]);
  const [show, setShow] = useState(false);
  const [time, setTime] = useState(0);

  useEffect(() => {
    if (time <= 0) return;
    const t = setTimeout(() => setTime(time - 1), 1000);
    return () => clearTimeout(t);
  }, [time]);

  const next = (name: Name, cards: string[]) => {
    const pool = cards.length ? cards : [...ALL[name]].sort(() => Math.random() - 0.5);
    setGame(name);
    setLeft(pool);
    setShow(false);
    setTime(name === '⚡ Rapid Fire' ? 5 : 0);
  };

  const [question, answer] = (left[0] || '').split(' = ');
  return (
    <div className="glass-card rounded-[24px] p-4 space-y-3 text-center">
      <b>{game || `${Object.keys(ALL).length} Party Games`}</b>
      {game && <button type="button" className="block text-sm underline" onClick={() => setGame(null)}>‹ All games</button>}
      <div className={game ? 'hidden' : 'grid grid-cols-2 gap-2'}>
        {Object.keys(ALL).map((n) => (
          <button key={n} type="button" className="glass-soft rounded-xl px-2 py-3 text-xs font-bold" onClick={() => next(n, [])}>{n}</button>
        ))}
      </div>
      {game && (
        <div className="space-y-3">
          <p className="text-lg">{question}</p>
          {game === '⚡ Rapid Fire' && <p className="text-2xl">{time || 'Time!'}</p>}
          {answer && (show ? <p>{answer}</p> : <button type="button" className="underline text-sm" onClick={() => setShow(true)}>Show answer</button>)}
          <button type="button" className="rounded-xl rg-gradient px-5 py-2 text-xs font-bold text-[#1A0E16]" onClick={() => next(game, left.slice(1))}>Next card</button>
        </div>
      )}
    </div>
  );
}
