// What each role is called, and what its player should know.
export const ROLE_NAMES = {
  MERLIN: "Merlin",
  PERCIVAL: "Percival",
  GUARD: "a Loyal Servant of Arthur",
  ASSASSIN: "the Assassin",
  MORGANA: "Morgana",
  OBERON: "Oberon",
  MINION: "a Minion of Mordred",
  RESISTANCE: "a Resistance Member",
  SPY: "a Spy"
};

const GOOD_GOAL = "Good wins with three successful quests, unless the Assassin then identifies Merlin.";
const EVIL_GOAL = "Evil wins if three quests fail, if five teams in a row are rejected, or if the Assassin identifies Merlin at the end.";

// One paragraph per entry.
export function roleLines(role, settings) {
  const { percivalEnabled, morganaEnabled, oberonEnabled } = settings;
  switch (role) {
    case "RESISTANCE":
      return [
        "The Resistance wins with three successful missions.",
        "You do not know who the Spies are. Listen, ask questions and work out who to trust."
      ];
    case "SPY":
      return [
        "The Spies win if three missions fail, or if five teams in a row are rejected.",
        "The Spies below know each other. Pretend to be loyal.",
        "You can let a mission succeed, so that nobody suspects you."
      ];
    case "MERLIN":
      return [
        GOOD_GOAL,
        "You know who is Evil. Drop hints, but don't be obvious: if the Assassin works out who you are, Evil wins.",
        !percivalEnabled
          ? "Nobody knows your identity."
          : morganaEnabled
            ? "Percival sees both you and Morgana, but does not know which of you is Merlin."
            : "Percival knows your identity."
      ];
    case "PERCIVAL":
      return [
        GOOD_GOAL,
        morganaEnabled
          ? "One of the players below is Merlin and the other is Morgana, who is Evil. You do not know which is which."
          : "You know who Merlin is. Protect them, and don't give them away.",
        "Merlin knows who is Evil."
      ];
    case "GUARD":
      return [
        GOOD_GOAL,
        "You do not know who anyone else is. Listen, ask questions and work out who to trust.",
        "Merlin knows who is Evil, but has to stay hidden."
      ];
    case "OBERON":
      return [
        EVIL_GOAL,
        "You do not know the other Evil players, and they do not know you. Pretend to be Good.",
        "Merlin knows that you are Evil."
      ];
  }
  const lines = [EVIL_GOAL];
  if (role == "ASSASSIN") {
    lines.push("If Good completes three quests, you choose who you think is Merlin. Watch for who knows too much.");
  }
  if (role == "MORGANA" && percivalEnabled) {
    lines.push("Percival sees both you and Merlin, but does not know which of you is Merlin.");
  }
  lines.push("The Evil players below know each other. Pretend to be Good.", "Merlin knows who is Evil too.");
  if (oberonEnabled) {
    lines.push("Oberon is also Evil, but you do not know who that is, and Oberon does not know you.");
  }
  return lines;
}
