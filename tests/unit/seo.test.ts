import { describe, expect, it } from 'vitest';
import { SOCIALS } from '../../src/data/site';
import { eventsLd, organizationLd, serializeLd } from '../../src/lib/seo';
import type { OcEvent, Venue } from '../../src/data/types';

const venues: Venue[] = [{ id: 'v1', name: 'Test Hall', city: 'Boca Raton', state: 'FL', address: '1 Main St, Boca Raton, FL', venueType: 'community' }];
const ev = (o: Partial<OcEvent>): OcEvent => ({ id: 'ev-a', title: 'A Concert', date: '2027-01-10', venueId: 'v1', type: 'community', status: 'confirmed', ...o });

describe('organizationLd', () => {
  it('describes OCAPEX as an NGO', () => {
    const ld = organizationLd() as Record<string, unknown>;
    expect(ld['@type']).toBe('NGO');
    expect(ld.name).toBe('OCAPEX');
    expect(ld.url).toBe('https://ocapex.com');
    expect(ld.foundingDate).toBe('2022');
    // Two chapters: South Florida (2022) and Groton, Massachusetts (2026). Never "across South Florida".
    expect(ld.areaServed).toEqual(['South Florida', 'Massachusetts']);
    expect(ld.description).toContain('South Florida and Massachusetts');
    expect(ld.sameAs).toEqual(Object.values(SOCIALS));
    expect(ld.logo).toBe('https://ocapex.com/logo.png');
    expect(ld.nonprofitStatus).toBe('https://schema.org/Nonprofit501c3');
    expect(ld.taxID).toBe('39-5058788');
  });
});

describe('eventsLd', () => {
  it('emits one Event per confirmed upcoming event', () => {
    const out = eventsLd([ev({}), ev({ id: 'ev-b', date: '2027-02-01', time: '14:00' })], venues, '2026-11-08');
    expect(out.length).toBe(2);
    expect(out[0]['@type']).toBe('Event');
    expect(out[0].startDate).toBe('2027-01-10');
    expect(out[1].startDate).toBe('2027-02-01T14:00');
    expect((out[0].location as { name: string }).name).toBe('Test Hall');
  });

  it('skips tentative and past events', () => {
    const out = eventsLd([ev({ status: 'tentative' }), ev({ id: 'ev-p', date: '2026-01-01' })], venues, '2026-11-08');
    expect(out).toEqual([]);
  });

  it('gives a venue without a street address its own city and state', () => {
    const ma: Venue[] = [{ id: 'rc', name: 'RiverCourt Residences', city: 'Groton', state: 'MA', venueType: 'church' }];
    const out = eventsLd([ev({ venueId: 'rc' })], ma, '2026-11-08');
    expect((out[0].location as { address: string }).address).toBe('Groton, MA');
  });

  it('leaves out a concert in a care community: it is not open to the public', () => {
    const care: Venue[] = [{ id: 'c', name: 'A Residence', city: 'Boca Raton', state: 'FL', venueType: 'senior-living' }];
    expect(eventsLd([ev({ venueId: 'c' })], care, '2026-11-08')).toEqual([]);
  });

  it('does not throw for an unknown venue', () => {
    expect(eventsLd([ev({ venueId: 'zzz' })], venues, '2026-11-08').length).toBe(1);
  });
});

describe('serializeLd', () => {
  it('never lets a title close the script tag', () => {
    const out = serializeLd({ name: 'x </script><script>alert(1)</script>' });
    expect(out).not.toContain('</script>');
    expect(out).not.toContain('<');
    expect(JSON.parse(out).name).toBe('x </script><script>alert(1)</script>');
  });
});
