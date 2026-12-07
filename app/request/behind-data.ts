import type { BehindItem } from './Behind'

export const BEHIND_COPY = {
  eyebrow: 'While you wait',
  title: ['Behind', 'the nights'] as [string, string],
  text: 'Discover how each Maison Sanguine night comes to life, from the first sketch to the final hour.',
}

export const BEHIND_ITEMS: BehindItem[] = [
  { theme: 'Scenography', title: 'Designing the space', poster: '/behind/scenography.jpg', video: '/behind/scenography.mp4' },
  { theme: 'Mixology', title: 'The signature cocktails', poster: '/behind/mixology.jpg', video: '/behind/mixology.mp4' },
  { theme: 'Music', title: 'Composing the night', poster: '/behind/music.jpg', video: '/behind/music.mp4' },
  { theme: 'Hospitality', title: 'The art of welcome', poster: '/behind/hospitality.jpg', video: '/behind/hospitality.mp4' },
  { theme: 'Atmosphere', title: 'Light and matter', poster: '/behind/atmosphere.jpg', video: '/behind/atmosphere.mp4' },
]
