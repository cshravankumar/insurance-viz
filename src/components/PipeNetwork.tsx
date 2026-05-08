import React, { useEffect, useRef } from 'react';
import { Tank, Pipe } from '../types';

interface PipeNetworkProps {
  tanks: Tank[];
  pipes: Pipe[];
}

function getTankPort(tank: Tank, port: string, offset: number = 0): [number, number] {
  const labelOffset = 20;
  const tx = tank.x;
  const ty = tank.y + labelOffset;
  const vertOff = offset * (tank.height / 2) * 0.7;
  const horOff = offset * (tank.width / 2) * 0.7;
  switch (port) {
    case 'right': return [tx + tank.width, ty + tank.height / 2 + vertOff];
    case 'left': return [tx, ty + tank.height / 2 + vertOff];
    case 'bottom': return [tx + tank.width / 2 + horOff, ty + tank.height];
    case 'top': return [tx + tank.width / 2 + horOff, ty];
    default: return [tx, ty];
  }
}

function getControlPoints(
  pipe: Pipe, fx: number, fy: number, tx: number, ty: number
): [number, number, number, number] {
  const midX = (fx + tx) / 2;
  const midY = (fy + ty) / 2;

  if (pipe.fromPort === 'bottom' && pipe.toPort === 'top') {
    return [fx, midY, tx, midY];
  }
  if (pipe.fromPort === 'right' && pipe.toPort === 'left') {
    if (pipe.id === 'recovery') {
      return [fx - 40, fy + 60, tx + 40, ty + 60];
    }
    return [midX, fy, midX, ty];
  }
  if (pipe.fromPort === 'left' && pipe.toPort === 'right') {
    const dropY = Math.max(fy, ty) + 50;
    return [fx - 50, dropY, tx + 50, dropY];
  }
  return [midX, fy, midX, ty];
}

function bezierPoint(t: number, p0: number, p1: number, p2: number, p3: number): number {
  const mt = 1 - t;
  return mt * mt * mt * p0 + 3 * mt * mt * t * p1 + 3 * mt * t * t * p2 + t * t * t * p3;
}

const PipeNetwork: React.FC<PipeNetworkProps> = ({ tanks, pipes }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Map<string, Array<{ progress: number }>>>(new Map());
  const animRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const tankMap = new Map(tanks.map(t => [t.id, t]));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      pipes.forEach(pipe => {
        const fromTank = tankMap.get(pipe.from);
        const toTank = tankMap.get(pipe.to);
        if (!fromTank || !toTank) return;

        const [fx, fy] = getTankPort(fromTank, pipe.fromPort, pipe.fromOffset);
        const [tx, ty] = getTankPort(toTank, pipe.toPort, pipe.toOffset);
        const [cx1, cy1, cx2, cy2] = getControlPoints(pipe, fx, fy, tx, ty);

        // Pipe body
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.bezierCurveTo(cx1, cy1, cx2, cy2, tx, ty);
        ctx.strokeStyle = pipe.active ? pipe.color + '55' : pipe.color + '18';
        ctx.lineWidth = pipe.active ? 5 + pipe.flowRate * 3 : 3;
        ctx.setLineDash(pipe.dashed ? [8, 6] : []);
        ctx.stroke();
        ctx.setLineDash([]);

        // Outer glow for active pipes
        if (pipe.active && pipe.flowRate > 0.05) {
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.bezierCurveTo(cx1, cy1, cx2, cy2, tx, ty);
          ctx.strokeStyle = pipe.color + '15';
          ctx.lineWidth = 12 + pipe.flowRate * 6;
          ctx.stroke();
        }

        // Flow particles
        if (pipe.active && pipe.flowRate > 0.01) {
          if (!particlesRef.current.has(pipe.id)) {
            particlesRef.current.set(pipe.id, []);
          }
          const particles = particlesRef.current.get(pipe.id)!;

          if (Math.random() < 0.04 + pipe.flowRate * 0.12) {
            particles.push({ progress: 0 });
          }

          const speed = 0.006 + pipe.flowRate * 0.008;
          for (let i = particles.length - 1; i >= 0; i--) {
            particles[i].progress += speed;
            if (particles[i].progress > 1) {
              particles.splice(i, 1);
              continue;
            }

            const t = particles[i].progress;
            const px = bezierPoint(t, fx, cx1, cx2, tx);
            const py = bezierPoint(t, fy, cy1, cy2, ty);

            ctx.beginPath();
            ctx.arc(px, py, 2.5 + pipe.flowRate * 1.5, 0, Math.PI * 2);
            ctx.fillStyle = pipe.color;
            ctx.globalAlpha = 0.85;
            ctx.fill();
            ctx.globalAlpha = 1;
          }
        }

        // Pipe label
        if (pipe.label) {
          let lt = 0.45;
          if (pipe.id === 'recovery') lt = 0.5;
          if (pipe.id === 'xol') lt = 0.55;
          const lx = bezierPoint(lt, fx, cx1, cx2, tx);
          let ly = bezierPoint(lt, fy, cy1, cy2, ty);
          if (pipe.id === 'quota-share') ly -= 4;
          if (pipe.id === 'xol') ly += 4;

          ctx.font = '10px system-ui';
          ctx.textAlign = 'center';
          const metrics = ctx.measureText(pipe.label);
          const pad = 4;
          ctx.fillStyle = '#0f172aee';
          ctx.beginPath();
          const rw = metrics.width + pad * 2;
          const rh = 16;
          const rx = lx - rw / 2;
          const ry = ly - rh / 2 - 1;
          ctx.roundRect(rx, ry, rw, rh, 3);
          ctx.fill();

          ctx.fillStyle = pipe.active ? pipe.color : '#475569';
          ctx.fillText(pipe.label, lx, ly + 3);
        }
      });

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [tanks, pipes]);

  return (
    <canvas
      ref={canvasRef}
      width={1060}
      height={600}
      style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none' }}
    />
  );
};

export default PipeNetwork;
