export interface Command {
  id: string;
  title: string;
  hint?: string;
  keywords?: string;
  run: () => void;
}

/**
 * Ranks commands by how well they match the query: a match at the start of a word beats one in the
 * middle, and every query word must be found. Good enough for a few dozen commands, no library needed.
 */
export function rankCommands(commands: readonly Command[], query: string): Command[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return commands.slice();
  const scored: { command: Command; score: number }[] = [];
  for (const command of commands) {
    const haystack = `${command.title} ${command.keywords ?? ''}`.toLowerCase();
    let score = 0;
    let matchedAll = true;
    for (const word of words) {
      const index = haystack.indexOf(word);
      if (index < 0) {
        matchedAll = false;
        break;
      }
      score += index === 0 ? 3 : /\s/.test(haystack[index - 1]) ? 2 : 1;
    }
    if (matchedAll) scored.push({ command, score });
  }
  return scored.sort((a, b) => b.score - a.score).map((s) => s.command);
}
