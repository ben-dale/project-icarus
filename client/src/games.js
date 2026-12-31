// What the games are called and which words they use. The server only knows
// quests and the sides GOOD and EVIL, whatever the game. The easiest game first.
export const GAMES = {
  resistance: {
    name: "The Resistance",
    description: "Spies have infiltrated the Resistance. The easiest way to start: no special roles.",
    points: [
      "Most of you are loyal to the Resistance. A few are secretly Spies.",
      "The Resistance needs three successful missions. The Spies try to sabotage them without being caught."
    ],
    quest: "mission",
    good: "Resistance",
    evil: "Spies",
    evilTeam: "Spies",
    forGood: "the Resistance",
    forEvil: "the Spies",
    evilWins: "the Spies win",
    goodWon: "The Resistance has won!",
    evilWon: "The Spies have won!",
    onlySucceed: "The Resistance can only choose Succeed.",
    goodIcon: "fist"
  },
  avalon: {
    name: "Avalon",
    description: "Good against Evil at King Arthur's court, with special roles such as Merlin and the Assassin.",
    points: [
      "Most of you are Good. A few are secretly Evil.",
      "Good needs three successful quests. Evil tries to sabotage them without being caught."
    ],
    quest: "quest",
    good: "Good",
    evil: "Evil",
    evilTeam: "Evil Team",
    forGood: "Good",
    forEvil: "Evil",
    evilWins: "Evil wins",
    goodWon: "Good has taken the win!",
    evilWon: "Evil has taken the win!",
    onlySucceed: "Good players can only choose Succeed.",
    goodIcon: "chalice"
  }
};

export const gameOf = (type) => GAMES[type] || GAMES.avalon;

export const capitalized = (text) => text.charAt(0).toUpperCase() + text.slice(1);

// For components: the words of the game that is being played.
export const injectWords = { words: { default: () => GAMES.avalon } };
