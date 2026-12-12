
/** What is under each of the 25 cards. */
export const Agent = { Neutral: 0, Red: 1, Blue: 2, Assassin: 3 } as const;
export type Agent = (typeof Agent)[keyof typeof Agent];

export type Team = typeof Agent.Red | typeof Agent.Blue;

export const BOARD_SIZE = 25;
function randInt(max: number): number {
  return Math.floor(Math.random() * max);
}

function shuffle<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/** 25 different words for a new board, drawn from these. */
export function randomWords(pool: readonly string[]): string[] {
  return shuffle([...new Set(pool)]).slice(0, BOARD_SIZE);
}

/** A new map: one assassin, 9 agents for the starting team, 8 for the other, the rest neutral. */
export function randomMap(): Agent[] {
  const redCount = Math.random() > 0.5 ? 8 : 9;
  const blueCount = 17 - redCount;
  const map: Agent[] = [
    Agent.Assassin,
    ...Array<Agent>(redCount).fill(Agent.Red),
    ...Array<Agent>(blueCount).fill(Agent.Blue),
  ];
  while (map.length < BOARD_SIZE) map.push(Agent.Neutral);
  return shuffle(map);
}

/** The team with more agents goes first. */
export function startingTeam(map: readonly Agent[]): Team {
  const red = map.filter((a) => a === Agent.Red).length;
  const blue = map.filter((a) => a === Agent.Blue).length;
  return red > blue ? Agent.Red : Agent.Blue;
}

/** Whether a map follows the rules: 1 assassin, 7 bystanders, and 9 agents for one team and 8 for the other. */
export function isValidMap(map: readonly Agent[]): boolean {
  const count = (agent: Agent) => map.filter((a) => a === agent).length;
  const teams = [count(Agent.Red), count(Agent.Blue)].sort((a, b) => a - b);
  return (
    map.length === BOARD_SIZE &&
    count(Agent.Assassin) === 1 &&
    count(Agent.Neutral) === 7 &&
    teams[0] === 8 &&
    teams[1] === 9
  );
}
