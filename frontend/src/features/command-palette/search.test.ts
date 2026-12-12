import { describe, expect, it } from 'vitest';
import { rankCommands, type Command } from './search';

const command = (title: string, keywords?: string): Command => ({ id: title, title, keywords, run: () => {} });
const commands = [command('Журнал инцидентов'), command('Печь обжига', 'oven-1'), command('Новые аварии', 'critical')];

describe('rankCommands', () => {
  it('returns everything for an empty query', () => {
    expect(rankCommands(commands, '  ')).toHaveLength(3);
  });

  it('requires every word and ranks word starts higher', () => {
    expect(rankCommands(commands, 'печь').map((c) => c.title)).toEqual(['Печь обжига']);
    expect(rankCommands(commands, 'журнал авар')).toEqual([]);
    expect(rankCommands(commands, 'oven').map((c) => c.title)).toEqual(['Печь обжига']);
  });
});
