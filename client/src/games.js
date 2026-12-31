// What the games are called and which words they use. The server only knows
// quests and the sides GOOD and EVIL, whatever the game.
//
// A game that is another one with more to it names that game in basedOn. It is
// shown together with it, and the owner of a lobby can switch between the two.
export const GAMES = {
  resistance: {
    name: "The Resistance",
    description: "Spies have infiltrated the Resistance. Find them before they sabotage three missions.",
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
    basedOn: "resistance",
    description: "The Resistance with special roles, such as Merlin and the Assassin. Best once you know the basics.",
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

// A game and everything based on it: { resistance: ..., avalon: ... }
export function familyOf(type) {
  const base = gameOf(type).basedOn || type;
  return Object.fromEntries(Object.entries(GAMES).filter(([key, game]) => key == base || game.basedOn == base));
}

export const capitalized = (text) => text.charAt(0).toUpperCase() + text.slice(1);

// For components: the words of the game that is being played.
export const injectWords = { words: { default: () => GAMES.avalon } };
