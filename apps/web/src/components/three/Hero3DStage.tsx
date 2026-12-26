import type { ReactNode } from 'react';
import { HeroStageLoader } from '../HeroStageLoader.js';
import { ArachnidMaskScene } from './ArachnidMaskScene.js';
import { SceneContainer } from './SceneContainer.js';
import { SiliconCoreScene, type CoreStratumId } from './SiliconCoreScene.js';

export interface Hero3DStageProps {
  heroModel: 'mask' | 'core';
  scrollProgress: number;
  exploded: boolean;
  selectedStratum: CoreStratumId | null;
  onSelectStratum: (stratum: CoreStratumId | null) => void;
  onSpiderSense: () => void;
  fallback: ReactNode;
}

export default function Hero3DStage({
  heroModel,
  scrollProgress,
  exploded,
  selectedStratum,
  onSelectStratum,
  onSpiderSense,
  fallback,
}: Hero3DStageProps) {
  return (
    <div className="relative">
      <HeroStageLoader enabled={heroModel === 'mask'} />
      <SceneContainer
        transparent
        fov={heroModel === 'mask' ? 34 : 42}
        className={`relative z-10 h-[340px] w-full sm:h-[440px] md:h-[480px] lg:h-[560px] ${
          heroModel === 'mask' ? '[mask-image:linear-gradient(to_bottom,black_82%,transparent_100%)]' : ''
        }`}
        cameraPosition={heroModel === 'mask' ? [0, 0.08, 2.55] : [0, 2.8, 7.6]}
        ariaLabel={
          heroModel === 'mask'
            ? 'Interactive 3D Spider-Man Head and Shoulders Bust'
            : 'Interactive 3D Explodable Silicon Processor Core'
        }
        fallback={fallback}
      >
        {heroModel === 'mask' ? (
          <ArachnidMaskScene
            scrollProgress={scrollProgress}
            onPulse={(clicks) => {
              if (clicks >= 3) onSpiderSense();
            }}
          />
        ) : (
          <SiliconCoreScene
            scrollProgress={scrollProgress}
            exploded={exploded}
            selectedStratum={selectedStratum}
            onSelectStratum={onSelectStratum}
          />
        )}
      </SceneContainer>
    </div>
  );
}
