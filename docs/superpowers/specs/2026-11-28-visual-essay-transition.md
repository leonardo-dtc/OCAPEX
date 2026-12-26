# OCAPEX transition design: the Visual Essay (2026-11-28)

**Status:** approved direction, to build. This is a transition design that replaces the current
(old) ocapex.com; the team may move to a different design later.

**Relation to the 2026-11-08 spec** (`2026-11-08-ocapex-site-rebuild-design.md`): this file replaces
its visual system (§5 tokens and type, §6 motion look) and its homepage (§8), and adds the Groton
chapter and the donation box. Everything else in that spec still binds: the data-first
architecture, the launch gate, URLs and redirects, accessibility and performance budgets, CSP,
dignity rules, and the copy rules.

## 1. What Leonardo decided (verbatim)

> Let's go with the visual essay for now. Rework the hero, and add the changes I specified. We don't
> need the "two dots at the end of the line". Build out the full site, with the changes from the team
> updates and this session. Note that this may not be the final design that we stick with for good,
> just a transition to move from our unupdated version. Images for the Mass performance are in Downloads.

Earlier in the same session:

> We enjoyed the personality and animation of the visual essay but also want to preserve the premium
> feeling of the other ones (12, 13). We especially want to have a good looking hero, due to the halo
> effect. […] we are adding Massachusetts, as a Groton chapter has been opened and a performance at
> RiverCourt Residences on Nov 1. Consider this across all pages. Furthermore, we are considering
> adding a donation box for the nonprofit on the website that should be accessible via QR code.

> The hero also has too much going on. […] I like the new Massachusetts map, but I don't think you
> need to say the outline is simplified, it's kind of implied. I like the numbers spelling out a
> paragraph, but I think the space should be prefilled rather than pushing out the text there.

## 2. Reference implementation

The approved mockup is `.superpowers/brainstorm/design-directions/11-visual-essay/` (`index.html`,
`style.css`, `essay.js`, `NOTES.md`). Its NOTES.md "Plan" section is the design system (palette roles,
type, scale, layout, motion script). Port it into the Astro site; do not link to the mockup files.
Pieces of `15-house-lights/` may be reused where named below (its three-panel map, its donate box and
`donate.html`, its count-up), but not its dark hall, lamps or serif.

## 3. Design system (binding)

- **Palette:** the instrument browns only (`src/styles/tokens.css` keeps its hex values). Roles as in
  11's NOTES: paper page, paper-deep second ground, ink text and outlines, umber secondary text and
  handwriting, varnish = concerts in care communities + primary button + counted numbers, rosin =
  concerts on public stages + pencil underline (never text), wash `#E9CFA6` = highlighter, one ink band
  (footer and the "Give" band may use it). Stage/spotlight/house-text only on ink.
- **Type:** Golos Text (variable 400 to 900) for everything; Mynerve for handwritten notes only (chart
  labels, photo captions, margin notes; never body text or controls). Load both through the Astro
  Fonts API (fontsource provider), replacing Libre Caslon and Archivo. Scale from 11's NOTES.
- **The dot is the only ornament.** Wordmark dot, chart dots, partner dot rows, ways-in markers, the
  full stop after Leo's story.
- **Banned (the "AI kit"):** eyebrow labels above headings, all-caps labels, roman numerals as
  decoration, `→` on links or buttons, `" · "` meta strings, one phrase of a headline in a different
  style, identical card triplets, big-number stat grids, cream + serif + terracotta. Retire the
  `Eyebrow` and `StaffRule` components and the Libre Caslon faces.
- **Photos** are "prints": square-cornered, a 1 px ink hairline or none, may tilt ±1.5° in the essay
  sections (never in the hero), with a Mynerve caption.
- **Controls:** buttons lift on hover and press down on click; text links fill with the wash
  highlighter on hover; the header nav draws an underline; visible focus everywhere (2 px ink outline
  with a paper offset on light grounds, spotlight on ink).
