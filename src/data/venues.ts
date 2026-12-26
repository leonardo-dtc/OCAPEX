import type { Venue } from './types';
import coords from './venue-coords.json';

type Base = Omit<Venue, 'lat' | 'lng'>;

// `placeholder: true` marks a stand-in name or city: only the Imagina anniversary venue's real name is
// still missing. npm run test:launch lists it.

const base: Base[] = [
  { id: 'ann-storck-center', name: 'Ann Storck Center', city: 'Fort Lauderdale', state: 'FL', address: '1790 SW 43rd Way, Fort Lauderdale, FL 33317', venueType: 'disability-care' },
  { id: 'taft-street-baptist-church', name: 'Taft Street Baptist Church', city: 'Pembroke Pines', state: 'FL', address: '7241 Taft St, Pembroke Pines, FL', venueType: 'church' },
  { id: 'lynn-university', name: 'Lynn University', city: 'Boca Raton', state: 'FL', address: '3601 N Military Trl, Boca Raton, FL', venueType: 'university' },
  { id: 'imagina-15th-anniversary-boca-raton', name: "Imagina Children's Foundation 15th Anniversary venue", city: 'Boca Raton', state: 'FL', address: '4950 Communication Ave, Boca Raton, FL', venueType: 'community', placeholder: true },
  { id: 'cleveland-clinic-weston-hospital', name: 'Cleveland Clinic Weston Hospital', city: 'Weston', state: 'FL', address: '3100 Weston Rd, Weston, FL', venueType: 'hospital' },
  { id: 'edward-j-healey-rehabilitation-and-nursing-center', name: 'Edward J. Healey Rehabilitation and Nursing Center', city: 'Riviera Beach', state: 'FL', address: '5101 W Blue Heron Blvd, Riviera Beach, FL', venueType: 'rehab' },
  { id: 'covenant-village-center', name: 'Covenant Living of Florida', city: 'Plantation', state: 'FL', address: '9215 West Broward Blvd, Plantation, FL', venueType: 'senior-living' },
  { id: 'verena-at-delray', name: 'Verena at Delray', city: 'Delray Beach', state: 'FL', address: '5624 Linton Blvd, Delray Beach, FL', venueType: 'senior-living' },
  { id: 'community-christmas-lights', name: 'Community Christmas Lights', city: 'Pompano Beach', state: 'FL', address: '2700 SE 6th St, Pompano Beach, FL', venueType: 'community' },
  { id: 'aston-gardens-at-parkland-commons', name: 'Aston Gardens at Parkland Commons', city: 'Parkland', state: 'FL', address: '5999 N University Dr, Parkland, FL', venueType: 'senior-living' },
  { id: 'morselife-home', name: 'MorseLife', city: 'West Palm Beach', state: 'FL', address: '4920 Loring Dr, West Palm Beach, FL 33417', venueType: 'senior-living' },
  { id: 'harvest-moon-festival', name: 'Harvest Moon Festival', city: 'Miami', state: 'FL', address: '300 NE 2nd Ave, Miami, FL', venueType: 'festival' },
  { id: 'philippine-summer-cultural-festival', name: 'Philippine Summer Cultural Festival', city: 'West Palm Beach', state: 'FL', address: '9067 Southern Blvd, West Palm Beach, FL', venueType: 'festival' },
  { id: 'chinese-chamber-of-commerce', name: 'Ten Ten Seafood & Dim Sum', city: 'Sunrise', state: 'FL', address: '10101 Sunset Strip, Sunrise, FL', venueType: 'community' },
  { id: 'chinese-culture-festival', name: 'Chinese Culture Festival', city: 'Coconut Grove', state: 'FL', address: '2045 South Bayshore Drive, Coconut Grove, FL', venueType: 'festival' },
  { id: 'mctv-spring-festival', name: 'MCTV Spring Festival', city: 'North Miami Beach', state: 'FL', address: '17011 NE 19th Ave, North Miami Beach, FL', venueType: 'festival' },
  { id: 'sunscape-boca-raton', name: 'Sunscape Boca Raton', city: 'Boca Raton', state: 'FL', address: '22501 Boca Rio Rd, Boca Raton, FL', venueType: 'memory-care' },
  { id: 'the-arbor-at-delray', name: 'The Arbor at Delray', city: 'Delray Beach', state: 'FL', address: '6595 Morikami Park Rd, Delray Beach, FL', venueType: 'senior-living' },
  { id: 'cura-living-at-boca-raton', name: 'Cura Living at Boca Raton', city: 'Boca Raton', state: 'FL', address: '2950 NW 5th Ave, Boca Raton, FL', venueType: 'senior-living' },
  { id: 'harborchase-of-boynton-beach', name: 'HarborChase of Boynton Beach', city: 'Boynton Beach', state: 'FL', address: '11810 S Military Trl, Boynton Beach, FL', venueType: 'senior-living' },
  { id: 'the-carlisle-palm-beach', name: 'The Carlisle Palm Beach', city: 'Lantana', state: 'FL', address: '450 E Ocean Ave, Lantana, FL', venueType: 'senior-living' },
  { id: 'brookdale-palm-beach-gardens', name: 'Brookdale Palm Beach Gardens', city: 'Palm Beach Gardens', state: 'FL', address: '11381 Prosperity Farms Rd, Palm Beach Gardens, FL', venueType: 'senior-living' },
  { id: 'lourdes-noreen-mckeen-residence', name: 'Lourdes Noreen McKeen Residence', city: 'West Palm Beach', state: 'FL', address: '315 S Flagler Dr, West Palm Beach, FL', venueType: 'senior-living' },
  { id: 'the-atrium-at-boca-raton', name: 'The Atrium at Boca Raton', city: 'Boca Raton', state: 'FL', address: '1080 NW 15th St, Boca Raton, FL', venueType: 'senior-living' },
  { id: 'advent-square-senior-living', name: 'Advent Square Senior Living', city: 'Boca Raton', state: 'FL', address: '4798 N Dixie Hwy, Boca Raton, FL', venueType: 'senior-living' },
  { id: 'elegance-at-lake-worth', name: 'Elegance at Lake Worth', city: 'Lake Worth', state: 'FL', address: '9948 Woodwind Ln, Lake Worth, FL', venueType: 'senior-living' },
  { id: 'celebration-villa-of-deer-creek', name: 'Celebration Villa of Deer Creek', city: 'Deerfield Beach', state: 'FL', address: '2403 W Hillsboro Blvd, Deerfield Beach, FL 33442', venueType: 'senior-living' },
  { id: 'grand-villa-of-boynton-beach', name: 'Grand Villa of Boynton Beach', city: 'Boynton Beach', state: 'FL', address: '1935 South Federal Hwy, Boynton Beach, FL', venueType: 'senior-living' },
  { id: 'la-posada', name: 'Inn & Nursing Center at La Posada', city: 'Palm Beach Gardens', state: 'FL', address: '3600 Masterpiece Way, Palm Beach Gardens, FL', venueType: 'senior-living' },
  { id: 'vi-at-lakeside-village', name: 'Vi at Lakeside Village', city: 'Lantana', state: 'FL', address: '2792 Donnelly Dr, Lantana, FL', venueType: 'senior-living' },
  { id: 'the-barclay-at-boynton-beach', name: 'The Barclay at Boynton Beach', city: 'Boynton Beach', state: 'FL', address: '10605 Jog Rd, Boynton Beach, FL', venueType: 'senior-living' },
  { id: 'colonial-assisted-living-at-fort-lauderdale', name: 'Colonial Assisted Living at Fort Lauderdale', city: 'Lauderhill', state: 'FL', address: '2801 NW 55th Ave, Lauderhill, FL', venueType: 'senior-living' },
  { id: 'grand-living-at-west-palm-beach', name: 'Grand Living at West Palm Beach', city: 'West Palm Beach', state: 'FL', address: '445 Datura St, West Palm Beach, FL', venueType: 'senior-living' },
  { id: 'lisbet-health-center', name: 'Lisbet Health Center', city: 'Wellington', state: 'FL', address: '2550 Wellington Bay Dr, Wellington, FL', venueType: 'senior-living' },
  // MCTV's Spring Festival was at this school in 2024; its 2025 one has its own venue above.
  { id: 'american-heritage-school', name: 'American Heritage School', city: 'Plantation', state: 'FL', address: '12200 W Broward Blvd, Plantation, FL', venueType: 'festival' },
  { id: 'christmas-community-gallery', name: 'Christmas Community Gallery', city: 'Parkland', state: 'FL', address: '10470 West Miralago Way, Parkland, FL', venueType: 'community' },
  // Mentorship sessions only: known by its street address, and lessons on a video call.
  { id: 'sandalfoot-plaza', name: '23160 Sandalfoot Plaza Dr', city: 'Boca Raton', state: 'FL', address: '23160 Sandalfoot Plaza Dr, Boca Raton, FL', venueType: 'community' },
  { id: 'online', name: 'Online', city: 'Online', state: 'FL', address: 'Online', venueType: 'online' },
  { id: 'rivercourt-residences', name: 'RiverCourt Residences', city: 'Groton', state: 'MA', address: '8 W Main St, West Groton, MA', venueType: 'senior-living' },
  { id: 'life-care-center-of-nashoba-valley', name: 'Life Care Center of Nashoba Valley', city: 'Littleton', state: 'MA', address: '191 Foster St, Littleton, MA', venueType: 'rehab' },
];

// approx/source markers in the JSON are informational; only lat/lng are used.
const coordsById = coords as Record<string, { lat: number; lng: number; approx?: boolean; source?: string }>;

/** Venues with coordinates merged in from venue-coords.json (written by scripts/geocode-venues.mjs). */
export const venues: Venue[] = base.map((v) => {
  const c = coordsById[v.id];
  return c ? { ...v, lat: c.lat, lng: c.lng } : v;
});
