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

  // Mostra até 14 fatias legíveis na roleta (se houver mais, pega as 14 primeiras)
  const wheelTasks = useMemo(() => tasks.slice(0, 14), [tasks]);
  const count = wheelTasks.length;

  function scheduleTicks(totalMs) {
    tickTimeoutsRef.current.forEach(clearTimeout);
    tickTimeoutsRef.current = [];
    // Curva de desaceleração realista dos cliques da roleta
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
    // Centro da fatia vencedora em graus a partir do topo (0°)
    const sliceCenter = winIndex * sliceAngle + sliceAngle / 2;
    // Para trazer sliceCenter ao ponteiro superior (0°), giramos para (360 - sliceCenter)
    const desiredMod = (360 - sliceCenter) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    let delta = desiredMod - currentMod;
    if (delta < 0) delta += 360;

    // 5 a 6 voltas completas + pequeno jitter natural dentro da fatia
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

  const size = 292;
  const cx = size / 2;
  const cy = size / 2;
  const outerR = 134;
  const rimDots = 16;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
      {/* Container da Roleta + Ponteiro */}
      <div style={{ position: 'relative', width: size, height: size, marginBottom: 16 }}>
        {/* Halo de brilho atrás da roleta */}
        <div style={{
          position: 'absolute', inset: 10, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(236,72,153,0.32) 0%, rgba(139,92,246,0.12) 55%, transparent 74%)',
          filter: 'blur(12px)', pointerEvents: 'none',
        }} />

        {/* Ponteiro superior fixo */}
        <div style={{
          position: 'absolute', top: -6, left: '50%', zIndex: 15,
          transform: 'translateX(-50%)',
          animation: spinning ? 'dopaPointerBounce 0.16s infinite' : undefined,
          filter: 'drop-shadow(0 4px 10px rgba(244, 63, 94, 0.7))',
        }}>
          <svg width="28" height="30" viewBox="0 0 28 30">
            <path d="M14 29 L2 5 Q14 0 26 5 Z" fill="#F43F5E" stroke="#FFF" strokeWidth="2.2" />
          </svg>
        </div>

        {/* Roda SVG giratória */}
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          style={{ display: 'block', position: 'relative', zIndex: 5 }}
        >
          {/* Aro externo fixo com luzinhas */}
          <circle cx={cx} cy={cy} r={outerR + 8} fill="#12182B" stroke="rgba(255,255,255,0.14)" strokeWidth="2" />
          {Array.from({ length: rimDots }).map((_, i) => {
            const p = polarToCartesian(cx, cy, outerR + 4, (360 / rimDots) * i);
            const lit = spinning ? i % 2 === 0 : i % 2 === 1;
            return (
              <circle
                key={i}
                cx={p.x}
                cy={p.y}
                r={2.5}
                fill={lit ? '#FBBF24' : 'rgba(255,255,255,0.22)'}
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
              <circle cx={cx} cy={cy} r={outerR - 2} fill="#171E34" stroke="rgba(255,255,255,0.08)" strokeWidth="2" />
            ) : count === 1 ? (
              <>
                <circle
                  cx={cx}
                  cy={cy}
                  r={outerR - 2}
                  fill={EFFORT_META[wheelTasks[0].minutos]?.color || DOPA.pink}
                  stroke="#090B14"
                  strokeWidth="2.5"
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
                const effortCol = EFFORT_META[t.minutos]?.color;
                const fill = count <= 6
                  ? (effortCol || WHEEL_SLICE_PALETTE[idx % WHEEL_SLICE_PALETTE.length])
                  : WHEEL_SLICE_PALETTE[idx % WHEEL_SLICE_PALETTE.length];
                const isWinner = winnerId === t.id;
                const labelPos = polarToCartesian(cx, cy, outerR * 0.67, mid);
                const dotPos = polarToCartesian(cx, cy, outerR * 0.88, mid);

                return (
                  <g key={t.id}>
                    <path
                      d={describeWedge(cx, cy, outerR - 2, start, end)}
                      fill={fill}
                      fillOpacity={isWinner ? 1 : 0.88}
                      stroke="#090B14"
                      strokeWidth="2.2"
                    />
                    {/* Bolinha de esforço na borda */}
                    <circle cx={dotPos.x} cy={dotPos.y} r="3.2" fill="#FFFFFF" fillOpacity="0.85" />
                    {/* Apenas o número aleatório (mistério!) */}
                    <text
                      x={labelPos.x}
                      y={labelPos.y}
                      fill="#FFFFFF"
                      fontSize={count > 10 ? '13' : count > 6 ? '15' : '18'}
                      fontWeight="900"
                      textAnchor="middle"
                      dominantBaseline="central"
                      transform={`rotate(${mid}, ${labelPos.x}, ${labelPos.y})`}
                      style={{ textShadow: '0 1px 4px rgba(0,0,0,0.45)' }}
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
            border: '4px solid #090B14',
            background: count === 0
              ? '#1E293B'
              : 'linear-gradient(145deg, #F43F5E 0%, #8B5CF6 100%)',
            color: '#fff',
            fontSize: '0.78rem',
            fontWeight: 900,
            letterSpacing: '0.8px',
            cursor: spinning || count === 0 ? 'default' : 'pointer',
            boxShadow: count > 0 ? '0 0 26px rgba(244, 63, 94, 0.55), inset 0 2px 6px rgba(255,255,255,0.35)' : 'none',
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

      {/* Botão grande auxiliar abaixo */}
      <button
        type="button"
        disabled={spinning || disabled || count === 0}
        onClick={handleSpin}
        style={{
          width: '100%',
          padding: '15px 18px',
          borderRadius: 18,
          border: 'none',
          background: count === 0
            ? 'rgba(255,255,255,0.06)'
            : 'linear-gradient(135deg, #EC4899 0%, #8B5CF6 100%)',
          color: count === 0 ? DOPA.hint : '#fff',
          fontSize: '0.96rem',
          fontWeight: 900,
          letterSpacing: '0.3px',
          cursor: spinning || count === 0 ? 'not-allowed' : 'pointer',
          boxShadow: count > 0 ? '0 10px 28px rgba(236, 72, 153, 0.35)' : 'none',
          transition: 'transform 0.15s ease',
        }}
      >
        {spinning
          ? 'Sorteando número misterioso...'
          : count === 0
            ? 'Adicione micro-tarefas abaixo para girar'
            : `Girar Roleta (${tasks.length} ${tasks.length === 1 ? 'número' : 'números'} ativos)`}
      </button>
    </div>
  );
}