- **Voice:** first-person plural, plain sentences, sentence case. No em dashes. No invented facts.

## 4. The hero (reworked; the most important screen)

Leonardo: the hybrid's hero "has too much going on"; the hero matters because of the halo effect.
11's hero (headline, dot strip with years and a pencil note, count line, then photo and intro) is
also too busy. The new hero has **four things only**:

1. The headline, "Student musicians bringing live music to the people who need it most.", in Golos
   Text 900 at hero scale, left aligned, full measure (not a text-left/photo-right split).
2. One supporting sentence: who we are and where, including "South Florida and Massachusetts", ages 6
   to 20, student-led 501(c)(3), since 2022.
3. Two actions: **Host a visit** (primary) and **See every performance** (secondary, to the Archive).
   Donate lives in the header, not the hero.
4. One large photograph from the RiverCourt Residences concert (the new high-resolution set; pick
   between `IMG_8737` two violinists with residents watching, and `IMG_8736` residents in the
   foreground watching the musicians, by trying crops), wide and straight (no tilt), with one Mynerve
   caption: "RiverCourt Residences, Groton, Massachusetts. November 1, 2026."

No dot strip, no count line, no pencil arrow in the hero. Load sequence (once, under 1.2 s): the
headline lands by words, then the photo opens (clip-path reveal). The headline and the top of the
photo must be visible without scrolling at 1440×900, 1280×720, 1024×768 and 390×800. The photo is the
LCP element: serve it through `astro:assets` with responsive widths and `fetchpriority="high"`.

**Changed 2026-12-22 (Leonardo chose "Curtain with a card", with the photos still rotating; the
"Print" pile it replaced is kept in `.superpowers/brainstorm/hero-variations/`).** The headline,
sentence and two actions stand on a white card at the right of the first screen. Behind it his eight
photos (`src/data/hero-photos.ts`: the handshake first, then performances and time with residents by
turns) run edge to edge at the screen's full height, each in its own shape, because most are upright
and filling a wide screen with one would cut people's faces off. One photo, the lead, rests whole in
the space beside the card; the others wait in shade. Every six seconds the strip glides on by one
(`src/scripts/strip.ts`). It can be dragged, clicked, moved with dots or arrow keys and paused; it
waits off screen and never moves by itself with reduced motion. Captions (place, town, date) come from
the Archive's data. On phones the strip is on top and the card overlaps its lower edge. No `Donate`.

## 5. Homepage (in order)

1. Header: wordmark (OCAPEX with its dot), nav Our Story, Impact, Archive, Programs, Team, then
   Donate (text link), Join (outline button), Host a visit (filled button).
2. Hero (§4).
3. **It started with one visit.** 11's story scene (pinned on desktop, pencil underline, second
   sentence inks in, photo lands on Leo's portrait, highlighter along his question, and the
   sentence "OCAPEX was born.", with no dot or date beside it since 2026-12-23). Verbatim words from `people.ts`/the existing FirstVisit beats.
4. **Why it matters.** The research lede, sources linked as today.
5. **Four years in one chart.** 11's signature scrollytelling chart, one dot per performance from the
   data, with these changes: a new step after 2026, "November 2026: a second state" (the RiverCourt
   dot, first in Massachusetts); the map step uses 15's **three panels** (South Florida coast; Delray
   Beach and Boca Raton enlarged; Massachusetts) with the panel label **"Massachusetts"** (no
   "simplified" anywhere); controls Year / Kind of place / Map, Find a place, Replay, and "Read every
   performance as a list". The 2026 step names the next concert (Ann Storck Center, December 8).
6. **How it adds up.** The numbers written as a paragraph with count-ups. The slot is **prefilled**:
   every digit is present from the first frame as faint zeros that light up into the figure
   (`0,000+` to `3,000+`), tabular figures, nothing after it moves. Each figure keeps its `asOf` and the
   "How we count" link.
