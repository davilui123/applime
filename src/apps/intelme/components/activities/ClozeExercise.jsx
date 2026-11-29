import { useState, useMemo } from 'react';
import { THEME } from '../../lib/theme';

export default function ClozeExercise({ data, onResult }) {
  const blanks = data.blanks || [];
  const shuffledWords = useMemo(
    () => [...(data.words || [])].sort(() => Math.random() - 0.5),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data]
  );

  const [answers, setAnswers] = useState(() => blanks.map(() => null));
  const [usedIdx, setUsedIdx] = useState([]);
  const [answered, setAnswered] = useState(false);

  function handlePick(word, chipIdx) {
    if (answered || usedIdx.includes(chipIdx)) return;
    const emptySlot = answers.indexOf(null);
    if (emptySlot === -1) return;

    const next = [...answers];
    next[emptySlot] = word;
    const nextUsed = [...usedIdx, chipIdx];
    setAnswers(next);
    setUsedIdx(nextUsed);

    if (!next.includes(null)) {
      const ok = next.every((ans, i) => ans === blanks[i]);
      setAnswered(true);
      onResult({ ok, isQuestion: true, needsReview: !ok, explain: data.explain });
    }
  }

  function handleClear(slotIdx) {
    if (answered || !answers[slotIdx]) return;
    const word = answers[slotIdx];
    const next = [...answers];
    next[slotIdx] = null;
    setAnswers(next);
    const chipIdx = shuffledWords.findIndex((w, i) => w === word && usedIdx.includes(i));
    if (chipIdx !== -1) setUsedIdx((prev) => prev.filter((c) => c !== chipIdx));
  }

  const parts = (data.sentence || '').split('_____');

  return (
    <div style={{ animation: 'intelmeFadeUp 0.25s ease' }}>
      <span style={{
        display: 'inline-block',
        fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.9px', textTransform: 'uppercase',
        color: THEME.amber, background: THEME.amberDim, border: '1px solid rgba(251,191,36,0.28)',
        padding: '4px 10px', borderRadius: 99, marginBottom: 12,
      }}>
        Complete a lacuna
      </span>

      {data.prompt && (
        <p style={{ fontSize: '0.82rem', color: THEME.muted, marginBottom: 12, lineHeight: 1.45 }}>
          {data.prompt}
        </p>
      )}

      <div style={{
        padding: '16px', borderRadius: 16,
        background: 'rgba(255,255,255,0.03)', border: `1px solid ${THEME.border}`,
        fontSize: '0.96rem', fontWeight: 600, color: THEME.text, lineHeight: 2.15,
        marginBottom: 16,
      }}>
        {parts.map((part, i) => (
          <span key={i}>
            {part}
            {i < parts.length - 1 && (
              <span
                onClick={() => handleClear(i)}
                style={{
                  display: 'inline-block', minWidth: 86, textAlign: 'center',
                  padding: '0 10px', margin: '0 4px', borderRadius: 8,
                  borderBottom: `2px solid ${
                    answered
                      ? answers[i] === blanks[i] ? THEME.emerald : THEME.rose
                      : answers[i] ? THEME.indigo : THEME.amber
                  }`,
                  background: answers[i] ? 'rgba(129, 140, 248, 0.14)' : 'rgba(255,255,255,0.04)',
                  color: answered
                    ? answers[i] === blanks[i] ? THEME.emerald : THEME.rose
                    : THEME.text,
                  cursor: answered ? 'default' : 'pointer',
                  fontWeight: 800,
                }}
              >
                {answers[i] || '\u00a0\u00a0\u00a0\u00a0'}
              </span>
            )}
          </span>
        ))}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {shuffledWords.map((word, idx) => {
          const isUsed = usedIdx.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              disabled={isUsed || answered}
              onClick={() => handlePick(word, idx)}
              style={{
                padding: '9px 14px', borderRadius: 99,
                border: `1.5px solid ${isUsed ? THEME.border : THEME.borderStrong}`,
                background: isUsed ? 'transparent' : 'rgba(255,255,255,0.05)',
                color: isUsed ? THEME.hint : THEME.text,
                fontSize: '0.82rem', fontWeight: 700,
                cursor: isUsed || answered ? 'default' : 'pointer',
                opacity: isUsed ? 0.35 : 1,
                transition: 'all 0.15s ease',
              }}
            >
              {word}
            </button>
          );
        })}
      </div>
    </div>
  );
}
