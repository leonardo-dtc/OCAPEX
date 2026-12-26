import type { Person, TeamSeat } from './types';

// Bios are each member's own words. No one's email address belongs here: the repository is public.
export const people: Person[] = [
  {
    id: 'leonardo-carvalho',
    name: 'Leonardo Carvalho',
    role: 'Founder + President',
    group: 'leadership',
    school: 'Groton School, MA',
    bio: 'Leonardo will graduate in 2028 at Groton School, MA. He plays the violin and viola, performing and ranking in statewide and nationwide events. Outside of music, he plays ice hockey competitively and enjoys soccer and rowing.',
    photo: '/photos/team/leonardo.jpg',
    photoAlt: 'Leonardo Carvalho playing the violin',
    // Full first-person story from the old pop-up, one string per paragraph, verbatim, with the
    // paragraphs Leonardo added on 2026-11-30: his siblings and their first performance (after
    // "OCAPEX was born."), the opening of the next paragraph, and the thank-you after the
    // opportunities paragraph.
    story: [
      "I started playing the violin when I was six years old, and at twelve, I began playing the viola too, drawn to its deep, rich sound. Between the viola and hockey, I found an opportunity at Groton School in New England where I could continue enriching both, as well as my other passions.",
      "Music has been a major part of my life, not only because of orchestra and chamber music, but because of the discipline, collaboration, and friendships that music has taught me.",
      "In 2022, when I was thirteen, my viola teacher brought me along to perform at a senior living center. During the concert, I watched as residents began to smile, sing or hum along, and even get up from their walkers to dance to the melodies they recognized. Seeing the joy that the music spread throughout the room changed my perspective on performing completely.",
      "I realized that young musicians like me would spend months preparing a piece, putting in our blood, sweat, and tears. Then, we would perform it once or twice, at a teacher’s recital or a competition, and move onto the next one. I began connecting the dots: what if we could create new performances for those aspiring musicians while bringing joy to those who need it?",
      "From this question, OCAPEX was born.",
      "It started with me and my siblings. We had learned an arrangement for a theme mashup and were excited to bring it to others. This presented the perfect opportunity for us to exhibit our efforts in a meaningful manner.",
      "After our initial performance, I recognized the potential for expansion of our group. As such, I started reaching out to musicians I already knew, and sending messages to groups who may have been interested in joining. My mom also presented the group to parent circles and friends. Slowly but surely, my spontaneous idea started to become something real. The journey began from a small circle of friends and became a student-led nonprofit organization where young musicians use the talents they hone to serve the community.",
      "I have found out that music does not just mean performing; it starts conversations, creates intergenerational friendships, and reminds people that they have not been forgotten.",
      "Today, OCAPEX has provided over 50 community performances, having brought together students from all over South Florida to perform in senior homes, hospitals, memorial events, and charity concerts. We’ve partnered with wonderful organizations such as Imagina Children’s Foundation, which funds various educational and artistic projects for underprivileged children in León, Mexico, and the Ann Storck Center, which cares for people of all ages affected by developmental disabilities. With Imagina, we were able to raise more than $10,000 for the children and families they serve. Performing at Ann Storck for residents who don’t get visitors often has been very meaningful to me as well.",
      "However, among the most purposeful opportunities offered through OCAPEX is watching younger students grow. Some of them step onto a stage for the first time through our organization, starting out shy and timid. As they progress performance after performance, the hesitation begins slipping away and their true selves start to shine. They learn that music is a blessing and a form of expression rather than a hobby they were forced into or a relentless cycle of recitals and competitions. Honestly, watching them realize that has become as worthwhile as performing.",
      "I wanted to thank my brother and sister for being there every step of the way. They have been showing up to each performance since the beginning, and without them none of this would be possible. I also wanted to voice my appreciation for my parents, who have supported our growth throughout this wonderful journey.",
      "As OCAPEX continues to grow, I hope it turns into more than just a music organization. I want it to become a place where the youth can learn that their talents can be used for a greater purpose: to serve someone else.",
      "To me, true success is not defined by our own achievements.",
      "It is the opportunities we can create for others.",
    ],
    // From the "Musical Experience" list in his old story pop-up.
    awards: [
      'Violin Peel Music Festival: Winner (2019)',
      'Palm Beach All-County Orchestra: 2nd Stand Viola (2023, 2024)',
      'Florida All-State Orchestra (grades 9 to 10): 1st Stand Viola, 2nd Stand Viola (2023, 2024)',
      'Florida Youth Orchestra, Symphony Orchestra: 1st Violin (2022)',
      'Florida Youth Orchestra, Principal Orchestra: 2nd Violin (2023, 2024)',
      'Florida Federation of Music Clubs (FFMC) State Junior Convention, String Quartet, Difficulty I: Winner (2024)',
      'Florida Federation of Music Clubs (FFMC) State Junior Convention, Viola Concerto, Junior III: Winner (2024)',
      'Florida Federation of Music Clubs (FFMC) State Junior Convention, Viola Solo, Advanced II: Winner (2024)',
      'Florida Federation of Music Clubs (FFMC) State Junior Convention, Viola Sight-Playing, Advanced II: Winner (2025)',
      'Florida Federation of Music Clubs (FFMC) State Junior Convention, Violin-Viola Duet, Difficulty II: Winner (2025)',
      'Charleston International Music Competition: Winner (2025)',
      'NY Classical Carnegie Hall Concert: Violin Concerto Winner’s Concert (2025)',
    ],
  },
  {
    id: 'ziqi-qin',
    name: 'Ziqi Qin',
    role: 'Co-Founder + Vice President',
    group: 'leadership',
    school: 'American Heritage School, FL',
    bio: 'Ziqi will graduate in 2028 at American Heritage School, FL. She plays the violin, recognized with multiple state and national awards. Outside of music, she enjoys swimming, painting, and other arts.',
    photo: '/photos/team/ziqi.jpg',
    photoAlt: 'Ziqi Qin holding a violin',
  },
  {
    id: 'adriano-carvalho',
    name: 'Adriano Carvalho',
    role: 'Co-Founder + Secretary',
    group: 'leadership',
    school: 'American Heritage School, FL',
    bio: 'Adriano will graduate in 2029 at American Heritage School, FL. He plays the piano and cello, earning awards at state and national competitions. Outside of music, he enjoys playing ice hockey and piloting aircrafts.',
    photo: '/photos/team/adriano.jpg',
    photoAlt: 'Adriano Carvalho playing the cello',
  },
  {
    id: 'christina-koyama',
    name: 'Christina Koyama',
    role: 'Treasurer',
    group: 'leadership',
    school: 'American Heritage School, FL',
    bio: 'Christina will graduate in 2029 at American Heritage School, FL. She plays the piano and flute, earning awards at state, national, and international competitions. Outside of music, she enjoys hiking and spending time with her friends.',
    photo: '/photos/team/christina.jpg',
    photoAlt: 'Christina Koyama holding a trophy in front of a grand piano',
  },
  {
    id: 'willis-hongyuan-liu',
    name: 'Willis Hongyuan Liu',
    role: 'Art Director',
    group: 'leadership',
    school: 'St. Andrew’s School',
    bio: 'Willis will graduate in 2029 at St. Andrew’s School and is a talented clarinetist. Passionate about medicine and neuroscience, he enjoys bringing music and health awareness to seniors. He is also a competitive rifle shooter, with awards at the national and state levels.',
    photo: '/photos/team/willis.jpg',
    photoAlt: 'Willis Hongyuan Liu holding a clarinet',
  },
  {
    id: 'abhay-agarwal',
    name: 'Abhay Agarwal',
    role: 'General Manager',
    group: 'leadership',
    school: 'North Broward Preparatory School',
    // His profile is far longer than the other bios. The card shows the first two sentences and
    // `story` holds the rest, verbatim, shown under it when the card is opened.
    bio: 'Abhay Agarwal, a freshman at North Broward Preparatory School, is a young leader, innovator, and accomplished violinist who has earned recognition and awards at statewide levels. Driven by his passion for making a meaningful difference, Abhay founded Kind Kingdom in 2025, a nonprofit initiative dedicated to inspiring positive social change among young children.',
    photo: '/photos/team/abhay.jpg',
    photoAlt: 'Abhay Agarwal playing the violin',
    story: [
      'Recognizing the power of technology to shape young minds, he took the initiative to develop an interactive gaming platform that teaches essential values such as respect, kindness, cleanliness, positivity, and cooperation. Through his vision, leadership, and commitment to community service, Abhay is working to make character education engaging and accessible, empowering children to make positive choices in their everyday lives.',
      'Abhay also believes in using his musical talents to give back to the community. He especially enjoys performing the violin for senior citizens, bringing smiles to their faces and spreading joy through music.',
      'Outside of his leadership and community initiatives, Abhay enjoys playing tennis and reading books.',
    ],
  },
  {
    id: 'andrew-chen',
    name: 'Andrew Chen',
    role: 'President',
    group: 'junior',
    school: '',
    bio: 'Andrew is a violinist who has earned recognition at the state level after four years of study. He cares deeply about community, from young kids to seniors, and enjoys performing for seniors and enlightening senior communities through his music. He also helped found FreeCode Juniors, a program that introduces younger students to coding.',
    photo: '/photos/team/andrew.jpg',
    photoAlt: 'Andrew Chen holding a violin',
  },
  {
    id: 'zibo-nie',
    name: 'Zibo Nie',
    role: 'Vice President',
    group: 'junior',
    school: '',
    bio: 'Zibo is a violist who has been recognized with awards at the state and international levels. He competes nationally in VEX and FTC robotics and helped found FreeCode Juniors to teach coding to younger students. He also enjoys playing on his high school tennis team.',
    photo: '/photos/team/zibo.jpg',
    photoAlt: 'Zibo Nie holding a viola',
  },
  {
    id: 'jayden-cheng',
    name: 'Jayden Cheng',
    role: 'Art Director',
    group: 'junior',
    school: '',
    bio: 'Jayden Cheng is a cellist who has earned All-State honors and awards at international music competitions. He is also an accomplished math competitor with interests in data science and public policy. He shares his love of music and mathematics with others through community service and by helping younger students build their skills and confidence.',
    photo: '/photos/team/jayden.jpg',
    photoAlt: 'Jayden Cheng smiling with a cello',
  },
  {
    // The bio and the title are the ones Leonardo sent (2026-12-26), word for word; the seat below sets the order.
    id: 'zachary-qian-liu',
    name: 'Zachary Qian-Liu',
    role: 'Program Co-Director',
    group: 'health',
    school: 'American Heritage School, FL',
    bio: 'Zachary Qian-Liu will graduate in 2032 from American Heritage School, Florida. He is passionate about mathematics and science, with interests in debate and fencing. As a dedicated violinist, he has earned numerous awards at the state level through music competitions. Beyond academics and music, Zach has been actively involved in community service through OCAPEX since fourth grade. He enjoys giving back to the community and sharing his time and skills with others.',
    photo: '/photos/team/zachary.jpg',
    photoAlt: 'Zachary Qian-Liu smiling with a violin',
  },
  {
    // The Massachusetts chapter's, shown through their seat in teamSeats below. The words are
    // Leonardo's (2026-12-25).
    id: 'aaron-dufrend',
    name: 'Aaron duFrend',
    role: 'Board Member',
    group: 'leadership',
    chapter: 'groton',
    school: 'Groton School, MA',
    bio: 'Aaron will graduate in 2028 at Groton School, MA. He plays the violin and also enjoys composing in his free time. Outside of music, he runs cross country and coxes for the crew team. He also is a Classics enthusiast and an avid football fan.',
    photo: '/photos/team/aaron.jpg',
    photoAlt: 'Aaron duFrend playing the violin in a red hat',
  },
];

