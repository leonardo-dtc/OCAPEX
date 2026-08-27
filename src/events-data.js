// Event data for the Events page.
// Sourced from the live OCAPEX site (ocapex.com/events) and re-verified on 2026-08-04.
// To add a new event, just add another object to the relevant array below —
// the page renders this data automatically, no HTML editing required.
//
// `featured: true` marks an event as one of the organization's most significant —
// the UI should visually distinguish these from the rest of their category.
// `placeholder: true` marks a reserved slot for an event that hasn't been finalized yet.
// `id` is a stable, explicit identifier used to link to this event's photos on the
// Gallery page (gallery.html#<id>). It is NOT recomputed from title+date at
// render time — it's set once here and the matching group id is set once in
// gallery.html — so renaming a title or reordering the list can never silently
// break the cross-link the way relying on a live title+date guess could.

export const featuredEvent = {
  id: "ev-sunscape-boca-raton-concert-september-21-2026",
  title: "Sunscape Boca Raton Concert",
  address: "22501 Boca Rio Rd, Boca Raton, FL",
  date: "Monday, September 21, 2026 - 2:00pm",
  image: "/photos/events/community-22.jpg"
};

export const eventCategories = [
  {
    name: "Special Events",
    events: [
      {
        id: "ev-ann-storck-center-partnership-christmas-concert-december-8-2026",
        title: "Ann Storck Center Partnership Christmas Concert",
        address: "1790 SW 43rd Way, Fort Lauderdale, FL 33317",
        date: "Tuesday, December 8, 2026",
        image: "/photos/events/community-19.jpg",
        badgeLabel: "Upcoming Concert",
        featured: true,
        placeholder: true,
        // No gallery photos yet — this hasn't happened.
        inGallery: false
      },
      {
        id: "ev-imagina-childrens-foundation-sound-of-giving-full-benefit-concert-august-8-2026",
        title: "Imagina Children's Foundation Sound of Giving Full Benefit Concert",
        address: "7241 Taft St, Hollywood, FL",
        date: "Saturday, August 8, 2026 - 5:00pm",
        image: "/photos/events/special-09.jpg",
        featured: true
      },
      {
        id: "ev-ann-storck-center-partnership-concert-july-23-2026",
        title: "Ann Storck Center Partnership Concert",
        address: "1790 SW 43rd Way, Fort Lauderdale, FL 33317",
        date: "July 23, 2026",
        image: "/photos/events/community-19.jpg",
        featured: true
      },
      {
        id: "ev-ann-storck-center-partnership-concert-july-9-2026",
        title: "Ann Storck Center Partnership Concert",
        address: "1790 SW 43rd Way, Fort Lauderdale, FL 33317",
        date: "July 9, 2026",
        image: "/photos/events/community-20.jpg",
        featured: true
      },
      {
        id: "ev-cleveland-clinic-weston-hospital-concert-june-15-2026",
        title: "Cleveland Clinic Weston Hospital Concert",
        address: "3100 Weston Rd, Weston, FL",
        date: "June 15, 2026",
        image: "/photos/events/special-01.jpg"
      },
      {
        id: "ev-cleveland-clinic-weston-hospital-concert-june-8-2026",
        title: "Cleveland Clinic Weston Hospital Concert",
        address: "3100 Weston Rd, Weston, FL",
        date: "June 8, 2026",
        image: "/photos/events/special-02.jpg"
      },
      {
        id: "ev-covenant-village-center-senior-facility-memorial-day-concert-may-25-2026",
        title: "Covenant Village Center Memorial Day Concert",
        address: "9215 West Broward Blvd, Plantation, FL",
        date: "May 25, 2026",
        image: "/photos/events/special-03.jpg",
        featured: true
      },
      {
        id: "ev-imagina-children-s-foundation-notes-for-tomorrow-full-benefit-concert-april-11-2026",
        title: "Imagina Children's Foundation Notes for Tomorrow Full Benefit Concert",
        address: "3601 N Military Trl, Boca Raton, FL",
        date: "April 11, 2026",
        image: "/photos/events/special-04.jpg",
        featured: true
      },
      {
        id: "ev-edward-j-healey-rehabilitation-and-nursing-center-concert-december-22-2025",
        title: "Edward J. Healey Rehabilitation and Nursing Center Concert",
        address: "5101 Blue Heron Blvd, Riviera Beach, FL",
        date: "December 22, 2025",
        image: "/photos/events/special-05.jpg"
      },
      {
        id: "ev-imagina-children-s-foundation-15th-anniversary-performance-september-20-2025",
        title: "Imagina Children's Foundation 15th Anniversary Performance",
        address: "4950 Communication Ave, Boca Raton, FL",
        date: "September 20, 2025",
        image: "/photos/events/special-06.jpg"
      },
      {
        id: "ev-covenant-village-center-senior-facility-memorial-day-concert-may-26-2025",
        title: "Covenant Village Center Memorial Day Concert",
        address: "9215 West Broward Blvd, Plantation, FL",
        date: "May 26, 2025",
        image: "/photos/events/special-07.jpg",
        featured: true
      },
      {
        id: "ev-cleveland-clinic-weston-hospital-concert-november-21-2023",
        title: "Cleveland Clinic Weston Hospital Concert",
        address: "3100 Weston Rd, Weston, FL",
        date: "November 21, 2023",
        image: "/photos/events/special-08.jpg"
      }
    ]
  },
  {
    name: "Holiday Performances",
    events: [
      {
        id: "ev-verena-at-delray-valentine-s-day-concert-february-13-2026",
        title: "Verena at Delray Valentine's Day Concert",
        address: "5624 Linton Blvd, Delray Beach, FL",
        date: "February 13, 2026",
        image: "/photos/events/holiday-01.jpg"
      },
      {
        id: "ev-community-christmas-lights-performance-december-23-2025",
        title: "Community Christmas Lights Performance",
        address: "2700 SE 6th St, Pompano Beach, FL",
        date: "December 23, 2025",
        image: "/photos/events/holiday-02.jpg"
      },
      {
        id: "ev-aston-gardens-at-parkland-commons-christmas-concert-december-23-2025",
        title: "Aston Gardens at Parkland Commons Christmas Concert",
        address: "5999 N University Dr, Parkland, FL",
        date: "December 23, 2025",
        image: "/photos/events/holiday-03.jpg"
      },
      {
        id: "ev-morselife-home-thanksgiving-double-concert-november-26-2025",
        title: "MorseLife Home Thanksgiving Double Concert",
        address: "4847 David S Mack Drive, West Palm Beach, FL",
        date: "November 26, 2025",
        image: "/photos/events/holiday-04.jpg"
      },
      {
        id: "ev-harvest-moon-festival-celebration-performance-september-27-2025",
        title: "Harvest Moon Festival Celebration Performance",
        address: "300 NE 2nd Ave, Miami, FL",
        date: "September 27, 2025",
        image: "/photos/events/holiday-05.jpg"
      },
      {
        id: "ev-philippine-summer-cultural-festival-performance-june-7-2025",
        title: "Philippine Summer Cultural Festival Performance",
        address: "9067 Southern Blvd, West Palm Beach, FL",
        date: "June 7, 2025",
        image: "/photos/events/holiday-10.jpg"
      },
      {
        id: "ev-chinese-chamber-of-commerce-performance-february-9-2025",
        title: "Chinese Chamber of Commerce Performance",
        address: "10101 Sunset Strip, Sunrise, FL",
        date: "February 9, 2025",
        image: "/photos/events/holiday-07.jpg"
      },
      {
        id: "ev-asian-culture-festival-performance-february-2-2025",
        title: "Asian Culture Festival Performance",
        address: null,
        date: "February 2, 2025",
        image: "/photos/events/holiday-08.jpg"
      },
      {
        id: "ev-mctv-spring-festival-performance-february-1-2025",
        title: "MCTV Spring Festival Performance",
        address: "17011 NE 19th Ave, North Miami Beach, FL",
        date: "February 1, 2025",
        image: "/photos/events/holiday-09.jpg"
      }
    ]
  },
  {
    name: "Community Concerts",
    events: [
      {
        id: "ev-sunscape-boca-raton-concert-september-21-2026",
        title: "Sunscape Boca Raton Concert",
        address: "22501 Boca Rio Rd, Boca Raton, FL",
        date: "Monday, September 21, 2026 - 2:00pm",
        image: "/photos/events/community-22.jpg",
        badgeLabel: "Upcoming Concert",
        featured: true,
        placeholder: true,
        // No gallery photos yet — this hasn't happened.
        inGallery: false
      },
      {
        id: "ev-sunscape-boca-raton-memory-care-concert-august-24-2026",
        title: "Sunscape Boca Raton Memory Care Concert",
        address: "22501 Boca Rio Rd, Boca Raton, FL",
        date: "August 24, 2026",
        image: "/photos/events/community-29.jpg"
      },
      {
        id: "ev-sunscape-boca-raton-assisted-living-concert-august-23-2026",
        title: "Sunscape Boca Raton Assisted Living Concert",
        address: "22501 Boca Rio Rd, Boca Raton, FL",
        date: "August 23, 2026",
        image: "/photos/events/community-28.jpg"
      },
      {
        id: "ev-the-arbor-at-delray-concert-july-25-2026",
        title: "The Arbor at Delray Concert",
        address: "6595 Morikami Park Rd, Delray Beach, FL",
        date: "July 25, 2026",
        image: "/photos/events/community-26.jpg"
      },
      {
        id: "ev-sunscape-boca-raton-assisted-living-concert-july-24-2026",
        title: "Sunscape Boca Raton Assisted Living Concert",
        address: "22501 Boca Rio Rd, Boca Raton, FL",
        date: "July 24, 2026",
        image: "/photos/events/community-22.jpg"
      },
      {
        id: "ev-sunscape-boca-raton-memory-care-concert-july-22-2026",
        title: "Sunscape Boca Raton Memory Care Concert",
        address: "22501 Boca Rio Rd, Boca Raton, FL",
        date: "July 22, 2026",
        image: "/photos/events/community-21.jpg"
      },
      {
        id: "ev-aston-gardens-at-parkland-commons-concert-july-13-2026",
        title: "Aston Gardens at Parkland Commons Concert",
        address: "5999 N University Dr, Parkland, FL",
        date: "July 13, 2026",
        image: "/photos/events/community-25.jpg"
      },
      {
        id: "ev-sunscape-boca-raton-assisted-living-concert-july-11-2026",
        title: "Sunscape Boca Raton Assisted Living Concert",
        address: "22501 Boca Rio Rd, Boca Raton, FL",
        date: "July 11, 2026",
        image: "/photos/events/community-24.jpg"
      },
      {
        id: "ev-sunscape-boca-raton-memory-care-concert-july-10-2026",
        title: "Sunscape Boca Raton Memory Care Concert",
        address: "22501 Boca Rio Rd, Boca Raton, FL",
        date: "July 10, 2026",
        image: "/photos/events/community-23.jpg"
      },
      {
        id: "ev-aston-gardens-at-parkland-commons-concert-june-15-2026",
        title: "Aston Gardens at Parkland Commons Concert",
        address: "5999 N University Dr, Parkland, FL",
        date: "June 15, 2026",
        image: "/photos/events/holiday-11.jpg"
      },
      {
        id: "ev-sunscape-boca-raton-assisted-living-concert-june-8-2026",
        title: "Sunscape Boca Raton Assisted Living Concert",
        address: "22501 Boca Rio Rd, Boca Raton, FL",
        date: "June 8, 2026",
        image: "/photos/events/community-01.jpg"
      },
      {
        id: "ev-sunscape-boca-raton-memory-care-concert-june-7-2026",
        title: "Sunscape Boca Raton Memory Care Concert",
        address: "22501 Boca Rio Rd, Boca Raton, FL",
        date: "June 7, 2026",
        image: "/photos/events/community-02.jpg"
      },
      {
        id: "ev-cura-living-at-boca-raton-concert-june-6-2026",
        title: "Cura Living at Boca Raton Concert",
        address: "2950 NW 5th Ave, Boca Raton, FL",
        date: "June 6, 2026",
        image: "/photos/events/community-03.jpg"
      },
      {
        id: "ev-harborchase-of-boynton-beach-concert-april-11-2026",
        title: "HarborChase of Boynton Beach Concert",
        address: "11810 S Military Trl, Boynton Beach, FL",
        date: "April 11, 2026",
        image: "/photos/events/community-04.jpg"
      },
      {
        id: "ev-the-carlisle-palm-beach-concert-march-21-2026",
        title: "The Carlisle Palm Beach Concert",
        address: "450 E Ocean Ave, Lantana, FL",
        date: "March 21, 2026",
        image: "/photos/events/community-05.jpg"
      },
      {
        id: "ev-brookdale-palm-beach-gardens-concert-march-14-2026",
        title: "Brookdale Palm Beach Gardens Concert",
        address: "11381 Prosperity Farms Rd, Palm Beach Gardens, FL",
        date: "March 14, 2026",
        image: "/photos/events/community-07.jpg"
      },
      {
        id: "ev-lourdes-noreen-mckeen-residence-concert-january-16-2026",
        title: "Lourdes Noreen McKeen Residence Concert",
        address: "315 S Flagler Dr, West Palm Beach, FL",
        date: "January 16, 2026",
        image: "/photos/events/community-08.jpg"
      },
      {
        id: "ev-the-arbor-at-delray-fall-concert-october-11-2025",
        title: "The Arbor at Delray Concert",
        address: "6595 Morikami Park Rd, Delray Beach, FL",
        date: "October 11, 2025",
        image: "/photos/events/community-09.jpg"
      },
      {
        id: "ev-the-atrium-at-boca-raton-performance-october-2-2025",
        title: "The Atrium at Boca Raton Performance",
        address: "1080 NW 15th St, Boca Raton, FL",
        date: "October 2, 2025",
        image: "/photos/events/community-10.jpg"
      },
      {
        id: "ev-aston-gardens-at-parkland-commons-performance-july-20-2025",
        title: "Aston Gardens at Parkland Commons Performance",
        address: "5999 N University Dr, Parkland, FL",
        date: "July 20, 2025",
        image: "/photos/events/community-11.jpg"
      },
      {
        id: "ev-advent-square-senior-living-concert-july-19-2025",
        title: "Advent Square Senior Living Concert",
        address: "4798 N Dixie Hwy, Boca Raton, FL",
        date: "July 19, 2025",
        image: "/photos/events/community-12.jpg"
      },
      {
        id: "ev-the-arbor-at-delray-summer-concert-june-8-2025",
        title: "The Arbor at Delray Concert",
        address: "6595 Morikami Park Rd, Delray Beach, FL",
        date: "June 8, 2025",
        image: "/photos/events/holiday-06.jpg"
      },
      {
        id: "ev-aston-gardens-at-parkland-commons-spring-concert-june-5-2025",
        title: "Aston Gardens at Parkland Commons Concert",
        address: "5999 N University Dr, Parkland, FL",
        date: "June 5, 2025",
        image: "/photos/events/community-15.jpg"
      },
      {
        id: "ev-covenant-village-center-senior-facility-concert-april-4-2025",
        title: "Covenant Village Center Concert",
        address: "9211 W Broward Blvd, Plantation, FL",
        date: "April 4, 2025",
        image: "/photos/events/community-16.jpg"
      },
      {
        id: "ev-elegance-at-lake-worth-performance-october-26-2024",
        title: "Elegance At Lake Worth Performance",
        address: "9948 Woodwind Ln, Wellington, FL",
        date: "October 26, 2024",
        image: "/photos/events/community-17.jpg"
      },
      {
        id: "ev-celebration-villa-of-deer-creek-concert-december-3-2022",
        title: "Celebration Villa of Deer Creek Concert",
        address: "2403 W Hillsboro Blvd, Deerfield Beach, FL 33442",
        date: "December 3, 2022",
        image: "/photos/events/community-27.jpg"
      },
      {
        id: "ev-grand-villa-of-boynton-beach-performance-november-25-2022",
        title: "Grand Villa of Boynton Beach Performance",
        address: "1935 South Federal Hwy, Boynton Beach, FL",
        date: "November 25, 2022",
        image: "/photos/events/community-18.jpg"
      }
    ]
  }
];
