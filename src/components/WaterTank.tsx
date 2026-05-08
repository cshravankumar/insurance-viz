import React, { useEffect, useRef } from 'react';
import { Tank } from '../types';

interface WaterTankProps {
  tank: Tank;
}

const WaterTank: React.FC<WaterTankProps> = ({ tank }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef(0);
  const waveOffset = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    const draw = () => {
      const { width, height, waterLevel, color, waterColor, attachmentLine } = tank;
      ctx.clearRect(0, 0, width, height);

      // Tank border
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, width - 3, height - 3);

      // Water with wave animation
      const waterHeight = height * waterLevel;
      const waterY = height - waterHeight;
      waveOffset.current += 0.04;

      ctx.save();
      ctx.beginPath();
      ctx.rect(3, 3, width - 6, height - 6);
      ctx.clip();

      ctx.beginPath();
      ctx.moveTo(3, waterY);
      for (let x = 3; x <= width - 3; x++) {
        const wave = Math.sin((x / 20) + waveOffset.current) * 3 +
                     Math.sin((x / 10) + waveOffset.current * 1.5) * 1.5;
        ctx.lineTo(x, waterY + wave);
      }
      ctx.lineTo(width - 3, height - 3);
      ctx.lineTo(3, height - 3);
      ctx.closePath();

      const gradient = ctx.createLinearGradient(0, waterY, 0, height);
      gradient.addColorStop(0, waterColor + 'cc');
      gradient.addColorStop(1, waterColor);
      ctx.fillStyle = gradient;
      ctx.fill();
      ctx.restore();

      // Attachment line (XoL)
      if (attachmentLine !== undefined) {
        const lineY = height - (height * attachmentLine);
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(6, lineY);
        ctx.lineTo(width - 6, lineY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#f97316';
        ctx.font = 'bold 9px system-ui';
        ctx.textAlign = 'right';
        ctx.fillText('XoL Attach', width - 8, lineY - 4);
      }

      // Water level percentage
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      if (waterLevel > 0.15) {
        ctx.fillText(`${Math.round(waterLevel * 100)}%`, width / 2, height - waterHeight / 2 + 5);
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [tank]);

  return (
    <div style={{ position: 'absolute', left: tank.x, top: tank.y }}>
      <div style={{
        textAlign: 'center',
        marginBottom: 4,
        fontWeight: 700,
        fontSize: 13,
        color: tank.color,
        textShadow: '0 1px 2px rgba(0,0,0,0.3)',
      }}>
        {tank.label}
      </div>
      {tank.sublabel && (
        <div style={{
          textAlign: 'center',
          marginBottom: 4,
          fontSize: 10,
          color: '#94a3b8',
        }}>
          {tank.sublabel}
        </div>
      )}
      <canvas
        ref={canvasRef}
        width={tank.width}
        height={tank.height}
        style={{
          borderRadius: 8,
          boxShadow: `0 4px 20px ${tank.color}33`,
        }}
      />
    </div>
  );
};

export default WaterTank;
