import React from 'react';

interface ControlsProps {
  policyholderCount: number;
  catastropheIntensity: number;
  quotaSharePct: number;
  xolAttachmentPoint: number;
  onPolicyholderChange: (v: number) => void;
  onCatastropheChange: (v: number) => void;
  onQuotaShareChange: (v: number) => void;
  onXolChange: (v: number) => void;
}

const Dial: React.FC<{
  label: string;
  description: string;
  value: number;
  min: number;
  max: number;
  step: number;
  displayValue: string;
  color: string;
  onChange: (v: number) => void;
}> = ({ label, description, value, min, max, step, displayValue, color, onChange }) => (
  <div style={{
    background: '#1e293b',
    borderRadius: 12,
    padding: '12px 16px',
    flex: '1 1 0',
    minWidth: 160,
  }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
      <span style={{ fontWeight: 700, fontSize: 13, color }}>{label}</span>
      <span style={{
        fontWeight: 800,
        fontSize: 18,
        color,
        fontVariantNumeric: 'tabular-nums',
      }}>{displayValue}</span>
    </div>
    <div style={{ fontSize: 10, color: '#94a3b8', marginBottom: 8, lineHeight: 1.3 }}>{description}</div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      style={{
        width: '100%',
        accentColor: color,
        height: 6,
        cursor: 'pointer',
      }}
    />
  </div>
);

const Controls: React.FC<ControlsProps> = ({
  policyholderCount, catastropheIntensity, quotaSharePct, xolAttachmentPoint,
  onPolicyholderChange, onCatastropheChange, onQuotaShareChange, onXolChange,
}) => {
  return (
    <div style={{
      display: 'flex',
      gap: 12,
      flexWrap: 'wrap',
      padding: '16px 24px',
    }}>
      <Dial
        label="Policyholders"
        description="More policyholders → smoother, more predictable claims (Law of Large Numbers)"
        value={policyholderCount}
        min={10}
        max={10000}
        step={10}
        displayValue={policyholderCount.toLocaleString()}
        color="#3b82f6"
        onChange={onPolicyholderChange}
      />
      <Dial
        label="Catastrophe Intensity"
        description="Simulate catastrophic events — watch losses cascade through the chain"
        value={catastropheIntensity}
        min={0}
        max={1}
        step={0.01}
        displayValue={`${Math.round(catastropheIntensity * 100)}%`}
        color="#ef4444"
        onChange={onCatastropheChange}
      />
      <Dial
        label="Quota Share"
        description="Percentage of premiums ceded to the reinsurer"
        value={quotaSharePct}
        min={0}
        max={0.75}
        step={0.01}
        displayValue={`${Math.round(quotaSharePct * 100)}%`}
        color="#f59e0b"
        onChange={onQuotaShareChange}
      />
      <Dial
        label="XoL Attachment"
        description="Excess of Loss threshold — reinsurance activates above this line"
        value={xolAttachmentPoint}
        min={0.3}
        max={0.95}
        step={0.01}
        displayValue={`${Math.round(xolAttachmentPoint * 100)}%`}
        color="#f97316"
        onChange={onXolChange}
      />
    </div>
  );
};

export default Controls;
