export interface Tank {
  id: string;
  label: string;
  sublabel?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  waterLevel: number; // 0 to 1
  color: string;
  waterColor: string;
  attachmentLine?: number; // 0 to 1, for XoL visualization
}

export interface Pipe {
  id: string;
  from: string;
  to: string;
  fromPort: 'right' | 'bottom' | 'left' | 'top';
  toPort: 'left' | 'top' | 'right' | 'bottom';
  fromOffset?: number; // vertical offset from port center (-1 to 1)
  toOffset?: number;
  flowRate: number; // 0 to 1
  color: string;
  label?: string;
  active: boolean;
  dashed?: boolean;
}

export interface SimulationState {
  policyholderCount: number;
  catastropheIntensity: number;
  quotaSharePct: number;
  xolAttachmentPoint: number;
  tanks: Tank[];
  pipes: Pipe[];
  time: number;
  claims: number[];
  expectedLoss: number;
  actualLoss: number;
}