/**
 * Places on a team beside the role someone has in `people`. First the two who run OCAPEX@Health, Willis
 * before Zachary (Leonardo, 2026-12-26). Then the Massachusetts chapter's team, as
 * Leonardo named it on 2026-12-22: two heads, three board members and one junior board member. The Team
 * page shows them in this order; whoever has no `person` yet is not on the page (Leonardo, 2026-12-25: hidden until their bio and photo come). To introduce someone,
 * add them to `people` above with the same `group` and `chapter`, and give their id here as `person`.
 */
export const teamSeats: TeamSeat[] = [
  { id: 'health-willis-hongyuan-liu', chapter: 'south-florida', group: 'health', role: 'Program Founder and Director', name: 'Willis Hongyuan Liu', person: 'willis-hongyuan-liu' },
  { id: 'health-zachary-qian-liu', chapter: 'south-florida', group: 'health', role: 'Program Co-Director', name: 'Zachary Qian-Liu', person: 'zachary-qian-liu' },
  { id: 'groton-leonardo-carvalho', chapter: 'groton', group: 'leadership', role: 'Chapter Head', name: 'Leonardo Carvalho', person: 'leonardo-carvalho' },
  { id: 'groton-cora-loomis', chapter: 'groton', group: 'leadership', role: 'Chapter Head', name: 'Cora Loomis' },
  { id: 'groton-aaron-dufrend', chapter: 'groton', group: 'leadership', role: 'Board Member', name: 'Aaron duFrend', person: 'aaron-dufrend' },
  { id: 'groton-manato-tanaka', chapter: 'groton', group: 'leadership', role: 'Board Member', name: 'Manato Tanaka' },
  { id: 'groton-sophie-kopp-hills', chapter: 'groton', group: 'leadership', role: 'Board Member', name: 'Sophie Kopp-Hills' },
];
