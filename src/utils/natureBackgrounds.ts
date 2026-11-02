/**
 * Curated high-resolution, calm nature photography background definitions and classic solid dark theme.
 * Sourced from royalty-free Unsplash photography optimized with WebP/quality parameters.
 */

export interface NaturePhoto {
  id: string;
  title: string;
  subtitle: string;
  url: string;
  thumbnailUrl: string;
  theme: 'mountain' | 'forest' | 'water' | 'mist' | 'minimal' | 'solid';
  isSolidColor?: boolean;
}

export const NATURE_BACKGROUNDS: NaturePhoto[] = [
  {
    id: 'alpine-lake',
    title: 'Alpine Lake & Misty Pines',
    subtitle: 'High Altitude Serenity',
    url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=2000&q=80',
    thumbnailUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=400&q=60',
    theme: 'water',
  },
  {
    id: 'misty-ridge',
    title: 'Misty Forest Ridges',
    subtitle: 'Pacific Northwest Calm',
    url: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=2000&q=80',
    thumbnailUrl: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=400&q=60',
    theme: 'forest',
  },
  {
    id: 'dolomites-peaks',
    title: 'Sunrise Alpine Peaks',
    subtitle: 'Rugged Mountain Horizons',
    url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=2000&q=80',
    thumbnailUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=400&q=60',
    theme: 'mountain',
  },
  {
    id: 'coastal-cliffs',
    title: 'Ocean Cliffs & Horizon',
    subtitle: 'Vast Coastal Atmosphere',
    url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=2000&q=80',
    thumbnailUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=400&q=60',
    theme: 'water',
  },
  {
    id: 'snowy-mountains',
    title: 'Snowy Peak Wilderness',
    subtitle: 'Crisp Glacial Solitude',
    url: 'https://images.unsplash.com/photo-1486870591958-9b9d0d1dda99?auto=format&fit=crop&w=2000&q=80',
    thumbnailUrl: 'https://images.unsplash.com/photo-1486870591958-9b9d0d1dda99?auto=format&fit=crop&w=400&q=60',
    theme: 'mountain',
  },
  {
    id: 'fir-canopy',
    title: 'Sunlit Evergreen Canopy',
    subtitle: 'Deep Forest Quietude',
    url: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=2000&q=80',
    thumbnailUrl: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=400&q=60',
    theme: 'forest',
  },
  {
    id: 'dark-blue',
    title: 'Classic Dark Blue',
    subtitle: 'Original Deep Navy Canvas',
    url: '',
    thumbnailUrl: '',
    theme: 'solid',
    isSolidColor: true,
  },
];

/**
 * Preload an image URL into browser cache smoothly
 */
export const preloadImage = (url: string): Promise<void> => {
  if (!url) return Promise.resolve();
  return new Promise((resolve) => {
    const img = new Image();
    img.src = url;
    img.onload = () => resolve();
    img.onerror = () => resolve(); // Always resolve so UI never hangs
  });
};
