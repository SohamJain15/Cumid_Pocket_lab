import { MotionConfig } from 'framer-motion';
import { DiaryStage } from '@/components/diary/DiaryStage';
import { HeroChapter } from '@/components/hero/HeroChapter';
import { CoverWall } from '@/components/covers/CoverWall';
import { DedicationStudio } from '@/components/personalisation/DedicationStudio';
import { StampStudio } from '@/components/stamps/StampStudio';
import { DoodleStudio } from '@/components/doodle/DoodleStudio';
import { Toaster } from '@/components/ui/Toast';

/**
 * The configurator island. The 3D diary sits on a sticky "desk" while the
 * chapters scroll beside it (desktop) or beneath it (mobile), so every change
 * is visible on the real object immediately.
 */
export default function Studio() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="relative mx-auto grid max-w-[1600px] lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
        <aside
          aria-label="Interactive 3D diary"
          className="sticky top-0 z-20 h-[46svh] border-b border-ink/15 bg-paper lg:h-[calc(100svh-3.5rem)] lg:border-b-0 lg:border-r"
        >
          <div aria-hidden="true" className="dot-grid absolute inset-0 opacity-60" />
          <DiaryStage />
        </aside>
        <div className="relative z-10 min-w-0 bg-paper">
          <HeroChapter />
          <CoverWall />
          <DedicationStudio />
          <StampStudio />
          <DoodleStudio />
        </div>
      </div>
      {/* one toast area for the whole page (other islands share the same toast store) */}
      <Toaster />
    </MotionConfig>
  );
}
