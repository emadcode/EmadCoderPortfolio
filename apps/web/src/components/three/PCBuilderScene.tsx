import { HardwareShowroomScene } from './HardwareShowroomScene.js';

interface PCBuilderSceneProps {
  compatible: boolean;
  isCompactCase?: boolean;
  isAioCooler?: boolean;
  gpuBrandColor?: string;
}

/**
 * Delegates directly to the real CC-BY-4.0 HardwareShowroomScene
 * (zero primitive box placeholders remain).
 */
export function PCBuilderScene({
  compatible,
  isAioCooler = true,
  gpuBrandColor = '#377DFF',
}: PCBuilderSceneProps) {
  return (
    <HardwareShowroomScene
      exploded={false}
      glassRemoved={false}
      showHotspots={false}
      compactMode
      selectedPart={null}
      coolerVariant={isAioCooler ? 'aio' : 'air'}
      gpuVariant={isAioCooler ? 'trio' : 'fe'}
      rgbColor={compatible ? gpuBrandColor : '#EF4444'}
      rgbMode={compatible ? 'static' : 'breathing'}
      rgbBrightness={0.75}
    />
  );
}
