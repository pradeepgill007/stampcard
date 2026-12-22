import type { MetadataRoute } from 'next';

// Makes "Add to Home Screen" open the card as an app; iPhones only allow
// push notifications for such home-screen apps. No start_url: the icon opens
// the page it was added from, i.e. the customer's own card.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Stempelkarte',
    short_name: 'Stempelkarte',
    display: 'standalone',
    background_color: '#fafafa',
    theme_color: '#fafafa',
  };
}
