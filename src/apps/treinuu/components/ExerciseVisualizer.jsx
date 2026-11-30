import { useState, useEffect } from 'react';
import { TR } from '../lib/theme';

// Visualizador SVG vetorial 100% local e animado (alterna entre Posição A e Posição B)
// Nunca depende de internet nem de JSON externo — carrega em 0ms sempre!

function StickFigure({ joints, highlight = [], groundY = 138, barY = null, bench = false }) {
  const strokeMain = '#E4E4E7';
  const strokeRed = '#EF4444';

  const lineColor = (part) => (highlight.includes(part) ? strokeRed : strokeMain);

  return (
    <g>
      {/* Chão metálico */}
      <line x1="20" y1={groundY} x2="260" y2={groundY} stroke="#3F3F46" strokeWidth="2.5" strokeLinecap="round" />

      {/* Barra fixa opcional */}
      {barY !== null && (
        <>
          <line x1="70" y1={barY} x2="210" y2={barY} stroke="#71717A" strokeWidth="5" strokeLinecap="round" />
          <line x1="78" y1={barY} x2="78" y2="14" stroke="#3F3F46" strokeWidth="3" />
          <line x1="202" y1={barY} x2="202" y2="14" stroke="#3F3F46" strokeWidth="3" />
        </>
      )}

      {/* Banco opcional para flexão inclinada */}
      {bench && (
        <rect x="176" y="102" width="54" height="36" rx="6" fill="#27272A" stroke="#52525B" strokeWidth="2" />
      )}

      {/* Pernas */}
      <line x1={joints.hip[0]} y1={joints.hip[1]} x2={joints.knee[0]} y2={joints.knee[1]} stroke={lineColor('legs')} strokeWidth="6" strokeLinecap="round" />
      <line x1={joints.knee[0]} y1={joints.knee[1]} x2={joints.foot[0]} y2={joints.foot[1]} stroke={lineColor('legs')} strokeWidth="6" strokeLinecap="round" />
      {joints.knee2 && joints.foot2 && (
        <>
          <line x1={joints.hip[0]} y1={joints.hip[1]} x2={joints.knee2[0]} y2={joints.knee2[1]} stroke={lineColor('legs')} strokeWidth="5.5" strokeOpacity="0.65" strokeLinecap="round" />
          <line x1={joints.knee2[0]} y1={joints.knee2[1]} x2={joints.foot2[0]} y2={joints.foot2[1]} stroke={lineColor('legs')} strokeWidth="5.5" strokeOpacity="0.65" strokeLinecap="round" />
        </>
      )}

      {/* Tronco */}
      <line x1={joints.hip[0]} y1={joints.hip[1]} x2={joints.shoulder[0]} y2={joints.shoulder[1]} stroke={lineColor('core')} strokeWidth="7" strokeLinecap="round" />

      {/* Braço */}
      <line x1={joints.shoulder[0]} y1={joints.shoulder[1]} x2={joints.elbow[0]} y2={joints.elbow[1]} stroke={lineColor('arms')} strokeWidth="5.5" strokeLinecap="round" />
      <line x1={joints.elbow[0]} y1={joints.elbow[1]} x2={joints.hand[0]} y2={joints.hand[1]} stroke={lineColor('arms')} strokeWidth="5.5" strokeLinecap="round" />

      {/* Articulações metálicas */}
      {[joints.shoulder, joints.hip, joints.knee].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3.5" fill="#18181B" stroke="#EF4444" strokeWidth="2" />
      ))}

      {/* Cabeça */}
      <circle cx={joints.head[0]} cy={joints.head[1]} r="11" fill="#18181B" stroke="#F4F4F5" strokeWidth="3.5" />
    </g>
  );
}

