import React, { useEffect, useRef } from 'react';

interface Props {
  insurerLevel: number;
  reinsurerLevel: number;
  ilsLevel: number;
  claimsLevel: number;
  policyholderCount: number;
  quotaSharePct: number;
  surplusSharePct: number;
  xolAttachmentPoint: number;
  xolLimit: number;
  xolActive: boolean;
}

const W = 1100;
const H = 600;

const TANKS = {
  policyholders: { x: 40,  y: 130, w: 110, h: 170 },
  insurer:       { x: 270, y: 30,  w: 180, h: 370 },
  reinsurer:     { x: 700, y: 100, w: 135, h: 220 },
  ils:           { x: 940, y: 130, w: 105, h: 165 },
  claims:        { x: 310, y: 475, w: 115, h: 85 },
};

// ── Simple Glass Tank (non-tower) ──────────────────────

const GlassTank: React.FC<{
  x: number; y: number; w: number; h: number;
  level: number; label: string; color: string; waterColor: string;
}> = ({ x, y, w, h, level, label, color, waterColor }) => {
  const waterH = h * Math.max(0.02, level);
  const waterY = y + h - waterH;
  const uid = `${x}-${y}`;

  return (
    <g>
      <defs>
        <linearGradient id={`g-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={color} stopOpacity="0.14" />
          <stop offset="25%" stopColor={color} stopOpacity="0.03" />
          <stop offset="75%" stopColor={color} stopOpacity="0.03" />
          <stop offset="100%" stopColor={color} stopOpacity="0.14" />
        </linearGradient>
        <linearGradient id={`w-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={waterColor} stopOpacity="0.6" />
          <stop offset="100%" stopColor={waterColor} stopOpacity="0.92" />
        </linearGradient>
        <clipPath id={`c-${uid}`}>
          <rect x={x + 2} y={y + 2} width={w - 4} height={h - 4} rx={4} />
        </clipPath>
      </defs>
      <rect x={x} y={y} width={w} height={h} rx={6}
        fill={`url(#g-${uid})`} stroke={color} strokeWidth={2} strokeOpacity={0.45} />
      <g clipPath={`url(#c-${uid})`}>
        <rect x={x + 2} y={waterY} width={w - 4} height={waterH} fill={`url(#w-${uid})`} />
        <rect x={x + 2} y={waterY} width={w - 4} height={2.5} fill="white" opacity={0.15} />
        <WaterWave x={x + 2} y={waterY} w={w - 4} color={waterColor} />
      </g>
      <rect x={x + 5} y={y + 5} width={6} height={h - 10} rx={3} fill="white" opacity={0.05} />
      {level > 0.1 && (
        <text x={x + w / 2} y={waterY + waterH / 2 + 5}
          textAnchor="middle" fill="white" fontSize={12} fontWeight={800} opacity={0.85}>
          {Math.round(level * 100)}%
        </text>
      )}
      {label.includes('\n') ? label.split('\n').map((line, i) => (
        <text key={i} x={x + w / 2} y={y - 18 + i * 13}
          textAnchor="middle" fill={color} fontSize={10} fontWeight={700}>{line}</text>
      )) : (
        <text x={x + w / 2} y={y - 8}
          textAnchor="middle" fill={color} fontSize={10} fontWeight={700}>{label}</text>
      )}
    </g>
  );
};

// ── Tower Tank (Insurer) ───────────────────────────────

interface TowerZone {
  id: string;
  from: number; // 0-1, bottom of zone
  to: number;   // 0-1, top of zone
  color: string;
  label: string;
  labelColor: string;
}

const TowerTank: React.FC<{
  x: number; y: number; w: number; h: number;
  level: number; zones: TowerZone[];
  color: string; waterColor: string;
}> = ({ x, y, w, h, level, zones, color, waterColor }) => {
  const waterH = h * Math.max(0.02, level);
  const waterY = y + h - waterH;

  return (
    <g>
      <defs>
        <linearGradient id="tower-glass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={color} stopOpacity="0.12" />
          <stop offset="25%" stopColor={color} stopOpacity="0.02" />
          <stop offset="75%" stopColor={color} stopOpacity="0.02" />
          <stop offset="100%" stopColor={color} stopOpacity="0.12" />
        </linearGradient>
        <clipPath id="tower-clip">
          <rect x={x + 2} y={y + 2} width={w - 4} height={h - 4} rx={4} />
        </clipPath>
      </defs>

      {/* Tank body */}
      <rect x={x} y={y} width={w} height={h} rx={6}
        fill="url(#tower-glass)" stroke={color} strokeWidth={2} strokeOpacity={0.4} />

      <g clipPath="url(#tower-clip)">
        {/* Zone backgrounds (very subtle, always visible) */}
        {zones.map((zone, i) => {
          const zy1 = y + h - h * zone.to;
          const zy2 = y + h - h * zone.from;
          const zh = zy2 - zy1;
          return (
            <rect key={i} x={x + 2} y={zy1} width={w - 4} height={zh}
              fill={zone.color} opacity={0.06} />
          );
        })}

        {/* Water fill */}
        <rect x={x + 2} y={waterY} width={w - 4} height={waterH}
          fill={waterColor} opacity={0.75} />

        {/* Water-in-zone coloring: where water overlaps a zone, tint it */}
        {zones.map((zone, i) => {
          const zy1 = y + h - h * zone.to;
          const zy2 = y + h - h * zone.from;
          const overlapTop = Math.max(zy1, waterY);
          const overlapBot = Math.min(zy2, y + h);
          if (overlapBot <= overlapTop) return null;
          return (
            <rect key={`wz-${i}`} x={x + 2} y={overlapTop} width={w - 4}
              height={overlapBot - overlapTop}
              fill={zone.color} opacity={0.2} />
          );
        })}

        {/* Surface */}
        <rect x={x + 2} y={waterY} width={w - 4} height={2.5} fill="white" opacity={0.15} />
        <WaterWave x={x + 2} y={waterY} w={w - 4} color={waterColor} />
      </g>

      {/* Glass highlight */}
      <rect x={x + 5} y={y + 5} width={6} height={h - 10} rx={3} fill="white" opacity={0.04} />

      {/* Zone divider lines and labels */}
      {zones.map((zone, i) => {
        if (i === 0) return null; // no line at bottom
        const ly = y + h - h * zone.from;
        return (
          <g key={`line-${i}`}>
            <line x1={x + 4} y1={ly} x2={x + w - 4} y2={ly}
              stroke={zone.color} strokeWidth={1.2}
              strokeDasharray="5 3" opacity={0.6} />
          </g>
        );
      })}

      {/* Zone labels inside tank (left-aligned, in zone center) */}
      {zones.map((zone, i) => {
        const zy1 = y + h - h * zone.to;
        const zy2 = y + h - h * zone.from;
        const zMid = (zy1 + zy2) / 2;
        const zoneH = zy2 - zy1;
        if (zoneH < 20) return null;
        return (
          <text key={`zt-${i}`} x={x + 10} y={zMid + 3}
            fill={zone.labelColor} fontSize={zoneH > 40 ? 8 : 6.5}
            fontWeight={600} opacity={0.55}>
            {zone.label}
          </text>
        );
      })}

      {/* Right-side attachment point labels */}
      {zones.slice(1).map((zone, i) => {
        const ly = y + h - h * zone.from;
        return (
          <text key={`al-${i}`} x={x + w + 8} y={ly + 3}
            fill={zone.color} fontSize={7} fontWeight={600} opacity={0.7}>
            {Math.round(zone.from * 100)}%
          </text>
        );
      })}

      {/* Level text */}
      {level > 0.1 && (
        <text x={x + w / 2} y={waterY + waterH / 2 + 5}
          textAnchor="middle" fill="white" fontSize={14} fontWeight={800} opacity={0.85}>
          {Math.round(level * 100)}%
        </text>
      )}

      {/* Tower label */}
      <text x={x + w / 2} y={y - 10}
        textAnchor="middle" fill={color} fontSize={11} fontWeight={700}>
        Primary Insurer
      </text>
      <text x={x + w / 2} y={y - 24}
        textAnchor="middle" fill="#64748b" fontSize={7.5} fontWeight={600} letterSpacing="0.06em">
        REINSURANCE TOWER
      </text>
    </g>
  );
};

// ── Animated Wave ───────────────────────────────────────

const WaterWave: React.FC<{ x: number; y: number; w: number; color: string }> = ({ x, y, w, color }) => {
  const ref = useRef<SVGPathElement>(null);
  const phase = useRef(0);

  useEffect(() => {
    let raf: number;
    const animate = () => {
      phase.current += 0.05;
      if (ref.current) {
        let d = `M${x},${y + 4}`;
        for (let i = 0; i <= w; i += 2) {
          const wave = Math.sin((i / 14) + phase.current) * 2 +
                       Math.sin((i / 7) + phase.current * 1.4) * 0.7;
          d += ` L${x + i},${y + wave}`;
        }
        d += ` L${x + w},${y + 8} L${x},${y + 8} Z`;
        ref.current.setAttribute('d', d);
      }
      raf = requestAnimationFrame(animate);
    };
    animate();
    return () => cancelAnimationFrame(raf);
  }, [x, y, w]);

  return <path ref={ref} fill={color} opacity={0.3} />;
};

// ── Pipe ────────────────────────────────────────────────

const WaterPipe: React.FC<{
  path: string; flowRate: number; color: string; active: boolean;
  label?: string; labelPos?: { x: number; y: number }; labelWidth?: number;
  dashed?: boolean; subtle?: boolean;
}> = ({ path, flowRate, color, active, label, labelPos, labelWidth, dashed, subtle }) => {
  const gRef = useRef<SVGGElement>(null);
  const particles = useRef<number[]>([]);
  const pathRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    if (!active || flowRate < 0.001) {
      particles.current = [];
      if (gRef.current) gRef.current.innerHTML = '';
      return;
    }
    let raf: number;
    const animate = () => {
      if (!pathRef.current || !gRef.current) { raf = requestAnimationFrame(animate); return; }
      const len = pathRef.current.getTotalLength();
      if (Math.random() < 0.025 + flowRate * 0.06) particles.current.push(0);
      const spd = (0.8 + flowRate * 2) * 0.9;
      const out: string[] = [];
      for (let i = particles.current.length - 1; i >= 0; i--) {
        particles.current[i] += spd;
        if (particles.current[i] >= len) { particles.current.splice(i, 1); continue; }
        const pt = pathRef.current.getPointAtLength(particles.current[i]);
        const r = 2 + flowRate * 1.2;
        out.push(`<circle cx="${pt.x}" cy="${pt.y}" r="${r}" fill="${color}" opacity="0.75"/>`);
      }
      gRef.current.innerHTML = out.join('');
      raf = requestAnimationFrame(animate);
    };
    animate();
    return () => cancelAnimationFrame(raf);
  }, [active, flowRate, color]);

  const baseOpacity = subtle ? 0.1 : 0.18;
  const lw = labelWidth || 68;

  return (
    <g>
      {active && flowRate > 0.05 && !subtle && (
        <path d={path} fill="none" stroke={color}
          strokeWidth={12 + flowRate * 5} strokeOpacity={0.035} strokeLinecap="round" />
      )}
      <path ref={pathRef} d={path} fill="none"
        stroke={active ? color : '#cbd5e1'} strokeLinecap="round"
        strokeWidth={active ? 6 + flowRate * 3 : 4}
        strokeOpacity={active ? baseOpacity : 0.06}
        strokeDasharray={dashed ? '7 5' : undefined} />
      <path d={path} fill="none"
        stroke={active ? color : '#cbd5e1'} strokeLinecap="round"
        strokeWidth={active ? 2 + flowRate * 1.2 : 1.2}
        strokeOpacity={active ? 0.45 : 0.04}
        strokeDasharray={dashed ? '7 5' : undefined} />
      <g ref={gRef} />
      {label && labelPos && (
        <g>
          <rect x={labelPos.x - lw / 2} y={labelPos.y - 7} width={lw} height={14} rx={3}
            fill="#ffffff" fillOpacity={0.95}
            stroke={active ? color : '#cbd5e1'} strokeWidth={0.5} strokeOpacity={0.55} />
          <text x={labelPos.x} y={labelPos.y + 3} textAnchor="middle"
            fill={active ? color : '#64748b'} fontSize={7} fontWeight={600}>
            {label}
          </text>
        </g>
      )}
    </g>
  );
};

