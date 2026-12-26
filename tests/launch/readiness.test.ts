import { describe, it, expect } from 'vitest';
import { events } from '../../src/data/events';
import { venues } from '../../src/data/venues';
import { teamSeats } from '../../src/data/people';
import { decisions } from '../../src/data/decisions';
import { visit, join } from '../../src/data/visit';
import { siteToday } from '../../src/lib/dates';
import { launchIssues } from '../../src/lib/readiness';

describe('launch readiness', () => {
  it('has no pending fact-sheet items', () => {
    const today = siteToday();
    const issues = launchIssues({ events, venues, decisions, visit, join, today, teamSeats });
    expect(issues, '\n' + issues.join('\n')).toEqual([]);
  });
});
