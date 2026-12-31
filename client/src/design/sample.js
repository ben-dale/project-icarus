// Made-up game for the design page.
export const players = ["Ben", "Sam", "Adam", "Rodney", "Charlott", "Eve", "Finn"].map((name, i) => ({ id: String(i), name }));

export const quests = [
  { id: 1, requiredPlayers: 2, sabotagesToFail: 1, sabotages: 0, result: "SUCCEED" },
  { id: 2, requiredPlayers: 3, sabotagesToFail: 1, sabotages: 1, result: "FAIL" },
  { id: 3, requiredPlayers: 3, sabotagesToFail: 1, sabotages: 0, result: "" },
  { id: 4, requiredPlayers: 4, sabotagesToFail: 2, sabotages: 0, result: "" },
  { id: 5, requiredPlayers: 4, sabotagesToFail: 1, sabotages: 0, result: "" }
];
