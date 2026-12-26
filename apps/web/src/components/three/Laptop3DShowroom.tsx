import type { ReactNode } from 'react';
import { LaptopDiagnosticScene, type LaptopPartId } from './LaptopDiagnosticScene.js';
import { SceneContainer } from './SceneContainer.js';

export interface Laptop3DShowroomProps {
  modelVariant: 'gaming' | 'pro';
  selectedPart: LaptopPartId | null;
  onSelectPart: (part: LaptopPartId) => void;
  fallback: ReactNode;
}

export default function Laptop3DShowroom({
  modelVariant,
  selectedPart,
  onSelectPart,
  fallback,
}: Laptop3DShowroomProps) {
  return (
    <SceneContainer
      transparent
      fov={36}
      className="h-[380px] w-full sm:h-[460px]"
      cameraPosition={[3.2, 2.0, 4.1]}
      ariaLabel="Interactive 3D Laptop Diagnostic Showroom"
      fallback={fallback}
    >
      <LaptopDiagnosticScene
        modelVariant={modelVariant}
        selectedPart={selectedPart}
        onSelectPart={onSelectPart}
      />
    </SceneContainer>
  );
}
