// What each role is called, and what its player should know.
export const ROLE_NAMES = {
  MERLIN: "Merlin",
  PERCIVAL: "Percival",
  GUARD: "a Loyal Servant of Arthur",
  ASSASSIN: "the Assassin",
  MORGANA: "Morgana",
  OBERON: "Oberon",
  MINION: "a Minion of Mordred"
};

const GOOD_GOAL = "Good wins by completing three quests, unless the Assassin then identifies Merlin.";
const EVIL_GOAL = "Evil wins if three quests fail, if five teams in a row are rejected, or if the Assassin identifies Merlin after three successful quests.";

// One paragraph per entry.
export function roleLines(role, settings) {
  const { percivalEnabled, morganaEnabled, oberonEnabled } = settings;
  switch (role) {
    case "MERLIN":
      return [
        GOOD_GOAL,
        "You know who is Evil. Do not make it obvious: if the Assassin works out who you are, Evil wins.",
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
          : "You know who Merlin is. Help to keep their identity secret.",
        "Merlin knows who is Evil."
      ];
    case "GUARD":
      return [
        GOOD_GOAL,
        "You do not know who anyone else is. Merlin is Good and knows who is Evil, but has to stay hidden."
      ];
    case "OBERON":
      return [
        EVIL_GOAL,
        "You do not know the other Evil players, and they do not know you.",
        "Merlin knows that you are Evil. Stay undercover."
      ];
  }
  const lines = [EVIL_GOAL];
  if (role == "ASSASSIN") {
    lines.push("You will choose who you believe Merlin is if Good completes three quests.");
  }
  if (role == "MORGANA" && percivalEnabled) {
    lines.push("Percival sees both you and Merlin, but does not know which of you is Merlin.");
  }
  lines.push("The Evil players below know each other. Merlin knows who is Evil too. Stay undercover.");
  if (oberonEnabled) {
    lines.push("Oberon is also Evil, but you do not know who that is, and Oberon does not know you.");
  }
  return lines;
}