const POSES = {
  pushup: {
    highlight: ['arms', 'core'],
    a: { label: 'Posição Inicial (Prancha)', head: [208, 78], shoulder: [190, 90], elbow: [190, 114], hand: [192, 136], hip: [122, 106], knee: [86, 120], foot: [54, 136] },
    b: { label: 'Descida Controlada', head: [212, 112], shoulder: [192, 120], elbow: [174, 114], hand: [192, 136], hip: [124, 126], knee: [86, 131], foot: [54, 136] },
  },
  incline_pushup: {
    bench: true,
    highlight: ['arms', 'core'],
    a: { label: 'Braços Estendidos', head: [204, 56], shoulder: [188, 70], elbow: [192, 86], hand: [196, 102], hip: [128, 96], knee: [94, 116], foot: [62, 136] },
    b: { label: 'Peito Próximo ao Apoio', head: [214, 78], shoulder: [196, 90], elbow: [178, 90], hand: [196, 102], hip: [130, 110], knee: [94, 124], foot: [62, 136] },
  },
  pike_pushup: {
    highlight: ['arms'],
    a: { label: 'Corpo em V Invertido', head: [176, 98], shoulder: [168, 84], elbow: [176, 110], hand: [186, 136], hip: [132, 46], knee: [104, 92], foot: [84, 136] },
    b: { label: 'Cabeça à Frente das Mãos', head: [202, 124], shoulder: [182, 110], elbow: [164, 118], hand: [186, 136], hip: [134, 62], knee: [104, 98], foot: [84, 136] },
  },
  row: {
    barY: 74,
    highlight: ['arms', 'core'],
    a: { label: 'Braços Estendidos', head: [182, 116], shoulder: [166, 116], elbow: [162, 95], hand: [158, 74], hip: [112, 124], knee: [80, 130], foot: [48, 136] },
    b: { label: 'Peito na Barra', head: [174, 86], shoulder: [158, 86], elbow: [142, 102], hand: [158, 74], hip: [108, 112], knee: [78, 124], foot: [48, 136] },
  },
  pullup: {
    barY: 28,
    highlight: ['arms', 'core'],
    a: { label: 'Pendurado (Escápula Ativa)', head: [140, 62], shoulder: [140, 74], elbow: [126, 52], hand: [126, 28], hip: [140, 106], knee: [140, 126], foot: [140, 142] },
    b: { label: 'Queixo Acima da Barra', head: [140, 22], shoulder: [140, 38], elbow: [118, 56], hand: [126, 28], hip: [140, 76], knee: [140, 102], foot: [140, 124] },
  },
  plank: {
    highlight: ['core'],
    a: { label: 'Alinhamento Rígido', head: [212, 92], shoulder: [192, 102], elbow: [192, 134], hand: [214, 134], hip: [128, 108], knee: [88, 120], foot: [50, 136] },
    b: { label: 'Contração Máxima do Core', head: [212, 90], shoulder: [192, 99], elbow: [192, 134], hand: [214, 134], hip: [128, 104], knee: [88, 118], foot: [50, 136] },
  },
  crunch: {
    highlight: ['core'],
    a: { label: 'Costas Apoiadas', head: [76, 124], shoulder: [94, 130], elbow: [86, 112], hand: [78, 116], hip: [146, 132], knee: [176, 98], foot: [204, 136] },
    b: { label: 'Ombros Elevados (Contração)', head: [104, 96], shoulder: [116, 112], elbow: [108, 96], hand: [102, 94], hip: [146, 132], knee: [176, 98], foot: [204, 136] },
  },
  leg_raise: {
    highlight: ['core', 'legs'],
    a: { label: 'Pernas Baixas (Core Travado)', head: [70, 124], shoulder: [90, 130], elbow: [110, 134], hand: [134, 134], hip: [144, 132], knee: [184, 126], foot: [224, 118] },
    b: { label: 'Elevação a 90°', head: [70, 124], shoulder: [90, 130], elbow: [110, 134], hand: [134, 134], hip: [144, 132], knee: [148, 88], foot: [148, 46] },
  },
  squat: {
    highlight: ['legs'],
    a: { label: 'Em Pé (Peito Aberto)', head: [142, 34], shoulder: [142, 50], elbow: [156, 70], hand: [168, 82], hip: [140, 88], knee: [144, 112], foot: [144, 136] },
    b: { label: 'Agachamento Profundo', head: [152, 66], shoulder: [142, 82], elbow: [168, 86], hand: [192, 84], hip: [116, 114], knee: [154, 112], foot: [144, 136] },
  },
  lunge: {
    highlight: ['legs'],
    a: { label: 'Base Ereta', head: [140, 34], shoulder: [140, 50], elbow: [140, 74], hand: [140, 92], hip: [140, 88], knee: [160, 112], foot: [176, 136], knee2: [122, 112], foot2: [104, 136] },
    b: { label: 'Descida 90° nos Joelhos', head: [144, 56], shoulder: [144, 72], elbow: [144, 94], hand: [144, 108], hip: [140, 106], knee: [176, 106], foot: [176, 136], knee2: [118, 130], foot2: [92, 136] },
  },
  // ─── POSTURAS DE ALONGAMENTO ──────────────────────────────────────────────
  neck: {
    highlight: ['core'],
    a: { label: 'Cabeça Alinhada', head: [140, 38], shoulder: [140, 56], elbow: [124, 78], hand: [122, 100], hip: [140, 98], knee: [140, 118], foot: [140, 136] },
    b: { label: 'Inclinação Lateral Suave', head: [154, 42], shoulder: [140, 56], elbow: [164, 54], hand: [156, 36], hip: [140, 98], knee: [140, 118], foot: [140, 136] },
  },
  shoulder: {
    highlight: ['arms'],
    a: { label: 'Ombros Neutros', head: [140, 38], shoulder: [140, 54], elbow: [132, 78], hand: [128, 98], hip: [140, 94], knee: [140, 116], foot: [140, 136] },
    b: { label: 'Peito Aberto / Escápulas Unidas', head: [146, 38], shoulder: [142, 54], elbow: [118, 72], hand: [104, 84], hip: [140, 94], knee: [140, 116], foot: [140, 136] },
  },
  cat_cow: {
    highlight: ['core'],
    a: { label: 'Inspira — Abre o Peito', head: [204, 82], shoulder: [184, 92], elbow: [184, 114], hand: [184, 136], hip: [118, 92], knee: [118, 134], foot: [86, 136] },
    b: { label: 'Expira — Arredonda Coluna', head: [198, 104], shoulder: [182, 82], elbow: [184, 110], hand: [184, 136], hip: [118, 86], knee: [118, 134], foot: [86, 136] },
  },
  hamstring: {
    highlight: ['legs', 'core'],
    a: { label: 'Tronco Ereto', head: [136, 36], shoulder: [136, 52], elbow: [144, 74], hand: [148, 94], hip: [136, 90], knee: [138, 114], foot: [138, 136] },
    b: { label: 'Flexão à Frente', head: [176, 96], shoulder: [164, 86], elbow: [158, 110], hand: [152, 130], hip: [130, 84], knee: [136, 112], foot: [138, 136] },
  },
  child_pose: {
    highlight: ['core', 'arms'],
    a: { label: 'Sente nos Calcanhares', head: [164, 108], shoulder: [148, 112], elbow: [176, 124], hand: [206, 134], hip: [102, 120], knee: [122, 134], foot: [88, 136] },
    b: { label: 'Estenda Mais os Braços', head: [168, 116], shoulder: [152, 118], elbow: [188, 128], hand: [224, 134], hip: [98, 124], knee: [122, 134], foot: [88, 136] },
  },
  hip_flexor: {
    highlight: ['legs'],
    a: { label: 'Base de Cavaleiro', head: [134, 48], shoulder: [134, 64], elbow: [134, 86], hand: [134, 100], hip: [134, 100], knee: [170, 102], foot: [172, 136], knee2: [114, 134], foot2: [82, 136] },
    b: { label: 'Quadril à Frente (Alongando)', head: [150, 50], shoulder: [150, 66], elbow: [150, 88], hand: [150, 102], hip: [152, 104], knee: [182, 104], foot: [172, 136], knee2: [114, 134], foot2: [82, 136] },
  },
  quad: {
    highlight: ['legs'],
    a: { label: 'Equilíbrio em 1 Perna', head: [140, 34], shoulder: [140, 50], elbow: [134, 74], hand: [126, 94], hip: [140, 88], knee: [144, 112], foot: [144, 136], knee2: [134, 112], foot2: [116, 106] },
    b: { label: 'Puxe o Pé ao Glúteo', head: [140, 34], shoulder: [140, 50], elbow: [126, 74], hand: [116, 96], hip: [140, 88], knee: [144, 112], foot: [144, 136], knee2: [136, 114], foot2: [118, 96] },
  },
};

