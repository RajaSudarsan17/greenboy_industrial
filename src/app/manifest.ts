import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Green Boy India',
    short_name: 'Green Boy',
    description: 'Diesel engines, gensets and hybrid power systems for CPCB IV+.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f2f7ef',
    theme_color: '#f2f7ef',
    icons: [
      { src: '/icon.png', sizes: '192x192', type: 'image/png' },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  };
}
