import { useState, useMemo } from 'react';
import { Link2, CheckCircle2 } from 'lucide-react';
import { THEME } from '../../lib/theme';

export default function MatchPairs({ data, accent = THEME.indigo, onResult }) {
  const pairs = data.pairs || [];
  const shuffledRight = useMemo(
    () => pairs.map((p, idx) => ({ idx, text: p.right })).sort(() => Math.random() - 0.5),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data]
  );

  const [selectedLeft, setSelectedLeft] = useState(null);
  const [matched, setMatched] = useState([]); // array of indices
  const [wrongFlash, setWrongFlash] = useState(null);
  const [mistakes, setMistakes] = useState(0);
  const [finished, setFinished] = useState(false);

  function handleRightClick(rightItem) {
    if (finished || selectedLeft === null || matched.includes(rightItem.idx)) return;

    if (selectedLeft === rightItem.idx) {
      const nextMatched = [...matched, rightItem.idx];
      setMatched(nextMatched);
      setSelectedLeft(null);

      if (nextMatched.length === pairs.length) {
        setFinished(true);
        onResult({
          ok: mistakes === 0,
          isQuestion: true,
          needsReview: mistakes > 0,
          explain: data.explain,
        });
      }
    } else {
      setMistakes((m) => m + 1);
      setWrongFlash({ left: selectedLeft, right: rightItem.idx });
      setTimeout(() => {
        setWrongFlash(null);
        setSelectedLeft(null);
      }, 450);
    }
  }

  return (
    <div style={{ animation: 'intelmeFadeUp 0.25s ease' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <span style={{
          fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.9px', textTransform: 'uppercase',
          color: THEME.pink, background: 'rgba(244, 114, 182, 0.14)', border: '1px solid rgba(244, 114, 182, 0.28)',
          padding: '4px 10px', borderRadius: 99, display: 'inline-flex', alignItems: 'center', gap: 5,
        }}>
          <Link2 size={12} /> Associe os pares
        </span>
        <span style={{ fontSize: '0.72rem', color: THEME.muted, fontWeight: 700 }}>
          {matched.length}/{pairs.length}
        </span>
      </div>

      <p style={{ fontSize: '0.9rem', fontWeight: 700, color: THEME.text, lineHeight: 1.45, marginBottom: 14 }}>
        {data.prompt}
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.25fr', gap: 10 }}>
        {/* Coluna Esquerda */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {pairs.map((p, i) => {
            const isMatched = matched.includes(i);
            const isSelected = selectedLeft === i;
            const isWrong = wrongFlash?.left === i;
            return (
              <button
                key={i}
                type="button"
                disabled={isMatched || finished}
                onClick={() => setSelectedLeft(i)}
                style={{
                  padding: '11px 10px', borderRadius: 13, textAlign: 'left',
                  fontSize: '0.78rem', fontWeight: 700, lineHeight: 1.35,
                  cursor: isMatched ? 'default' : 'pointer',
                  border: `1.5px solid ${
                    isWrong ? THEME.rose : isMatched ? THEME.emerald : isSelected ? accent : THEME.borderStrong
                  }`,
                  background: isWrong
                    ? THEME.roseDim
                    : isMatched
                      ? THEME.emeraldDim
                      : isSelected
                        ? `${accent}24`
                        : 'rgba(255,255,255,0.03)',
                  color: isMatched ? THEME.emerald : THEME.text,
                  opacity: isMatched ? 0.65 : 1,
                  animation: isWrong ? 'intelmeShake 0.35s ease' : undefined,
                  transition: 'all 0.15s ease',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6,
                }}
              >
                <span>{p.left}</span>
                {isMatched && <CheckCircle2 size={14} style={{ flexShrink: 0 }} />}
              </button>
            );
          })}
        </div>

        {/* Coluna Direita */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {shuffledRight.map((item) => {
            const isMatched = matched.includes(item.idx);
            const isWrong = wrongFlash?.right === item.idx;
            return (
              <button
                key={item.idx}
                type="button"
                disabled={isMatched || finished || selectedLeft === null}
                onClick={() => handleRightClick(item)}
                style={{
                  padding: '11px 10px', borderRadius: 13, textAlign: 'left',
                  fontSize: '0.75rem', fontWeight: 600, lineHeight: 1.35,
                  cursor: isMatched || selectedLeft === null ? 'default' : 'pointer',
                  border: `1.5px solid ${isWrong ? THEME.rose : isMatched ? THEME.emerald : THEME.border}`,
                  background: isWrong
                    ? THEME.roseDim
                    : isMatched
                      ? THEME.emeraldDim
                      : 'rgba(255,255,255,0.025)',
                  color: isMatched ? THEME.emerald : THEME.textSecondary,
                  opacity: isMatched ? 0.65 : selectedLeft === null ? 0.85 : 1,
                  animation: isWrong ? 'intelmeShake 0.35s ease' : undefined,
                  transition: 'all 0.15s ease',
                }}
              >
                {item.text}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
