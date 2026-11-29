import { useState, useRef, useMemo } from 'react';
import { Sparkles } from 'lucide-react';
import { DOPA, EFFORT_META, WHEEL_SLICE_PALETTE, playWheelTick, playWheelLand } from '../lib/theme';

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeWedge(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export default function NumericRoulette({ tasks = [], onDrawn, disabled = false }) {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winnerId, setWinnerId] = useState(null);
  const tickTimeoutsRef = useRef([]);

  const wheelTasks = useMemo(() => tasks.slice(0, 14), [tasks]);
  const count = wheelTasks.length;

  function scheduleTicks(totalMs) {
    tickTimeoutsRef.current.forEach(clearTimeout);
    tickTimeoutsRef.current = [];
    const steps = 26;
    for (let i = 0; i < steps; i += 1) {
      const progress = i / steps;
      const easedTime = Math.pow(progress, 2.2) * (totalMs - 180);
      const id = setTimeout(() => {
        playWheelTick((steps - i) * 7);
      }, easedTime);
      tickTimeoutsRef.current.push(id);
    }
  }

  function handleSpin() {
    if (spinning || disabled || count === 0) return;

    setSpinning(true);
    setWinnerId(null);

    const winIndex = Math.floor(Math.random() * count);
    const sliceAngle = 360 / count;
    const sliceCenter = winIndex * sliceAngle + sliceAngle / 2;
    const desiredMod = (360 - sliceCenter) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    let delta = desiredMod - currentMod;
    if (delta < 0) delta += 360;

    const extraSpins = (5 + Math.floor(Math.random() * 2)) * 360;
    const jitter = count > 1 ? (Math.random() - 0.5) * (sliceAngle * 0.42) : 0;
    const targetRotation = rotation + extraSpins + delta + jitter;

    const durationMs = 3600;
    setRotation(targetRotation);
    scheduleTicks(durationMs);

    setTimeout(() => {
      playWheelLand();
      setSpinning(false);
      const chosen = wheelTasks[winIndex];
      setWinnerId(chosen.id);
      setTimeout(() => {
        onDrawn(chosen);
      }, 420);
    }, durationMs);
  }

  const size = 286;
  const cx = size / 2;
  const cy = size / 2;
  const outerR = 130;
  const rimDots = 16;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
      {/* Container da Roleta + Ponteiro */}
      <div style={{ position: 'relative', width: size, height: size, marginBottom: 16 }}>
        {/* Sombra suave verde-cinza abaixo da roda */}
        <div style={{
          position: 'absolute', inset: 8, borderRadius: '50%',
          boxShadow: '0 14px 32px rgba(24, 90, 56, 0.14)',
          pointerEvents: 'none',
        }} />

        {/* Ponteiro superior fixo */}
        <div style={{
          position: 'absolute', top: -7, left: '50%', zIndex: 15,
          transform: 'translateX(-50%)',
          animation: spinning ? 'dopaPointerBounce 0.16s infinite' : undefined,
          filter: 'drop-shadow(0 3px 6px rgba(19, 42, 34, 0.25))',
        }}>
          <svg width="28" height="30" viewBox="0 0 28 30">
            <path d="M14 29 L2 5 Q14 0 26 5 Z" fill="#132A22" stroke="#FFFFFF" strokeWidth="2.4" />
          </svg>
        </div>

        {/* Roda SVG giratória */}
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          style={{ display: 'block', position: 'relative', zIndex: 5 }}
        >
          {/* Aro externo limpo branco + cinza */}
          <circle cx={cx} cy={cy} r={outerR + 9} fill="#FFFFFF" stroke="#DCE6E0" strokeWidth="2.5" />
          {Array.from({ length: rimDots }).map((_, i) => {
            const p = polarToCartesian(cx, cy, outerR + 4.5, (360 / rimDots) * i);
            const lit = spinning ? i % 2 === 0 : i % 2 === 1;
            return (
              <circle
                key={i}
                cx={p.x}
                cy={p.y}
                r={2.6}
                fill={lit ? '#2E9B5F' : '#CBD8D1'}
              />
            );
          })}

          {/* Grupo que gira */}
          <g
            style={{
              transformOrigin: `${cx}px ${cy}px`,
              transform: `rotate(${rotation}deg)`,
              transition: spinning ? 'transform 3.6s cubic-bezier(0.12, 0.85, 0.16, 1)' : 'none',
            }}
          >
            {count === 0 ? (
              <circle cx={cx} cy={cy} r={outerR - 2} fill="#EFF4F1" stroke="#DCE6E0" strokeWidth="2" />
            ) : count === 1 ? (
              <>
                <circle
                  cx={cx}
                  cy={cy}
                  r={outerR - 2}
                  fill={EFFORT_META[wheelTasks[0].minutos]?.color || DOPA.green}
                  stroke="#FFFFFF"
                  strokeWidth="3"
                />
                <text
                  x={cx}
                  y={cy - 58}
                  fill="#FFFFFF"
                  fontSize="24"
                  fontWeight="900"
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  #{String(wheelTasks[0].numero).padStart(2, '0')}
                </text>
              </>
            ) : (
              wheelTasks.map((t, idx) => {
                const sliceAngle = 360 / count;
                const start = idx * sliceAngle;
                const end = start + sliceAngle;
                const mid = start + sliceAngle / 2;
                const fill = WHEEL_SLICE_PALETTE[idx % WHEEL_SLICE_PALETTE.length];
                const isWinner = winnerId === t.id;
                const labelPos = polarToCartesian(cx, cy, outerR * 0.67, mid);
                const dotPos = polarToCartesian(cx, cy, outerR * 0.88, mid);

                return (
                  <g key={t.id}>
                    <path
                      d={describeWedge(cx, cy, outerR - 2, start, end)}
                      fill={fill}
                      fillOpacity={isWinner ? 1 : 0.92}
                      stroke="#FFFFFF"
                      strokeWidth="2.6"
                    />
                    <circle cx={dotPos.x} cy={dotPos.y} r="3" fill="#FFFFFF" fillOpacity="0.9" />
                    <text
                      x={labelPos.x}
                      y={labelPos.y}
                      fill="#FFFFFF"
                      fontSize={count > 10 ? '13' : count > 6 ? '15' : '18'}
                      fontWeight="900"
                      textAnchor="middle"
                      dominantBaseline="central"
                      transform={`rotate(${mid}, ${labelPos.x}, ${labelPos.y})`}
                      style={{ textShadow: '0 1px 3px rgba(0,0,0,0.22)' }}
                    >
                      {String(t.numero).padStart(2, '0')}
                    </text>
                  </g>
                );
              })
            )}
          </g>
        </svg>

        {/* Botão Central "GIRAR" */}
        <button
          type="button"
          disabled={spinning || disabled || count === 0}
          onClick={handleSpin}
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 12,
            width: 78,
            height: 78,
            borderRadius: '50%',
            border: '5px solid #FFFFFF',
            background: count === 0
              ? '#CBD5E1'
              : 'linear-gradient(145deg, #65C43E 0%, #2E9B5F 100%)',
            color: '#fff',
            fontSize: '0.76rem',
            fontWeight: 900,
            letterSpacing: '0.7px',
            cursor: spinning || count === 0 ? 'default' : 'pointer',
            boxShadow: count > 0 ? '0 8px 20px rgba(46, 155, 95, 0.42)' : 'none',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 2,
          }}
        >
          <Sparkles size={16} />
          <span>{spinning ? '...' : count === 0 ? 'VAZIA' : 'GIRAR'}</span>
        </button>
      </div>

      {/* Botão grande verde abaixo */}
      <button
        type="button"
        disabled={spinning || disabled || count === 0}
        onClick={handleSpin}
        style={{
          width: '100%',
          padding: '14px 18px',
          borderRadius: 16,
          border: 'none',
          background: count === 0
            ? '#E5ECE8'
            : 'linear-gradient(135deg, #2E9B5F 0%, #228B53 100%)',
          color: count === 0 ? DOPA.muted : '#fff',
          fontSize: '0.94rem',
          fontWeight: 800,
          letterSpacing: '0.1px',
          cursor: spinning || count === 0 ? 'not-allowed' : 'pointer',
          boxShadow: count > 0 ? '0 8px 20px rgba(46, 155, 95, 0.28)' : 'none',
          transition: 'transform 0.15s ease',
        }}
      >
        {spinning
          ? 'Sorteando número misterioso...'
          : count === 0
            ? 'Adicione micro-tarefas abaixo para girar'
            : `Girar Roleta (${tasks.length} ${tasks.length === 1 ? 'número ativo' : 'números ativos'})`}
      </button>
    </div>
  );
}
