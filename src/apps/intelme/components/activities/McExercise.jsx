import { useState } from 'react';
import { THEME } from '../../lib/theme';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

export default function McExercise({ data, onResult }) {
  const [selected, setSelected] = useState(null);
  const answered = selected !== null;

  function handleSelect(idx) {
    if (answered) return;
    setSelected(idx);
    const ok = idx === data.correct;
    onResult({ ok, isQuestion: true, needsReview: !ok, explain: data.explain });
  }

  return (
    <div style={{ animation: 'intelmeFadeUp 0.25s ease' }}>
      <span style={{
        display: 'inline-block',
        fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.9px', textTransform: 'uppercase',
        color: THEME.emerald, background: THEME.emeraldDim, border: '1px solid rgba(52,211,153,0.28)',
        padding: '4px 10px', borderRadius: 99, marginBottom: 12,
      }}>
        Múltipla escolha
      </span>

      <p style={{ fontSize: '0.98rem', fontWeight: 700, color: THEME.text, lineHeight: 1.5, marginBottom: 16 }}>
        {data.prompt}
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
        {(data.options || []).map((opt, idx) => {
          let border = THEME.borderStrong;
          let bg = 'rgba(255,255,255,0.03)';
          let color = THEME.text;
          let badgeBg = 'rgba(255,255,255,0.06)';

          if (answered) {
            if (idx === data.correct) {
              border = THEME.emerald;
              bg = THEME.emeraldDim;
              color = THEME.emerald;
              badgeBg = 'rgba(52,211,153,0.25)';
            } else if (idx === selected) {
              border = THEME.rose;
              bg = THEME.roseDim;
              color = THEME.rose;
              badgeBg = 'rgba(251,113,133,0.25)';
            } else {
              color = THEME.hint;
            }
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={answered}
              onClick={() => handleSelect(idx)}
              style={{
                padding: '13px 14px', borderRadius: 15, textAlign: 'left',
                border: `1.5px solid ${border}`, background: bg, color,
                fontSize: '0.86rem', fontWeight: 600, lineHeight: 1.4,
                cursor: answered ? 'default' : 'pointer',
                display: 'flex', alignItems: 'flex-start', gap: 11,
                transition: 'all 0.16s ease',
              }}
            >
              <span style={{
                width: 24, height: 24, borderRadius: 8, background: badgeBg,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '0.72rem', fontWeight: 800, flexShrink: 0, marginTop: 1,
              }}>
                {LETTERS[idx]}
              </span>
              <span>{opt}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
