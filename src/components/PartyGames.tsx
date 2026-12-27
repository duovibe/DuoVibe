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
type Name = keyof typeof GAMES;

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
    const pool = cards.length ? cards : [...GAMES[name]].sort(() => Math.random() - 0.5);
    setGame(name);
    setLeft(pool);
    setShow(false);
    setTime(name === '⚡ Rapid Fire' ? 5 : 0);
  };

  const [question, answer] = (left[0] || '').split(' = ');
  return (
    <div className="glass-card rounded-[24px] p-4 space-y-3 text-center">
      <b>Party Games · one phone</b>
      <div className="grid grid-cols-2 gap-2">
        {(Object.keys(GAMES) as Name[]).map((n) => (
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
