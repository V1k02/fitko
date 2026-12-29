import React, { useLayoutEffect, useRef, useState } from 'react';
import { animate, motion, useDragControls, useMotionValue, useReducedMotionConfig } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Exercise } from '../types';
import { activeLiftOf, alternativesOf } from '../utils/alternatives';
import { IconButton } from './ui/controls';

/** Space between neighbouring cards, in px */
const GAP = 16;

interface LiftSlotProps {
  main: Exercise;
  allExercises: Exercise[];
  onSwitch: (mainId: string, liftId: string) => void;
  renderCard: (lift: Exercise, isActive: boolean) => React.ReactNode;
}

/** One place in a split. Swiping sideways moves between the lift and its alternatives. */
export const LiftSlot: React.FC<LiftSlotProps> = ({ main, allExercises, onSwitch, renderCard }) => {
  const lifts: Exercise[] = [main, ...alternativesOf(main.id, allExercises)];
  if (lifts.length === 1) return <>{renderCard(main, true)}</>;
  return <Carousel main={main} lifts={lifts} allExercises={allExercises} onSwitch={onSwitch} renderCard={renderCard} />;
};

const Carousel: React.FC<LiftSlotProps & { lifts: Exercise[] }> = ({ main, lifts, allExercises, onSwitch, renderCard }) => {
  const activeId = activeLiftOf(main, allExercises).id;
  const index = lifts.findIndex((l) => l.id === activeId);
  const viewRef = useRef<HTMLDivElement>(null);
  const shownStep = useRef(0);
  const [step, setStep] = useState(0);
  const swiped = useRef(false);
  const controls = useDragControls();
  const reduceMotion = useReducedMotionConfig();
  const x = useMotionValue(0);

  useLayoutEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const measure = () => setStep(view.offsetWidth + GAP);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(view);
    return () => observer.disconnect();
  }, []);

  const slideTo = (i: number) =>
    animate(x, -i * step, reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 42 });

  useLayoutEffect(() => {
    // The first measurement and any resize should land in place, not slide
    if (shownStep.current !== step) {
      shownStep.current = step;
      x.stop();
      x.set(-index * step);
    } else {
      slideTo(index);
    }
  }, [index, step]);

  const go = (i: number) => {
    const target = Math.max(0, Math.min(lifts.length - 1, i));
    if (target === index) slideTo(index);
    else onSwitch(main.id, lifts[target].id);
  };

  return (
    <div role="group" aria-roledescription="carousel" aria-label={`${main.name} and alternatives`}>
      {/* Clip at the page edge, so neighbours slide in from off screen */}
      <div className="-mx-4 overflow-x-clip px-4 sm:-mx-6 sm:px-6">
        <div ref={viewRef}>
          <motion.div
            drag="x"
            dragListener={false}
            dragControls={controls}
            dragDirectionLock
            dragMomentum={false}
            dragElastic={0.18}
            dragConstraints={{ left: -(lifts.length - 1) * step, right: 0 }}
            style={{ x, touchAction: 'pan-y' }}
            className="relative"
            onPointerDown={(e) => {
              swiped.current = false;
              controls.start(e);
            }}
            onDragStart={() => {
              swiped.current = true;
            }}
            onDragEnd={(_, info) => {
              const travel = info.offset.x + info.velocity.x * 0.2;
              go(Math.abs(travel) > step * 0.3 ? index - Math.sign(travel) : index);
            }}
            // A swipe that starts on a button must not also press it
            onClickCapture={(e) => {
              if (!swiped.current) return;
              swiped.current = false;
              e.preventDefault();
              e.stopPropagation();
            }}
          >
            {lifts.map((lift, i) => (
              <div
                key={lift.id}
                inert={i !== index}
                className={i === index ? 'relative' : 'absolute inset-x-0 top-0'}
                style={{ transform: `translateX(calc(${i * 100}% + ${i * GAP}px))` }}
              >
                {renderCard(lift, i === index)}
              </div>
            ))}
          </motion.div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-1">
        <IconButton
          label={index > 0 ? `Switch to ${lifts[index - 1].name}` : 'No previous alternative'}
          disabled={index === 0}
          onClick={() => go(index - 1)}
          className="disabled:pointer-events-none disabled:opacity-30"
        >
          <ChevronLeft size={18} />
        </IconButton>
        <span className="flex gap-2" role="img" aria-label={`${index + 1} of ${lifts.length}`}>
          {lifts.map((l, i) => (
            <span
              key={l.id}
              className={`size-2 rounded-full transition-colors duration-200 ${i === index ? 'bg-ivory' : 'bg-raised-hover'}`}
            />
          ))}
        </span>
        <IconButton
          label={index < lifts.length - 1 ? `Switch to ${lifts[index + 1].name}` : 'No next alternative'}
          disabled={index === lifts.length - 1}
          onClick={() => go(index + 1)}
          className="disabled:pointer-events-none disabled:opacity-30"
        >
          <ChevronRight size={18} />
        </IconButton>
      </div>
    </div>
  );
};
