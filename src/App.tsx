import React, { useState, useEffect, useCallback } from 'react';
import InsuranceViz from './components/InsuranceViz';
import ClaimsChart from './components/ClaimsChart';

interface SimState {
  policyholderCount: number;
  catastropheIntensity: number;
  quotaSharePct: number;
  surplusSharePct: number;
  xolAttachmentPoint: number;
  xolLimit: number;
  insurerLevel: number;
  reinsurerLevel: number;
  ilsLevel: number;
  claimsLevel: number;
  actualLoss: number;
  expectedLoss: number;
  claims: number[];
  xolActive: boolean;
}

type SimNumericKey = {
  [K in keyof SimState]: SimState[K] extends number ? K : never;
}[keyof SimState];

function generateClaims(count: number, catIntensity: number): number {
  let total = 0;
  const prob = 0.05 + catIntensity * 0.2;
  for (let i = 0; i < count; i++) {
    if (Math.random() < prob) {
      total += 0.3 + Math.random() * (1 + catIntensity * 4);
    }
  }
  return total / Math.max(count, 1);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function formatPct(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function App() {
  const [state, setState] = useState<SimState>({
    policyholderCount: 500,
    catastropheIntensity: 0.15,
    quotaSharePct: 0.20,
    surplusSharePct: 0.15,
    xolAttachmentPoint: 0.60,
    xolLimit: 0.85,
    insurerLevel: 0.50,
    reinsurerLevel: 0.30,
    ilsLevel: 0.20,
    claimsLevel: 0.12,
    actualLoss: 0.12,
    expectedLoss: 0.12,
    claims: [],
    xolActive: false,
  });

  useEffect(() => {
    const interval = setInterval(() => {
      setState(prev => {
        const claimRate = generateClaims(prev.policyholderCount, prev.catastropheIntensity);
        const smoothed = prev.actualLoss * 0.88 + claimRate * 0.12;
        const expected = 0.05 + prev.catastropheIntensity * 0.2;

        const premiumIn = 0.012;
        const claimsOut = smoothed * 0.018;
        const quotaOut = premiumIn * prev.quotaSharePct;
        const surplusOut = premiumIn * prev.surplusSharePct * 0.6;
        const lossPressure = clamp(smoothed * 1.25, 0, 0.98);
        const xolActive = lossPressure > prev.xolAttachmentPoint;
        const xolOverflow = xolActive
          ? Math.max(0, Math.min(lossPressure, prev.xolLimit) - prev.xolAttachmentPoint)
          : 0;
        const xolOut = xolOverflow * 0.07;
        const recoveryIn = xolActive ? xolOut * 0.25 : 0;
        const retroOut = (quotaOut + surplusOut + xolOut * 0.12) * 0.22;

        let insurerLevel = prev.insurerLevel + premiumIn - claimsOut - quotaOut - surplusOut - xolOut + recoveryIn;
        let reinsurerLevel = prev.reinsurerLevel + quotaOut + surplusOut + xolOut - retroOut - recoveryIn;
        let ilsLevel = prev.ilsLevel + retroOut;
        let claimsLevel = 0.06 + smoothed * 0.65;

        insurerLevel = clamp(insurerLevel, 0.04, 0.96);
        reinsurerLevel = clamp(reinsurerLevel, 0.04, 0.96);
        ilsLevel = clamp(ilsLevel * 0.997, 0.04, 0.96);
        claimsLevel = clamp(claimsLevel, 0.04, 0.96);

        return {
          ...prev,
          insurerLevel,
          reinsurerLevel,
          ilsLevel,
          claimsLevel,
          actualLoss: smoothed,
          expectedLoss: expected,
          claims: [...prev.claims, smoothed].slice(-120),
          xolActive,
        };
      });
    }, 50);
    return () => clearInterval(interval);
  }, []);

  const setVal = useCallback((key: SimNumericKey, value: number) => {
    setState(prev => {
      if (key === 'xolAttachmentPoint') {
        const xolAttachmentPoint = clamp(value, 0.25, 0.85);
        const xolLimit = Math.max(prev.xolLimit, xolAttachmentPoint + 0.05);
        return {
          ...prev,
          xolAttachmentPoint,
          xolLimit: clamp(xolLimit, xolAttachmentPoint + 0.05, 0.95),
        };
      }

      if (key === 'xolLimit') {
        const minLimit = prev.xolAttachmentPoint + 0.05;
        return {
          ...prev,
          xolLimit: clamp(value, minLimit, 0.95),
        };
      }

      return { ...prev, [key]: value };
    });
  }, []);

  const cededShare = clamp(state.quotaSharePct + state.surplusSharePct, 0, 1);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark" aria-hidden="true">IV</div>
          <div>
            <p className="eyebrow">Live risk transfer model</p>
            <h1>Insurance Value Chain</h1>
          </div>
        </div>
        <div className="topbar-status" aria-label="Simulation status">
          <span className="status-chip live"><span className="status-dot" />Live model</span>
          <span className={`status-chip ${state.xolActive ? 'warn' : 'calm'}`}>
            XoL {state.xolActive ? 'active' : 'standing by'}
          </span>
        </div>
      </header>

      <main className="dashboard-layout">
        <aside className="control-rail" aria-label="Simulation controls">
          <div className="rail-heading">
            <p className="eyebrow">Scenario controls</p>
            <h2>Risk and treaty structure</h2>
          </div>

          <ControlSection title="Portfolio risk" accent="#5eead4">
            <RangeControl
              label="Policyholders"
              value={state.policyholderCount}
              min={10}
              max={10000}
              step={10}
              display={state.policyholderCount.toLocaleString()}
              color="#60a5fa"
              desc="Larger pools smooth claim volatility."
              onChange={v => setVal('policyholderCount', v)}
            />
            <RangeControl
              label="Catastrophe"
              value={state.catastropheIntensity}
              min={0}
              max={1}
              step={0.01}
              display={formatPct(state.catastropheIntensity)}
              color="#fb7185"
              desc="Higher severity pushes loss pressure up the tower."
              onChange={v => setVal('catastropheIntensity', v)}
            />
          </ControlSection>

          <ControlSection title="Proportional treaty" accent="#facc15">
            <RangeControl
              label="Quota share"
              value={state.quotaSharePct}
              min={0}
              max={0.60}
              step={0.01}
              display={formatPct(state.quotaSharePct)}
              color="#fbbf24"
              desc="Fixed share of premiums ceded."
              onChange={v => setVal('quotaSharePct', v)}
            />
            <RangeControl
              label="Surplus share"
              value={state.surplusSharePct}
              min={0}
              max={0.50}
              step={0.01}
              display={formatPct(state.surplusSharePct)}
              color="#a3e635"
              desc="Additional capacity above retention."
              onChange={v => setVal('surplusSharePct', v)}
            />
          </ControlSection>

          <ControlSection title="Non-proportional treaty" accent="#fb923c">
            <RangeControl
              label="XoL attach"
              value={state.xolAttachmentPoint}
              min={0.25}
              max={0.85}
              step={0.01}
              display={formatPct(state.xolAttachmentPoint)}
              color="#fb923c"
              desc="Loss pressure threshold for the layer."
              onChange={v => setVal('xolAttachmentPoint', v)}
            />
            <RangeControl
              label="XoL limit"
              value={state.xolLimit}
              min={state.xolAttachmentPoint + 0.05}
              max={0.95}
              step={0.01}
              display={formatPct(state.xolLimit)}
              color="#f97316"
              desc="Maximum covered layer height."
              onChange={v => setVal('xolLimit', v)}
            />
          </ControlSection>
        </aside>

        <section className="workspace" aria-label="Insurance value chain visualization">
          <div className="metrics-strip" aria-label="Live metrics">
            <MetricTile label="Insurer capital" value={formatPct(state.insurerLevel)} tone="green" />
            <MetricTile label="Reinsurer capital" value={formatPct(state.reinsurerLevel)} tone="gold" />
            <MetricTile label="Actual loss" value={formatPct(state.actualLoss)} tone="red" />
            <MetricTile label="Ceded share" value={formatPct(cededShare)} tone="violet" />
          </div>

          <section className="network-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Transfer map</p>
                <h2>Premiums, claims, reinsurance, and capital markets</h2>
              </div>
              <div className="legend-row" aria-label="Flow legend">
                <LegendItem color="#60a5fa" label="Premiums" />
                <LegendItem color="#fbbf24" label="Treaty" />
                <LegendItem color="#f87171" label="Claims" />
                <LegendItem color="#a78bfa" label="Retro" />
              </div>
            </div>

            <InsuranceViz
              insurerLevel={state.insurerLevel}
              reinsurerLevel={state.reinsurerLevel}
              ilsLevel={state.ilsLevel}
              claimsLevel={state.claimsLevel}
              policyholderCount={state.policyholderCount}
              quotaSharePct={state.quotaSharePct}
              surplusSharePct={state.surplusSharePct}
              xolAttachmentPoint={state.xolAttachmentPoint}
              xolLimit={state.xolLimit}
              xolActive={state.xolActive}
            />
          </section>

          <ClaimsChart
            claims={state.claims}
            expectedLoss={state.expectedLoss}
            policyholderCount={state.policyholderCount}
          />
        </section>
      </main>
    </div>
  );
}

const ControlSection: React.FC<{
  title: string;
  accent: string;
  children: React.ReactNode;
}> = ({ title, accent, children }) => (
  <section className="control-section" style={{ '--section-accent': accent } as React.CSSProperties}>
    <h3>{title}</h3>
    <div className="range-stack">
      {children}
    </div>
  </section>
);

const RangeControl: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  color: string;
  desc: string;
  onChange: (v: number) => void;
}> = ({ label, value, min, max, step, display, color, desc, onChange }) => (
  <label className="range-control" style={{ '--control-color': color } as React.CSSProperties}>
    <span className="range-topline">
      <span>{label}</span>
      <output>{display}</output>
    </span>
    <span className="range-description">{desc}</span>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={e => onChange(Number(e.target.value))}
    />
  </label>
);

const MetricTile: React.FC<{
  label: string;
  value: string;
  tone: 'green' | 'gold' | 'red' | 'violet';
}> = ({ label, value, tone }) => (
  <div className={`metric-tile ${tone}`}>
    <span>{label}</span>
    <strong>{value}</strong>
  </div>
);

const LegendItem: React.FC<{ color: string; label: string }> = ({ color, label }) => (
  <span className="legend-item">
    <span style={{ background: color }} />
    {label}
  </span>
);

export default App;
