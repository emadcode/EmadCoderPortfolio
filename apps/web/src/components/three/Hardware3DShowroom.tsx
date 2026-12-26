import type { ReactNode } from 'react';
import {
  HardwareShowroomScene,
  type CameraPresetId,
  type RigComponentId,
} from './HardwareShowroomScene.js';
import { SceneContainer } from './SceneContainer.js';

export interface Hardware3DShowroomProps {
  exploded: boolean;
  glassRemoved: boolean;
  showHotspots: boolean;
  selectedPart: RigComponentId;
  onSelectPart: (part: RigComponentId) => void;
  cameraPreset: CameraPresetId;
  rgbColor: string;
  rgbMode: 'static' | 'breathing' | 'off';
  rgbBrightness: number;
  gpuVariant: 'fe' | 'trio';
  coolerVariant: 'air' | 'aio';
  chassisTone: 'dark' | 'white' | 'graphite';
  fallback: ReactNode;
}

export default function Hardware3DShowroom(props: Hardware3DShowroomProps) {
  return (
    <SceneContainer
      fov={35}
      cameraPosition={[2.55, 1.48, 3.05]}
      className="h-[360px] w-full sm:h-[440px] lg:h-[520px]"
      ariaLabel="Interactive 3D PC Hardware Showroom"
      fallback={props.fallback}
    >
      <HardwareShowroomScene
        exploded={props.exploded}
        glassRemoved={props.glassRemoved}
        showHotspots={props.showHotspots}
        selectedPart={props.selectedPart}
        onSelectPart={props.onSelectPart}
        cameraPreset={props.cameraPreset}
        rgbColor={props.rgbColor}
        rgbMode={props.rgbMode}
        rgbBrightness={props.rgbBrightness}
        gpuVariant={props.gpuVariant}
        coolerVariant={props.coolerVariant}
        chassisTone={props.chassisTone}
      />
    </SceneContainer>
  );
}
