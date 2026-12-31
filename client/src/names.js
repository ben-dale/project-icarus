// ["Ann", "Bob", "Cat"] becomes "Ann, Bob and Cat".
export function joinNames(names) {
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

// The names of players by their ids, in the order of the ids.
export function namesOf(players, ids) {
  return ids.map(id => players.find(p => p.id == id)).filter(p => p).map(p => p.name);
}
