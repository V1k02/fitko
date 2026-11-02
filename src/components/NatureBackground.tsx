import React, { useState, useEffect } from 'react';
import { NATURE_BACKGROUNDS, NaturePhoto, preloadImage } from '../utils/natureBackgrounds';

interface NatureBackgroundProps {
  selectedId?: string;
  autoRotate?: boolean;
  intensity?: 'subtle' | 'balanced' | 'deep';
  reduceMotion?: boolean;
  onPhotoChange?: (photo: NaturePhoto) => void;
}

export const NatureBackground: React.FC<NatureBackgroundProps> = ({
  selectedId = 'alpine-lake',
  autoRotate = false,
  intensity = 'balanced',
  reduceMotion = false,
  onPhotoChange,
}) => {
  const [currentId, setCurrentId] = useState<string>(selectedId);
  const [activeUrl, setActiveUrl] = useState<string>('');
  const [previousUrl, setPreviousUrl] = useState<string>('');
  const [isCrossfading, setIsCrossfading] = useState<boolean>(false);

  // Sync with prop change
  useEffect(() => {
    if (selectedId && selectedId !== currentId) {
      setCurrentId(selectedId);
    }
  }, [selectedId]);

  const isDarkBlue = currentId === 'dark-blue';

  // Handle image switching with preloading
  useEffect(() => {
    const photo = NATURE_BACKGROUNDS.find((p) => p.id === currentId) || NATURE_BACKGROUNDS[0];
    onPhotoChange?.(photo);

    if (photo.isSolidColor || !photo.url) {
      setActiveUrl('');
      setPreviousUrl('');
      return;
    }

    preloadImage(photo.url).then(() => {
      if (!activeUrl) {
        setActiveUrl(photo.url);
      } else if (activeUrl !== photo.url) {
        setPreviousUrl(activeUrl);
        setActiveUrl(photo.url);
        setIsCrossfading(true);
        const timer = setTimeout(() => {
          setIsCrossfading(false);
          setPreviousUrl('');
        }, reduceMotion ? 100 : 1400);
        return () => clearTimeout(timer);
      }
    });

    // Preload next image in sequence (filtering out solid colors)
    const photoList = NATURE_BACKGROUNDS.filter((p) => !p.isSolidColor);
    const currentIndex = photoList.findIndex((p) => p.id === photo.id);
    if (currentIndex !== -1) {
      const nextPhoto = photoList[(currentIndex + 1) % photoList.length];
      if (nextPhoto?.url) preloadImage(nextPhoto.url);
    }
  }, [currentId, activeUrl, reduceMotion]);

  // Optional auto-rotate every 3 minutes if enabled (only rotates nature photos)
  useEffect(() => {
    if (!autoRotate || isDarkBlue) return;
    const interval = setInterval(() => {
      setCurrentId((prev) => {
        const photoList = NATURE_BACKGROUNDS.filter((p) => !p.isSolidColor);
        const idx = photoList.findIndex((p) => p.id === prev);
        const nextIdx = (idx + 1) % photoList.length;
        return photoList[nextIdx].id;
      });
    }, 180000); // 3 minutes
    return () => clearInterval(interval);
  }, [autoRotate, isDarkBlue]);

  // If Classic Dark Blue is selected:
  if (isDarkBlue) {
    return (
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none bg-[#050a14]"
      >
        {/* Rich dark blue radial gradient */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 95% 75% at 50% -5%, #122543 0%, #0a1729 45%, #050a14 100%)',
          }}
        />
        {/* Ambient subtle cyan/blue glow at top */}
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] pointer-events-none opacity-45 blur-[100px]"
          style={{
            background: 'radial-gradient(circle, rgba(30, 80, 150, 0.45) 0%, rgba(10, 25, 55, 0) 70%)',
          }}
        />
        {/* Ambient subtle vignette */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 40%, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.45) 100%)',
          }}
        />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/40 via-black/10 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/50 via-black/15 to-transparent" />
      </div>
    );
  }

  // Adaptive overlay scrim opacities - tuned for vivid liquid glass clarity
  const scrimOpacity =
    intensity === 'subtle'
      ? 'bg-black/10'
      : intensity === 'deep'
      ? 'bg-black/45'
      : 'bg-black/25';

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none"
    >
      {/* Previous Image for seamless crossfade */}
      {previousUrl && (
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-100 transform-gpu transition-opacity duration-1000 ease-out"
          style={{
            backgroundImage: `url(${previousUrl})`,
            opacity: isCrossfading ? 0 : 1,
          }}
        />
      )}

      {/* Active Image - sharp, vivid, unblurred nature landscape */}
      {activeUrl && (
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-100 transform-gpu transition-opacity duration-1000 ease-out"
          style={{
            backgroundImage: `url(${activeUrl})`,
            opacity: 1,
          }}
        />
      )}

      {/* Adaptive Liquid Glass Overlay Scrim (Translucent tint that lets scenery shine through) */}
      <div className={`absolute inset-0 ${scrimOpacity} transition-colors duration-700`} />

      {/* Ultra-soft ambient vignette to frame the viewport gracefully */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 35%, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.4) 100%)',
        }}
      />
      <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/50 via-black/15 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/55 via-black/20 to-transparent" />
    </div>
  );
};