7. **Partners** (Ann Storck Center, Imagina) with their dot rows.
8. **Students teaching students** (Music Mentorship, Leo's quote, first session at Taft Street Baptist
   Church, Hollywood, August 22, 2026).
9. **Three ways in:** see the record, host a visit, join. Not three identical cards.
10. **Give:** the donation box and a "Scan to give" card with the QR code (§7).
11. Footer: ink band, "Text us: (786) 786-6003", socials, footer nav (adds Donate), chapters line
    ("South Florida, since 2022. Groton, Massachusetts, since 2026."), 501(c)(3) line, copyright.

**Removed:** 11's "The two dots at the end of the line" section (next and most recent). The next
concert appears in the chart's 2026 step and on the Archive. Also removed from the old build: the
score staff, the lights-down scene, door cards, stat grid.

## 6. Massachusetts: the Groton chapter (binding facts)

- A second chapter: **Groton, Massachusetts**, opened in 2026. South Florida is the founding chapter.
- First performance: **RiverCourt Residences, Groton, Massachusetts, November 1, 2026**, a confirmed
  community concert at a senior living community. Photos: the 8 originals in
  `~/Downloads/Notes for Giving/` (Canon, 5472 px, shot 2026-11-01 17:02 to 17:37).
- Say "South Florida and Massachusetts" or "two states" wherever place is described; never "across
  South Florida" for the whole organization. Do not invent anything else about Groton: no member
  counts, names, leaders, school affiliation, schedule, or the name "Notes for Giving"/"Notes of
  Giving" (unconfirmed; listed in §11).
- `decisions.grotonPublic` becomes `true` (Leonardo asked for the chapter across all pages).
- **Data model:** `Venue.state: 'FL' | 'MA'` (required); `OcEvent.chapter` becomes
  `'south-florida' | 'groton'` (default south-florida, derived from venue state); a `chapters` data
  file (`id`, `name`, `state`, `since`); the RiverCourt venue (city Groton, state MA, venueType
  senior-living, no street address unless verified, map position at town precision) and event; counts
  per chapter and total (47 listed performances, 29 places, 2 states as of 2026-11-28). Declared
  figures in `stats.ts` are unchanged.
- **Map:** `src/assets/map/` gains a Massachusetts outline built the same way as South Florida's
  (US Census cartographic boundary file via `scripts/build-map.mjs`; Groton sits in Middlesex County).
  If the download is unavailable, fall back to 15's simplified outline and record that in the ledger.
  Map views show the two regions as separate panels; never draw the East Coast between them.
- **Archive:** a chapter filter beside kind, year and place; rows show city and state.

## 7. The donation box and QR code

- New page **`/donate.html`**: phone-first (designed at 390 px), fast, no load animation, no pinned
  scenes. One box: who you are giving to in one line, an amount choice, a custom amount with its own
  error state, and one Give button. Reuse 15's `donate.html` structure, restyled.
- Homepage "Give" band (§5.10) and **Donate** in the header and footer of every page.
- **QR code:** encodes `https://ocapex.com/donate` (GitHub Pages serves `donate.html` at `/donate`).
  Generated at build time from a small, dependency-free encoder in the repo (port of the verified
  generator in the session scratchpad: byte mode, version 2, level M, mask chosen by penalty) or
  committed as an SVG produced by it. Black on white with its quiet zone, never recolored. The short
  address `ocapex.com/donate` is printed beside it with one line saying what it is for.
