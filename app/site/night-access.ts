export type NightKey = 'aspen' | 'newyork' | 'tropez' | 'paris' | 'stbarth'

export type NightAccessData = {
  slug: string
  title: string
  edition: string
  place: string
  date: string
  about: string
  founder: boolean
}

export const NIGHT_ACCESS: Record<NightKey, NightAccessData> = {
  aspen: {
    slug: 'aspen-winter-edition',
    title: 'The Winter Edition, Aspen',
    edition: 'Winter Edition',
    place: 'Aspen, Colorado',
    date: 'Saturday, February 20, 2027',
    about:
      'The Winter Edition brings Maison Sanguine to Aspen, Colorado, for a single night set against the peaks and the snow. An evening designed by the House from the first arrival to the final hour, where music, hospitality and atmosphere come together in one place.',
    founder: true,
  },
  newyork: {
    slug: 'new-york-spring-edition',
    title: 'The Spring Edition, New York',
    edition: 'Spring Edition',
    place: 'New York, New York',
    date: 'Monday, May 3, 2027',
    about:
      'The Spring Edition brings Maison Sanguine to New York for a single night in the city that never sleeps. An evening designed by the House from the first arrival to the final hour, where music, hospitality and atmosphere come together in one place.',
    founder: false,
  },
  tropez: {
    slug: 'rite-of-summer-saint-tropez',
    title: 'Rite of Summer, Saint-Tropez',
    edition: 'Rite of Summer',
    place: 'Saint-Tropez, France',
    date: 'Saturday, July 24, 2027',
    about:
      'Rite of Summer brings Maison Sanguine to Saint-Tropez for a single night under the Riviera sky. An evening designed by the House from the first arrival to the final hour, where music, hospitality and atmosphere come together in one place.',
    founder: false,
  },
  paris: {
    slug: 'paris-fall-edition',
    title: 'The Fall Edition, Paris',
    edition: 'Fall Edition',
    place: 'Paris, France',
    date: 'Saturday, October 2, 2027',
    about:
      'The Fall Edition brings Maison Sanguine home to Paris, where the House was born, for a single night. An evening designed by the House from the first arrival to the final hour, where music, hospitality and atmosphere come together in one place.',
    founder: false,
  },
  stbarth: {
    slug: 'msnye-2027-rio-de-janeiro',
    title: "New Year's Eve, Saint-Barth",
    edition: "New Year's Eve",
    place: 'Saint-Barthelemy, FWI',
    date: 'Friday, December 31, 2027',
    about:
      "New Year's Eve brings Maison Sanguine to Saint-Barthelemy to close the year on the island, for a single night. An evening designed by the House from the first arrival to the final hour, where music, hospitality and atmosphere come together in one place.",
    founder: false,
  },
}

export const NIGHT_ACCESS_COPY = {
  request: 'Request Access',
  member: 'Continue with My MS',
  guest: 'Request Access',
  access: 'Access',
  includes: 'This Night Includes',
  close: 'Close',
  previous: 'Previous',
  next: 'Next',
  hospitalityTitle: 'House Hospitality',
  hospitalityText:
    'A selection of champagnes, spirits and cocktails carefully curated by the House, as well as a personalised welcome shaped by the preferences provided in advance.',
  membershipTitle: 'My MS Membership',
  founderText:
    'For the first Season of Maison Sanguine, members join directly and receive priority admission to the nights and experiences of the Season.',
  membershipText:
    "My MS gives you access to the entire Maison Sanguine universe, where hospitality, entertainment and community meet. Discover new experiences, meet the members of the community and access all the House's services, wherever you are in the world.",
}

export const NIGHT_ACCESS_GALLERY = [1, 2, 3, 4].map(n => `/night-covers/my-ms-${n}.jpg`)

export const NIGHT_HOSPITALITY_GALLERY = [1, 2, 3].map(n => `/night-covers/hospitality-${n}.jpg`)
