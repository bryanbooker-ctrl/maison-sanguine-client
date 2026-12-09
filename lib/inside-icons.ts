import type { Metadata } from 'next'

export const insideIcons: Metadata['icons'] = {
  icon: [
    { url: '/inside/favicon.ico', sizes: 'any' },
    { url: '/inside/favicon-32.png', sizes: '32x32', type: 'image/png' },
    { url: '/inside/favicon-48.png', sizes: '48x48', type: 'image/png' },
    { url: '/inside/favicon-192.png', sizes: '192x192', type: 'image/png' },
    { url: '/inside/favicon-512.png', sizes: '512x512', type: 'image/png' },
  ],
  shortcut: '/inside/favicon.ico',
  apple: [{ url: '/inside/apple-icon.png', sizes: '180x180', type: 'image/png' }],
}