- **No payment processor is decided.** `decisions.donation` = `{ processorUrl: string | null; amounts:
  number[] | null }`. While `processorUrl` is null, Give opens an honest notice ("Online giving isn't
  connected yet. Text us at (786) 786-6003 to give.") and the launch gate fails. Placeholder amounts
  (25, 50, 100, 250) show while `amounts` is null; the launch gate lists them too. No claims about what
  gifts fund, tax deductibility, EIN, or matching.

## 8. Team updates

The working tree already has two new people, Abhay Agarwal (General Manager, leadership) and Jayden
Cheng (Art Director, junior), with their photos, a "More about" expander in `PersonCard`, and tests.
They are part of this build: keep them, restyle them with everything else.

## 9. Every other page (restyle + content changes)

- **Our Story:** mission (verbatim; its "South Florida" wording is Leonardo's to change, flag it),
  Leo's full story, why music matters with citations, timeline + a 2026 milestone "A second chapter
  opens in Groton, Massachusetts; first concert at RiverCourt Residences, November 1, 2026".
- **Impact:** the numbers paragraph, How we count, the two-region map with places by chapter,
  partners. "How we count" must say the declared figures date from before Groton (asOf 2026-09-10).
- **Archive:** the chart in free mode (Year / Kind of place / Map) as the data picture, filters
  (kind, year, place, chapter), every event grouped by year with the RiverCourt photos in its entry.
- **Programs:** say which programs run in which chapter (Music Mentorship: Hollywood, Florida, only).
- **Team:** restyled cards, including Abhay and Jayden.
- **Host a Visit / Join:** a "where are you?" choice (South Florida, or around Groton,
  Massachusetts). Contact stays the one text line until `decisions.chapterContacts` says otherwise
  (launch gate item).
- **Contact, Media & Dignity Standard, Privacy, 404, redirect stubs:** restyle; Contact gains a line
  for donation questions.
- `<title>`s and meta descriptions drop "South Florida" as the organization's whole scope.

## 10. What stays as built (do not regress)

Static Astro output, `build.format: 'file'`, CSP with hashed scripts only, GSAP loaded through the
existing loader only when motion is allowed, reduced motion and Save-Data respected, opacity-only
reveals (keyboard and screen-reader users can reach everything), no-JS readability, JS ≤120 KB gzip,
home LCP ≤2.5 s, axe clean on every page, no sideways scroll at 320/375/768/1280, redirects, sitemap,
the launch gate and its tests. All existing test suites keep passing, updated where the design
changed on purpose.

## 11. Open questions for Leonardo (add to the fact sheet and the launch report)

1. Payment processor and its URL; amounts; one-time and/or monthly; receipt wording; EIN display.
2. Who answers Host a Visit and Join for Massachusetts (same text line or a chapter contact)?
3. Is the chapter's public name "Notes for Giving" (the photo folder's name)?
4. RiverCourt Residences' street address (the pin is placed at the town until then).
5. Do the declared figures (70+ musicians, 2,000+ hours, …) get a post-Groton update?
6. Rewording of the mission statement's place wording.

## 12. Changes asked for on 2026-12-22 (one screen per section, shared controls)

Leonardo asked for the site to feel like a premium one, "simple, but gorgeous (animated, interactive)
and practical", with a slightly playful touch. Where this section and the ones above differ, this
one holds.

- **One screen per section.** Every page opens on a first section that fits under the header with
  room around it, and every other section fits one screen where that is practical (`.screen` in
  `global.css`; `--screen` in `tokens.css`). Checked at 1280 x 720 and 1440 x 900. Not made to fit:
  Leo's essay on Our Story and the Archive's list, whose filters stay in reach instead. Phones scroll.
- **The chart tells its story in one screen.** The eight scrolling steps are gone; one short note
  sits beside each view (`src/lib/essay-notes.ts`, all counts from the data). A concert in a new year
  no longer needs new words. Our Story's timeline is one line that scrolls sideways, with the years
  as buttons.
- **Shared controls** (`src/styles/controls.css`, started from `src/scripts/ui.ts`): the stretching
  highlight on every picker, set of tabs, donation amount and list; the site's own dropdowns over the
  native `<select>`; shelves that scroll sideways; sheets for the team and the giving notice. All are
  enhancements: without JavaScript every panel shows and the native controls work.
- **The hero's eight photos** stay six seconds each (`HOLD` in `src/scripts/strip.ts`). Leonardo chose
  them (`src/data/hero-photos.ts`); the pianist at The Arbor
  is from November 28, 2026, a concert not in the Archive yet (`date` there until it is, then `event`).
- **Smaller type everywhere:** visitors found the big headings too much. Headings are 800, not 900, a
  little looser, and at most 3rem (h1) and 2.2rem (h2); large reading text is at most 1.8rem. The scale
  is in `src/styles/tokens.css`.
- **The header's name** fills with liquid on hover or keyboard focus (`src/scripts/liquid.ts`,
  `src/components/Wordmark.astro`). **The tab icon** is the note in the round logo's gold ring
  (`scripts/build-logo.mjs`).
