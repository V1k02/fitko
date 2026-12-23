import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { NATURE_BACKGROUNDS, preloadImage } from '../utils/natureBackgrounds';

interface NatureBackgroundProps {
  selectedId?: string;
  autoRotate?: boolean;
  intensity?: 'subtle' | 'balanced' | 'deep';
  reduceMotion?: boolean;
}

/** How much of the ground colour sits over the photo. */
const TINT = { subtle: 0, balanced: 0.28, deep: 0.55 };

/** Fixed stops, because the heading starts about 8.5rem down on every screen size. */
const SCRIM = [
  [0.76, '0'],
  [0.64, '2.75rem'],
  [0.48, '4.75rem'],
  [0.45, '5.75rem'],
  [0.54, '7rem'],
  [0.7, '8.75rem'],
  [0.82, '11.5rem'],
  [0.92, '16rem'],
  [1, '94%'],
]
  .map(([alpha, at]) => `rgb(11 29 22 / ${alpha}) ${at}`)
  .join(', ');

const PHOTOS = NATURE_BACKGROUNDS.filter((p) => !p.isSolidColor);

/**
 * The scene sits behind the page heading and dissolves into the ground colour,
 * so everything you read or tap below it is on a solid surface.
 */
export const NatureBackground: React.FC<NatureBackgroundProps> = ({
  selectedId = 'alpine-lake',
  autoRotate = false,
  intensity = 'balanced',
  reduceMotion = false,
}) => {
  const [currentId, setCurrentId] = useState(selectedId);
  const [shownUrl, setShownUrl] = useState('');

  useEffect(() => setCurrentId(selectedId), [selectedId]);

  const photo = NATURE_BACKGROUNDS.find((p) => p.id === currentId) || NATURE_BACKGROUNDS[0];
  const isSolid = Boolean(photo.isSolidColor || !photo.url);

  // Swap only once the image is ready, so the crossfade never flashes
  useEffect(() => {
    if (isSolid) {
      setShownUrl('');
      return;
    }
    let stale = false;
    preloadImage(photo.url).then(() => {
      if (!stale) setShownUrl(photo.url);
    });
    return () => {
      stale = true;
    };
  }, [photo.url, isSolid]);

  // Change scene every 3 minutes when enabled
  useEffect(() => {
    if (!autoRotate || isSolid) return;
    const interval = setInterval(() => {
      setCurrentId((prev) => PHOTOS[(PHOTOS.findIndex((p) => p.id === prev) + 1) % PHOTOS.length].id);
    }, 180000);
    return () => clearInterval(interval);
  }, [autoRotate, isSolid]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[23rem] overflow-hidden select-none md:h-[27rem]"
    >
      <AnimatePresence>
        {shownUrl && (
          <motion.div
            key={shownUrl}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 1.2 }}
            className="absolute inset-0 bg-cover bg-[center_35%]"
            style={{ backgroundImage: `url(${shownUrl})` }}
          />
        )}
      </AnimatePresence>
      {shownUrl && (
        <>
          <div className="absolute inset-0 bg-ground transition-opacity duration-500" style={{ opacity: TINT[intensity] }} />
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(to bottom, ${SCRIM})`,
            }}
          />
        </>
      )}
    </div>
  );
};