// ── Main Visualization ──────────────────────────────────

const InsuranceViz: React.FC<Props> = ({
  insurerLevel, reinsurerLevel, ilsLevel, claimsLevel,
  policyholderCount, quotaSharePct, surplusSharePct,
  xolAttachmentPoint, xolLimit, xolActive,
}) => {
  const t = TANKS;
  const phLevel = Math.min(0.95, 0.5 + (policyholderCount / 10000) * 0.45);
  const xolLimitLine = Math.min(xolLimit, 0.95);

  // Tower zones
  const retentionTop = 0.25;
  const proportionalTop = xolAttachmentPoint;
  const xolTop = xolLimitLine;

  const zones: TowerZone[] = [
    { id: 'retention', from: 0, to: retentionTop,
      color: '#64748b', label: 'NET RETENTION', labelColor: '#94a3b8' },
    { id: 'proportional', from: retentionTop, to: proportionalTop,
      color: '#fbbf24', label: 'PROPORTIONAL', labelColor: '#fbbf24' },
    { id: 'xol-layer', from: proportionalTop, to: xolTop,
      color: '#fb923c', label: 'XoL LAYER', labelColor: '#fb923c' },
    { id: 'cat-excess', from: xolTop, to: 1,
      color: '#ef4444', label: 'UNINSURED', labelColor: '#ef4444' },
  ];

  // ─ Pipe exit points: each exits from its zone on the tower ─
  const ins = t.insurer;

  // Premium enters left, mid-tower
  const phR  = { x: t.policyholders.x + t.policyholders.w, y: t.policyholders.y + t.policyholders.h * 0.4 };
  const insL = { x: ins.x, y: ins.y + ins.h * 0.35 };

  // Quota Share exits from proportional zone (upper part)
  const qsZoneMid = ins.y + ins.h - ins.h * ((retentionTop + proportionalTop) / 2) - ins.h * 0.08;
  const insQS = { x: ins.x + ins.w, y: qsZoneMid };
  const reQS  = { x: t.reinsurer.x, y: t.reinsurer.y + t.reinsurer.h * 0.18 };

  // Surplus Share exits from proportional zone (lower part)
  const ssZoneMid = ins.y + ins.h - ins.h * ((retentionTop + proportionalTop) / 2) + ins.h * 0.08;
  const insSS = { x: ins.x + ins.w, y: ssZoneMid };
  const reSS  = { x: t.reinsurer.x, y: t.reinsurer.y + t.reinsurer.h * 0.42 };

  // XoL exits from XoL layer zone
  const xolZoneMid = ins.y + ins.h - ins.h * ((proportionalTop + xolTop) / 2);
  const insXoL = { x: ins.x + ins.w, y: xolZoneMid };
  const reXoL  = { x: t.reinsurer.x, y: t.reinsurer.y + t.reinsurer.h * 0.72 };

  // Retrocession
  const reR  = { x: t.reinsurer.x + t.reinsurer.w, y: t.reinsurer.y + t.reinsurer.h * 0.3 };
  const ilsL = { x: t.ils.x, y: t.ils.y + t.ils.h * 0.35 };

  // Claims drain from retention zone (bottom)
  const insBot = { x: ins.x + ins.w * 0.5, y: ins.y + ins.h };
  const clTop  = { x: t.claims.x + t.claims.w * 0.5, y: t.claims.y };

  // Recovery
  const reBot  = { x: t.reinsurer.x + t.reinsurer.w * 0.5, y: t.reinsurer.y + t.reinsurer.h };
  const insRec = { x: ins.x + ins.w, y: ins.y + ins.h * 0.88 };

  // ─ Paths ─
  const mx = (a: {x:number}, b: {x:number}) => (a.x + b.x) / 2;

  const premPath = `M${phR.x},${phR.y} C${phR.x + 55},${phR.y} ${insL.x - 55},${insL.y} ${insL.x},${insL.y}`;

  const qsPath = `M${insQS.x},${insQS.y} C${insQS.x + 90},${insQS.y - 35} ${reQS.x - 90},${reQS.y - 35} ${reQS.x},${reQS.y}`;
  const ssPath = `M${insSS.x},${insSS.y} C${mx(insSS,reSS)},${insSS.y} ${mx(insSS,reSS)},${reSS.y} ${reSS.x},${reSS.y}`;

  const xolPath = `M${insXoL.x},${insXoL.y} C${insXoL.x + 85},${insXoL.y + 20} ${reXoL.x - 85},${reXoL.y + 20} ${reXoL.x},${reXoL.y}`;

  const retroPath = `M${reR.x},${reR.y} C${mx(reR,ilsL)},${reR.y} ${mx(reR,ilsL)},${ilsL.y} ${ilsL.x},${ilsL.y}`;
  const claimsPath = `M${insBot.x},${insBot.y} C${insBot.x},${insBot.y + 30} ${clTop.x},${clTop.y - 25} ${clTop.x},${clTop.y}`;

  const recMidY = Math.max(reBot.y, insRec.y) + 40;
  const recoveryPath = `M${reBot.x},${reBot.y} C${reBot.x},${recMidY} ${insRec.x + 35},${recMidY} ${insRec.x + 35},${insRec.y} L${insRec.x},${insRec.y}`;

  // ─ Flow ─
  const qsFlow    = quotaSharePct * 0.7;
  const ssFlow    = surplusSharePct * 0.55;
  const xolFlow   = xolActive ? 0.55 : 0;
  const clFlow    = claimsLevel * 0.6;
  const retroFlow = (qsFlow + ssFlow + xolFlow * 0.1) * 0.25;
  const recFlow   = xolActive ? 0.3 : 0;

  const waterInCatExcess = insurerLevel > xolTop;

  return (
    <div className="network-viz">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Insurance transfer flow map">
        <title>Insurance transfer flow map</title>
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#dbe6df" strokeWidth="0.45" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill="url(#grid)" opacity={0.5} />

        {/* ── Pipes ── */}

        <WaterPipe path={premPath} flowRate={0.4} color="#60a5fa" active
          label="Premiums" labelPos={{ x: mx(phR, insL), y: Math.min(phR.y, insL.y) - 14 }} />

        <WaterPipe path={qsPath} flowRate={qsFlow} color="#fbbf24"
          active={quotaSharePct > 0.01}
          label="Quota Share" labelWidth={62}
          labelPos={{ x: mx(insQS, reQS), y: Math.min(insQS.y, reQS.y) - 40 }} />

        <WaterPipe path={ssPath} flowRate={ssFlow} color="#eab308"
          active={surplusSharePct > 0.01}
          label="Surplus Share" labelWidth={68}
          labelPos={{ x: mx(insSS, reSS), y: (insSS.y + reSS.y) / 2 - 14 }} />

        <WaterPipe path={xolPath} flowRate={xolFlow} color="#fb923c"
          active={xolActive} dashed={!xolActive}
          label="Excess of Loss" labelWidth={76}
          labelPos={{ x: mx(insXoL, reXoL), y: Math.max(insXoL.y, reXoL.y) + 28 }} />

        <WaterPipe path={retroPath} flowRate={retroFlow} color="#a78bfa"
          active={retroFlow > 0.005}
          label="Retrocession" labelWidth={68}
          labelPos={{ x: mx(reR, ilsL), y: Math.min(reR.y, ilsL.y) - 14 }} />

        <WaterPipe path={claimsPath} flowRate={clFlow} color="#f87171" active
          label="Claims" labelWidth={40}
          labelPos={{ x: insBot.x - 46, y: (insBot.y + clTop.y) / 2 + 4 }} />

        <WaterPipe path={recoveryPath} flowRate={recFlow} color="#34d399"
          active={xolActive} dashed={!xolActive} subtle
          label="Recoveries" labelWidth={56}
          labelPos={{ x: (reBot.x + insRec.x) / 2 + 18, y: recMidY + 4 }} />

        {/* ── Tanks ── */}

        <GlassTank {...t.policyholders} level={phLevel}
          label="Policyholders" color="#60a5fa" waterColor="#3b82f6" />

        <TowerTank {...t.insurer} level={insurerLevel}
          zones={zones} color="#34d399" waterColor="#10b981" />

        <GlassTank {...t.reinsurer} level={reinsurerLevel}
          label="Reinsurer" color="#fbbf24" waterColor="#f59e0b" />

        <GlassTank {...t.ils} level={ilsLevel}
          label={"ILS / Capital\nMarkets"} color="#a78bfa" waterColor="#8b5cf6" />

        <GlassTank {...t.claims} level={claimsLevel}
          label="Claims / Losses" color="#f87171" waterColor="#ef4444" />

        {/* ── Connection dots ── */}
        {[
          { ...phR, c: '#60a5fa', o: 0.6 },
          { ...insL, c: '#60a5fa', o: 0.6 },
          { ...insQS, c: '#fbbf24', o: quotaSharePct > 0.01 ? 0.55 : 0.12 },
          { ...insSS, c: '#eab308', o: surplusSharePct > 0.01 ? 0.55 : 0.12 },
          { ...insXoL, c: '#fb923c', o: xolActive ? 0.7 : 0.12 },
          { ...insBot, c: '#f87171', o: 0.6 },
        ].map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={3} fill={d.c} opacity={d.o} />
        ))}

        {/* Status indicators */}
        {xolActive && (
          <text x={insXoL.x + 8} y={insXoL.y - 6}
            fill="#fb923c" fontSize={7} fontWeight={700} opacity={0.75}>
            XoL ACTIVE
          </text>
        )}
        {waterInCatExcess && (
          <text x={ins.x + ins.w + 8} y={ins.y + 14}
            fill="#ef4444" fontSize={7} fontWeight={700} opacity={0.8}>
            UNINSURED
          </text>
        )}
      </svg>
    </div>
  );
};

export default InsuranceViz;