export default function ExerciseVisualizer({ animType = 'pushup', compact = false }) {
  const [phase, setPhase] = useState('a');
  const pose = POSES[animType] || POSES.pushup;

  useEffect(() => {
    setPhase('a');
    const id = setInterval(() => {
      setPhase((p) => (p === 'a' ? 'b' : 'a'));
    }, 1150);
    return () => clearInterval(id);
  }, [animType]);

  const current = pose[phase];

  return (
    <div style={{
      background: 'radial-gradient(circle at 50% 20%, rgba(239,68,68,0.14) 0%, #111217 75%)',
      border: `1px solid ${TR.borderMetal}`,
      borderRadius: compact ? 16 : 20,
      padding: compact ? '8px 10px' : '12px 14px 10px',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Grid metálico sutil de fundo */}
      <svg
        width="100%"
        viewBox="0 0 280 154"
        style={{ display: 'block', maxHeight: compact ? 124 : 168 }}
      >
        <defs>
          <pattern id="trGrid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.035)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="280" height="154" fill="url(#trGrid)" />
        <StickFigure
          joints={current}
          highlight={pose.highlight}
          barY={pose.barY ?? null}
          bench={Boolean(pose.bench)}
        />
      </svg>

      {/* Indicador de Fase A <-> B */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 4,
        gap: 8,
      }}>
        <span style={{
          fontSize: '0.68rem',
          fontWeight: 800,
          color: TR.silver,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
        }}>
          <span style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            backgroundColor: phase === 'a' ? TR.steel : TR.redBright,
            boxShadow: phase === 'b' ? '0 0 8px #EF4444' : 'none',
          }} />
          {current.label}
        </span>

        <div style={{ display: 'flex', gap: 4 }}>
          {['a', 'b'].map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setPhase(k)}
              style={{
                padding: '2px 7px',
                borderRadius: 6,
                border: `1px solid ${phase === k ? TR.redBright : TR.border}`,
                background: phase === k ? TR.redSoft : 'transparent',
                color: phase === k ? '#FCA5A5' : TR.muted,
                fontSize: '0.62rem',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              {k === 'a' ? '1' : '2'}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
