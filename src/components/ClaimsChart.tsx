import React, { useRef, useEffect } from 'react';

interface ClaimsChartProps {
  claims: number[];
  expectedLoss: number;
  policyholderCount: number;
}

const ClaimsChart: React.FC<ClaimsChartProps> = ({ claims, expectedLoss, policyholderCount }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    if (claims.length < 2) return;

    const maxVal = Math.max(...claims, expectedLoss, 0.01) * 1.35;
    const xStep = w / (claims.length - 1);

    // Chart grid
    ctx.strokeStyle = '#dbe6df';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const y = (h / 4) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Expected loss line
    const ey = h - (expectedLoss / maxVal) * h;
    ctx.strokeStyle = '#34d39955';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(0, ey);
    ctx.lineTo(w, ey);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#5eead4';
    ctx.font = '10px system-ui';
    ctx.textAlign = 'left';
    ctx.fillText('Expected', 4, ey - 4);

    // Claims line
    ctx.beginPath();
    claims.forEach((val, i) => {
      const x = i * xStep;
      const y = h - (val / maxVal) * h;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Fill
    ctx.lineTo((claims.length - 1) * xStep, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    const fill = ctx.createLinearGradient(0, 0, 0, h);
    fill.addColorStop(0, '#fb718540');
    fill.addColorStop(1, '#fb718504');
    ctx.fillStyle = fill;
    ctx.fill();

    // Stability indicator
    if (claims.length > 10) {
      const recent = claims.slice(-30);
      const mean = recent.reduce((a, b) => a + b, 0) / recent.length;
      const variance = recent.reduce((a, b) => a + (b - mean) ** 2, 0) / recent.length;
      const stability = Math.max(0, 1 - variance * 80);

      ctx.fillStyle = stability > 0.7 ? '#34d399' : stability > 0.4 ? '#fbbf24' : '#fb7185';
      ctx.font = 'bold 10px system-ui';
      ctx.textAlign = 'right';
      ctx.fillText(
        stability > 0.7 ? 'Stable (LLN)' : stability > 0.4 ? 'Moderate' : 'Volatile',
        w - 8, 14
      );
    }
  }, [claims, expectedLoss, policyholderCount]);

  return (
    <section className="claims-panel">
      <div className="claims-heading">
        <div className="claims-title">
          <strong>Claims volatility</strong>
          <span>Law of Large Numbers</span>
        </div>
        <span className="claims-count">
          {policyholderCount.toLocaleString()} policyholders
        </span>
      </div>
      <div className="claims-canvas-wrap">
        <canvas ref={canvasRef} width={1100} height={96} />
      </div>
    </section>
  );
};

export default ClaimsChart;
