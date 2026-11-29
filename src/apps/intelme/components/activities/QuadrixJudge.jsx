import { useState } from 'react';
import { Check, X, SkipForward } from 'lucide-react';
import { THEME } from '../../lib/theme';

export default function QuadrixJudge({ data, onResult }) {
  const [choice, setChoice] = useState(null); // true | false | 'skip'
  const [shaking, setShaking] = useState(false);

  const answered = choice !== null;

  function handleSelect(val) {
    if (answered) return;
    setChoice(val);
    if (val === 'skip') {
      onResult({ ok: true, skipped: true, isQuestion: true, needsReview: true, explain: data.explain });
      return;
    }
    const ok = val === Boolean(data.answer);
    if (!ok) {
      setShaking(true);
      setTimeout(() => setShaking(false), 420);
    }
    onResult({ ok, skipped: false, isQuestion: true, needsReview: !ok, explain: data.explain });
  }

  return (
    <div style={{ animation: shaking ? 'intelmeShake 0.38s ease' : 'intelmeFadeUp 0.25s ease' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <span style={{
          fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.9px', textTransform: 'uppercase',
          color: THEME.sky, background: THEME.skyDim, border: '1px solid rgba(56,189,248,0.28)',
          padding: '4px 10px', borderRadius: 99,
        }}>
          Julgamento Quadrix · +1 / -1
        </span>
        {data.source && <span style={{ fontSize: '0.7rem', color: THEME.hint }}>{data.source}</span>}
      </div>

      {data.command && (
        <p style={{ fontSize: '0.78rem', color: THEME.muted, lineHeight: 1.45, marginBottom: 10 }}>
          {data.command}
        </p>
      )}

      <div style={{
        fontSize: '1rem', fontWeight: 700, color: THEME.text, lineHeight: 1.55,
        padding: '16px', borderRadius: 16,
        background: 'rgba(255,255,255,0.03)', border: `1px solid ${THEME.border}`,
        marginBottom: 16,
      }}>
        {data.statement}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
        {[
          { val: true, label: 'CERTO', icon: Check, activeColor: THEME.emerald, activeBg: THEME.emeraldDim },
          { val: false, label: 'ERRADO', icon: X, activeColor: THEME.rose, activeBg: THEME.roseDim },
        ].map((btn) => {
          const Icon = btn.icon;
          let border = THEME.borderStrong;
          let bg = 'rgba(255,255,255,0.03)';
          let color = THEME.text;

          if (answered) {
            if (btn.val === Boolean(data.answer)) {
              border = THEME.emerald;
              bg = THEME.emeraldDim;
              color = THEME.emerald;
            } else if (choice === btn.val) {
              border = THEME.rose;
              bg = THEME.roseDim;
              color = THEME.rose;
            } else {
              color = THEME.hint;
            }
          }

          return (
            <button
              key={btn.label}
              type="button"
              disabled={answered}
              onClick={() => handleSelect(btn.val)}
              style={{
                padding: '15px 12px', borderRadius: 16,
                border: `2px solid ${border}`, background: bg, color,
                fontSize: '0.92rem', fontWeight: 800, letterSpacing: '0.4px',
                cursor: answered ? 'default' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                transition: 'all 0.18s ease',
              }}
            >
              <Icon size={18} strokeWidth={2.6} />
              <span>{btn.label}</span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        disabled={answered}
        onClick={() => handleSelect('skip')}
        style={{
          width: '100%', padding: '11px 12px', borderRadius: 14,
          border: `1px dashed ${choice === 'skip' ? THEME.amber : THEME.borderStrong}`,
          background: choice === 'skip' ? THEME.amberDim : 'transparent',
          color: choice === 'skip' ? THEME.amber : THEME.muted,
          fontSize: '0.78rem', fontWeight: 700,
          cursor: answered ? 'default' : 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          opacity: answered && choice !== 'skip' ? 0.4 : 1,
        }}
      >
        <SkipForward size={15} />
        <span>Deixar em branco (0 pt — evita perder 1 ponto na Quadrix)</span>
      </button>
    </div>
  );
}
