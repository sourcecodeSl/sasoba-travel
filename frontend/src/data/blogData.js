// Built-in blog posts, used until the admin database answers (and as the starter content in seed.json).
// Body format: blank line between paragraphs, "## " starts a heading, "- " starts a bullet.

const place = (slug) => `/images/places/${slug}.jpg`;

export const BLOG_CATEGORIES = ['Travel Guides', 'Wildlife', 'Culture', 'Beaches', 'Itineraries'];

export const POSTS = [
  {
    slug: 'best-time-to-visit-sri-lanka',
    title: 'The Best Time to Visit Sri Lanka: A Month-by-Month Guide',
    excerpt:
      'Sri Lanka has two monsoons, which means there is always a sunny coast somewhere. Here is how to pick the right months for beaches, safaris and the hill country.',
    category: 'Travel Guides',
    author: 'Sasoba Travels',
    publishedOn: '2026-11-20',
    image: place('mirissa'),
    tags: ['best time to visit', 'weather', 'planning'],
    body: `Sri Lanka is one of the few destinations you can visit all year round. Two monsoons sweep across the island at different times, so while one coast is wet, the other is usually bright and calm. The trick is simply to plan your route around the season.

## December to April: west coast, south coast and hill country

This is the classic season for most travellers. The beaches of the south and west coast, from Bentota to Mirissa and Tangalle, are at their best, with calm seas and long sunny days. It is also a lovely time for the Cultural Triangle and the tea country around Ella and Nuwara Eliya.

- Best for: beach holidays, whale watching off Mirissa, Sigiriya and Kandy
- Good to know: this is the busiest season, so book hotels early

## May to September: the east coast

When the south-west monsoon arrives, the east coast comes into its own. Trincomalee, Pasikudah and Arugam Bay enjoy dry weather and clear water, perfect for snorkelling and surfing. The Cultural Triangle stays largely dry too.

- Best for: east-coast beaches, surfing at Arugam Bay, the Minneriya elephant gathering
- Good to know: the famous Esala Perahera in Kandy usually takes place in July or August

## October and November: the inter-monsoon months

These months bring afternoon showers across much of the island, but also greener landscapes, quieter sites and better hotel rates. With a flexible itinerary they can be a rewarding time to travel.

## Let us plan around the weather

Every Sasoba journey is designed around the season you travel in. Tell us your dates and we will suggest the route with the best weather for you.`,
  },
  {
    slug: 'sri-lanka-wildlife-safari-guide',
    title: 'Sri Lanka Wildlife Safari Guide: Leopards, Elephants and Whales',
    excerpt:
      'From leopards in Yala to the great elephant gathering at Minneriya, Sri Lanka packs remarkable wildlife into a small island. Here is where and when to go.',
    category: 'Wildlife',
    author: 'Sasoba Travels',
    publishedOn: '2026-11-05',
    image: place('yala'),
    tags: ['safari', 'wildlife', 'national parks'],
    body: `Few places pack so much wildlife into such a small space. In a single trip you can track leopards, watch herds of wild elephants and see blue whales off the south coast.

## Yala National Park

Yala is famous for having one of the highest densities of leopards in the world. Early-morning and late-afternoon game drives give the best chance of a sighting, along with sloth bears, crocodiles, elephants and a huge variety of birds.

## Wilpattu National Park

Sri Lanka's largest national park is wilder and much quieter than Yala. Its natural lakes, called villus, attract leopards, sloth bears and deer, and you will often have a sighting all to yourself.

## Minneriya and Kaudulla

From roughly July to October, hundreds of elephants gather around the shrinking reservoirs of Minneriya and Kaudulla. Known as "The Gathering", it is one of Asia's great wildlife spectacles.

## Udawalawe

If elephants are your priority, Udawalawe offers almost guaranteed sightings all year, and the nearby Elephant Transit Home cares for orphaned calves before releasing them back to the wild.

## Whale watching at Mirissa

Between roughly November and April, blue whales, sperm whales and dolphins pass close to the south coast. Morning boat trips from Mirissa give you the best chance of calm water.

## Tips for a responsible safari

- Choose private jeeps and experienced naturalists who keep a respectful distance
- Go early: animals are most active at dawn
- Pack neutral-coloured clothing, binoculars and a sun hat

Our safari journeys pair the parks with comfortable lodges and expert guides, so every game drive counts.`,
  },
  {
    slug: 'two-week-sri-lanka-itinerary',
    title: 'The Perfect 2-Week Sri Lanka Itinerary',
    excerpt:
      'Ancient cities, misty tea hills, a safari and a few days on the beach: this two-week route shows the best of Sri Lanka at a relaxed pace.',
    category: 'Itineraries',
    author: 'Sasoba Travels',
    publishedOn: '2026-10-18',
    image: place('ella'),
    tags: ['itinerary', 'two weeks', 'tailor-made'],
    body: `Two weeks is the ideal amount of time for a first visit to Sri Lanka. It lets you see the island's highlights without rushing, with a private driver-guide handling every transfer.

## Days 1 to 4: The Cultural Triangle

Start with a night near the airport, then head inland to Sigiriya. Climb the Lion Rock fortress at sunrise, explore the cave temples of Dambulla and cycle among the ruins of the ancient city of Polonnaruwa.

## Days 5 and 6: Kandy

Drive south to Kandy, the last royal capital. Visit the Temple of the Sacred Tooth Relic, stroll around the lake and enjoy a traditional dance performance in the evening.

## Days 7 to 9: The hill country

Take the famous scenic train through the tea plantations towards Ella. Walk to Little Adam's Peak, see the Nine Arch Bridge and stay in a colonial-style tea bungalow.

## Days 10 and 11: Safari

Descend to Yala or Udawalawe for game drives in search of leopards and elephants.

## Days 12 to 14: The south coast

Finish with a few slow days by the sea in Mirissa, Tangalle or Galle, with time to explore the old streets of Galle Fort.

## Make it yours

This is just a starting point. We can swap the safari for more beach time, add a cooking class or slow the pace for families. Ask us for a personalised quote.`,
  },
  {
    slug: 'best-beaches-in-sri-lanka',
    title: 'The Best Beaches in Sri Lanka for Every Season',
    excerpt:
      'Golden bays in the south, quiet lagoons in the east and surf breaks at Arugam Bay: our pick of Sri Lanka beaches and when to visit them.',
    category: 'Beaches',
    author: 'Sasoba Travels',
    publishedOn: '2026-09-30',
    image: place('tangalle'),
    tags: ['beaches', 'south coast', 'east coast'],
    body: `With more than 1,300 kilometres of coastline, Sri Lanka has a beach for every kind of traveller. Because of the two monsoons, the best one for you depends on when you travel.

## South and west coast (December to April)

- Mirissa: palm-fringed bay, whale watching and relaxed beach cafés
- Tangalle: long, quiet beaches and some of the island's most beautiful boutique hotels
- Bentota: calm water, river safaris and water sports, an easy drive from Colombo
- Galle: stay inside the historic fort and spend the days on nearby beaches

## East coast (May to September)

- Trincomalee: clear water, snorkelling at Pigeon Island and whale watching
- Pasikudah: a shallow, sheltered bay that is ideal for families
- Arugam Bay: Sri Lanka's best-known surf spot with a laid-back village feel

## North-west coast

Kalpitiya is a remote lagoon peninsula known for kitesurfing and dolphin watching, perfect for travellers looking for something off the beaten track.

## Combine beach and culture

Most of our guests end their journey with a few days by the sea. Tell us when you are travelling and we will match you with the right coast and the right hotel.`,
  },
];