- **Giving is off until 2027:** no Donate page, links, or Give section. `decisions.donation.open: true`
  brings them all back, and the launch gate then asks for the processor and the amounts.
- **A tilted photo always has the white print border.**
- **The legal name,** Orange Chamber Apex Inc., is in every footer, on Impact and Privacy (and Donate, once open), and
  in the page data search engines read.
- **Team:** a tab per chapter, six leaders across. Massachusetts, as Leonardo named it: heads Leonardo
  Carvalho and Cora Loomis; board members Aaron duFrend, Manato Tanaka and Sophie Kopp-Hills
  (`teamSeats` in `src/data/people.ts`). The four without a bio and photo
  show a print with the note on it, and each is a launch-gate item. The leaders' prints are larger
  than the Junior Team's. A chapter may have a Junior Team (`group` in `people.ts` or `teamSeats`), which
  shows with that chapter's tab (`src/scripts/follow-tabs.ts`); Massachusetts has none since 2026-12-23,
  and its tab then shows no such section.
- **Color parts the sections, not lines.** `main > section` takes paper and deep paper in turn
  (`global.css`; `--ground` is the section's own color, `--tile` the other one). The dark rules between
  sections and over lists are gone; rows keep a soft hairline. `--paper-deep` is now `#ECDFC9`, a
  little deeper, so that the change is seen. A wrapper `div` holds the home page's story, because
  pinning it would otherwise change which sections are the even ones.
- **Every underline rises into a highlight on hover or focus.** The rule is in `global.css`; a page may
  set `--line` and `--rest` for a link, never its `background-size`
  (`tests/unit/style-rules.test.ts`).
- **The logo comes in once** at "OCAPEX was born" on Our Story: the note, then the circle around it, a
  second and a half in all, with no bounce and no hover (`src/scripts/sprout.ts`).
- **The circle is the note's hover:** pointing at the header's name or a blank team print draws the
  round logo's gold circle around the note (`src/components/NoteMark.astro`). Nothing tilts.
- **A link to a place on the same page scrolls there** briefly instead of jumping
  (`src/scripts/jump.ts`); the skip link and reduced motion still jump.
- **Three first impressions redone:** the mission on Our Story (highlighted phrases, the first concert
  beside a recent one), Join (six instruments, dealt out), and Where the money goes on Impact (a ticket
  per benefit concert, and what Imagina funds).
- **The Archive no longer sets the most recent concert apart;** it is the first of the list. What is
  coming up still shows above the list when there is something (`src/components/archive/NextUp.astro`).
- **The logo's circle is centered** on the note, and in the header the two settle onto the letters'
  middle line as the circle is drawn (`--drop` in `NoteMark.astro`). The browser tab's icon matches.
- **The team is centered:** names under their prints, short last rows in the middle, and the Junior Team
  under a centered heading. Five leaders or fewer fill the row with wider prints, about as tall as six.
- **One card, one print:** `--round`, `--shadow-card` and `--shadow-print` in `tokens.css`. Dates and
  "501(c)(3)" never break across lines. On a phone every row of tabs fits a 360px screen.
- **Going from page to page** is a short fade (`@view-transition`, off with reduced motion), and a page is
  fetched while the pointer rests on its link (`prefetch` in `astro.config.mjs`).
- **Adding a performance** is an edit to `events.ts` (plus `venues.ts` and `venue-coords.json` for a new
  place, and `photos.json` for photos). Tests of how the chart and counts read the record use a frozen
  copy (`tests/fixtures/record.ts`), so additions don't break them. "50+" holds until the Archive
  lists 60 (`statErrors`).
- **"Why it matters" is centered:** the photo and the words are one block in the middle of the page.
- **Rows of the Archive show their month and day** (`shortMonthDay` in `src/lib/dates.ts`, tested on every
  row; reading them out of `formatDate` had left them empty once its spaces became no-break ones).
- **The right-hand side of a row of the Archive is the street address,** not the place's name again
  (`eventAddress` in `src/lib/archive.ts`). The name comes first only where the title doesn't have it: the
  benefit concerts and the mentorship session. A new place needs its `address` in `venues.ts`.
- **The first Music Mentorship session was at Taft Street Baptist Church** (Pembroke Pines), where the Sound of
  Giving concert was. RiverCourt Residences has its address (8 W Main St, West Groton) and its map pin there.
- **Leonardo's words are locked** (2026-12-23): "Do not change the phrasing of any of these in future updates,
  only change the numbers." `tests/site/leonardos-words.test.ts` holds each text, letter for letter, with its
  numbers free, and what they took out. This overrides any older wording in this spec: the headings
  "It started with one visit", "Four years in one chart", "How it adds up", "Two partners, six dots" and
  "Three ways in" are gone, and so are the as-of dates beside figures. The date of the declared figures is
  said once, under How we count on Impact (`asOf` in `src/data/stats.ts`).
- **Life Care Center of Nashoba Valley** (Littleton, Massachusetts, December 6, 2026) is on record, from the
  photos in Leonardo's folder for that concert. It is the second place of the Massachusetts chapter.
- **Second list of texts (2026-12-25).** Leonardo rewrote the Our Story research section, its last block and the 2025
  milestone, the chart's hint, and the Archive's list heading and count; those are locked too. The Archive's count no
  longer explains the listed rows it leaves out. Impact opens on "Our impact" (Claude's wording, not locked). Its top
  photo is the trio at the Philippine Summer Cultural Festival, June 7, 2025, captioned with the piece: the same three
  players sit in the same seats in the channel's video "Pirates of the Carribean X Game of Thrones"
  (`youtube.com/watch?v=CsrOUiB4T1k`). `home/summer-festival-trio.jpg` is a crop of that event's `3.jpg`.
- **Third list of texts, and the concerts from the "New Photos/Concerts" folder (2026-12-25).** Leonardo rewrote the
  Programs, Team, Join, Host a Visit, Media Standard and Privacy texts and the Archive's heading ("Every event"); all are
  locked in the same test. The "Who it is for" and "Where it runs" lines and the "Our first session" shelf are gone from
  Programs; `#first-session` now leads to that session in the Archive, whose rows for mentorship show the square and no words.
  - 22 events and 249 photos added; the December 8 concert is confirmed. The Archive lists 70 performances
    (MorseLife's two are listed apart); the declared figure is 70+, and Leo's story says "over 60" until the 71st (`overValue`). A session on a video call is at the venue `online` (`venueType: 'online'`).
  - Names: the same place has the same name every time, with the holiday in it when the concert was for one
    (`tests/unit/data.test.ts`). A "Performance" and a "Concert" are different things to Leonardo: never turn one
    into the other. MorseLife's "Double Concert" is two concerts, November 25 and 26, 2025.
  - A concert can name its own kind of place (`kind` in `events.ts`): Sunscape's assisted living concerts are senior
    living, its others memory care. The chart, the Archive and the Impact map all read it (`kindOf`).
  - Photos: children's names on a whiteboard and a resident's name on a wheelchair are blurred in the saved copies. A new
    photo gets a description of its own (`alt`); the viewer's caption is always the event's name.
  - Aaron duFrend (Massachusetts) has a bio and a portrait. The Massachusetts branch is called Notes of Giving
    (`title` in `chapters.ts`). It is named on the Team tab, in the Archive's filter and in Programs' list as "Notes of
    Giving (Groton, MA)" (`chapterLabel`), and in a sentence on Programs, Our Story, Join and Host a Visit. The footer,
    Home and Impact say Groton, Massachusetts. Leonardo approved each wording; `leonardos-words.test.ts` holds them.
- **Later on December 25 (Leonardo):**
  - No captions on the photo prints beside "Music with a purpose" and "Our impact". Impact's top print is a student
    talking with two residents (Aston Gardens, December 23, 2026), in place of the festival trio.
  - The chart's second view is called "Type" ("Kind of place" before). Its label column fits "Rehab and nursing".
  - MorseLife Home is at 4920 Loring Dr, Office MLHC, West Palm Beach, FL 33417, and has its map pin, so no place waits at
    the side of the chart's map.
  - The Instrument Library is scrapped.
  - The Team page shows only people with a bio and a photo. Cora Loomis, Manato Tanaka and Sophie Kopp-Hills stay in
    `teamSeats` and appear once they are in `people`.
  - The chart's Map view has one dot per place, its area in proportion to its visits (`placeGroups`, `layoutMap`). A place's
    dots slide into the one for its last concert, which then says the place and its visits; a place with one concert keeps
    that concert's date and name. Year and Type still have a dot for each concert.
  - The prints on Our Story and Impact lie closer: the pictures overlap, not only their white borders, and no face is covered.
  - Join's piano and guitar prints show other students, picked by Leonardo: Covenant Village, April 4, 2025, and Life Care
    Center of Nashoba Valley, December 6, 2026 (a close crop, `home/groton-guitarist.jpg`).
  - Home is the first link in the menu and the footer. The logo still opens it too.
  - Added the Aston Gardens at Parkland Commons Piano Concert, June 28, 2026, with ten photos. The Archive lists 71
    performances, so Leo's story now says "over 70".
- **The last round before launch (December 25):**
  - A second click on a chosen dot lets it go, in all three views; so do the empty picture, Escape and Clear. The dots are
    toggle buttons (`aria-pressed`).
  - A link that filters the Archive ends in `#list`, so it lands on the list. When nothing fits, the list says so and offers
    every event back; Clear filters is off until a filter is on; the list fades for 0.18 s when it changes.
  - The photo viewer says which photo of how many, fetches the ones on either side, and moves with a swipe on a touch screen.
  - The first tooltip fades in (0.125 s), and so does the panel under the chart. Considered and left out: more entrances on
    scroll, parallax, photos that morph from page to page, a slide between photos with the arrow keys.
  - Removed: photos no page used (54, then the old hero and the old sharing picture), the seat card, the looping video, the
    settings that are settled (press list, lifetime total, how a figure is counted), two personal email addresses,
    graduation years stored but never shown, and the location data in 16 photos (the pixels are unchanged).
  - Old addresses pass visitors on without `noindex`. Only concerts open to the public are described to search engines as
    events. The sharing picture is the second photo of the homepage's strip.
  - Checked against the places' own sites: Elegance is in Lake Worth and the church in Pembroke Pines. A place renamed
    after a concert keeps the name it had that day.
  - The planning documents of November are kept on Leonardo's computer (`.superpowers/docs-archive/`), not in the repository.
- **December 26 (Leonardo):** TikTok is back in the footer. Contact gives two email addresses (`EMAILS` in `site.ts`), on that
  page only. Privacy says what a text or an email gives us. Two locked texts changed with their leave: music can help
  "counter" isolation, and Imagina has "early childhood classrooms". Places: Covenant Living of Florida (was Covenant
  Village Center), MorseLife (was MorseLife Home), La Posada at 3600 Masterpiece Way, and the Chinese Chamber of Commerce
  performance was at Ten Ten Seafood & Dim Sum, which hosted it. The ids and photo folders keep the old names, so old
  links still work.
