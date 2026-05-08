import { SimulationState } from './types';

const TANK_DEFAULTS = {
  policyholders: { id: 'policyholders', label: 'Policyholders', x: 60, y: 120, width: 140, height: 180, color: '#3b82f6', waterColor: '#60a5fa' },
  insurer: { id: 'insurer', label: 'Primary Insurer', x: 330, y: 80, width: 160, height: 240, color: '#10b981', waterColor: '#34d399' },
  reinsurer: { id: 'reinsurer', label: 'Reinsurer', x: 600, y: 120, width: 140, height: 180, color: '#f59e0b', waterColor: '#fbbf24' },
  ils: { id: 'ils', label: 'ILS / Capital Markets', sublabel: 'Cat Bonds & Sidecars', x: 840, y: 140, width: 140, height: 160, color: '#8b5cf6', waterColor: '#a78bfa' },
  claims: { id: 'claims', label: 'Claims / Losses', x: 330, y: 420, width: 160, height: 120, color: '#ef4444', waterColor: '#f87171' },
};

export function createInitialState(): SimulationState {
  return {
    policyholderCount: 100,
    catastropheIntensity: 0.2,
    quotaSharePct: 0.25,
    xolAttachmentPoint: 0.7,
    tanks: [
      { ...TANK_DEFAULTS.policyholders, waterLevel: 0.8 },
      { ...TANK_DEFAULTS.insurer, waterLevel: 0.6, attachmentLine: 0.7 },
      { ...TANK_DEFAULTS.reinsurer, waterLevel: 0.4 },
      { ...TANK_DEFAULTS.ils, waterLevel: 0.3 },
      { ...TANK_DEFAULTS.claims, waterLevel: 0.2 },
    ],
    pipes: [
      { id: 'premium', from: 'policyholders', to: 'insurer', fromPort: 'right', toPort: 'left', flowRate: 0.6, color: '#3b82f6', label: 'Premiums', active: true },
      { id: 'quota-share', from: 'insurer', to: 'reinsurer', fromPort: 'right', toPort: 'left', fromOffset: -0.35, toOffset: -0.35, flowRate: 0.3, color: '#f59e0b', label: 'Quota Share', active: true },
      { id: 'xol', from: 'insurer', to: 'reinsurer', fromPort: 'right', toPort: 'left', fromOffset: 0.35, toOffset: 0.35, flowRate: 0, color: '#f97316', label: 'Excess of Loss', active: false, dashed: true },
      { id: 'retro', from: 'reinsurer', to: 'ils', fromPort: 'right', toPort: 'left', flowRate: 0.15, color: '#8b5cf6', label: 'Retrocession', active: true },
      { id: 'claims-out', from: 'insurer', to: 'claims', fromPort: 'bottom', toPort: 'top', flowRate: 0.3, color: '#ef4444', label: 'Claims Paid', active: true },
      { id: 'recovery', from: 'reinsurer', to: 'insurer', fromPort: 'left', toPort: 'right', fromOffset: 0.4, toOffset: 0.4, flowRate: 0, color: '#10b981', label: 'Recoveries', active: false, dashed: true },
    ],
    time: 0,
    claims: [],
    expectedLoss: 0.3,
    actualLoss: 0.3,
  };
}

function generateClaims(policyholderCount: number, catastropheIntensity: number): number {
  let totalClaims = 0;
  const claimProb = 0.05 + catastropheIntensity * 0.15;
  for (let i = 0; i < policyholderCount; i++) {
    if (Math.random() < claimProb) {
      totalClaims += 0.5 + Math.random() * (1 + catastropheIntensity * 3);
    }
  }
  return totalClaims / policyholderCount;
}

export function stepSimulation(state: SimulationState): SimulationState {
  const { policyholderCount, catastropheIntensity, quotaSharePct, xolAttachmentPoint } = state;

  const claimRate = generateClaims(policyholderCount, catastropheIntensity);
  const smoothedClaim = state.actualLoss * 0.85 + claimRate * 0.15;
  const expectedLoss = 0.05 + catastropheIntensity * 0.15;

  const premiumInflow = 0.015;
  const claimsOutflow = smoothedClaim * 0.025;
  const quotaShareFlow = premiumInflow * quotaSharePct;
  const insurerLevel = state.tanks[1].waterLevel;
  const xolActive = insurerLevel < (1 - xolAttachmentPoint + 0.15) || claimsOutflow > premiumInflow * 0.8;
  const xolFlow = xolActive ? claimsOutflow * 0.5 : 0;
  const retroFlow = (quotaShareFlow + xolFlow * 0.2) * 0.3;
  const recoveryFlow = xolActive ? xolFlow * 0.4 : 0;

  const newTanks = state.tanks.map(tank => {
    let newLevel = tank.waterLevel;
    switch (tank.id) {
      case 'policyholders':
        newLevel = 0.6 + (policyholderCount / 10000) * 0.35;
        break;
      case 'insurer':
        newLevel += premiumInflow - claimsOutflow - quotaShareFlow - (xolActive ? 0 : 0) + recoveryFlow;
        newLevel = Math.max(0.05, Math.min(0.95, newLevel));
        return { ...tank, waterLevel: newLevel, attachmentLine: xolAttachmentPoint };
      case 'reinsurer':
        newLevel += quotaShareFlow + xolFlow - retroFlow - recoveryFlow;
        newLevel = Math.max(0.05, Math.min(0.95, newLevel));
        break;
      case 'ils':
        newLevel += retroFlow;
        newLevel = Math.max(0.05, Math.min(0.95, newLevel * 0.998));
        break;
      case 'claims':
        newLevel = 0.1 + smoothedClaim * 0.6;
        newLevel = Math.min(0.95, newLevel);
        break;
    }
    return { ...tank, waterLevel: newLevel };
  });

  const newPipes = state.pipes.map(pipe => {
    switch (pipe.id) {
      case 'premium':
        return { ...pipe, flowRate: premiumInflow * 10, active: true };
      case 'quota-share':
        return { ...pipe, flowRate: quotaShareFlow * 15, active: quotaSharePct > 0 };
      case 'xol':
        return { ...pipe, flowRate: xolFlow * 10, active: xolActive, dashed: !xolActive };
      case 'retro':
        return { ...pipe, flowRate: retroFlow * 20, active: retroFlow > 0.001 };
      case 'claims-out':
        return { ...pipe, flowRate: claimsOutflow * 10, active: true };
      case 'recovery':
        return { ...pipe, flowRate: recoveryFlow * 15, active: xolActive, dashed: !xolActive };
    }
    return pipe;
  });

  const newClaims = [...state.claims, smoothedClaim].slice(-100);

  return {
    ...state,
    tanks: newTanks,
    pipes: newPipes,
    claims: newClaims,
    time: state.time + 1,
    expectedLoss: expectedLoss,
    actualLoss: smoothedClaim,
  };
}
