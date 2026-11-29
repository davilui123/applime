import { useState, useMemo } from 'react';
import { Search, Sparkles } from 'lucide-react';
import { THEME } from '../../lib/theme';
import { playFlip, playWrong } from '../../lib/sound';

export default function SpotError({ data, onResult }) {
  const tokens = data.tokens || [];
  const wrongIndex = data.wrongIndex;

  const fixOptions = useMemo(
    () => [data.correction, ...(data.distractors || [])].sort(() => Math.random() - 0.5),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data]
  );

  const [stage, setStage] = useState('find'); // 'find' | 'fix' | 'done'
  const [wrongTapIdx, setWrongTapIdx] = useState(null);
  const [findMistakes, setFindMistakes] = useState(0);
  const [selectedFix, setSelectedFix] = useState(null);

  function handleTokenTap(idx) {
    if (stage !== 'find') return;
    if (idx === wrongIndex) {
      playFlip();
      setStage('fix');
    } else {
      playWrong();
      setFindMistakes((m) => m + 1);
      setWrongTapIdx(idx);
      setTimeout(() => setWrongTapIdx(null), 450);
    }
  }

  function handlePickFix(option) {
    if (stage !== 'fix') return;
    setSelectedFix(option);
    setStage('done');
    const fixOk = option === data.correction;
    onResult({
      ok: fixOk && findMistakes === 0,
      isQuestion: true,
      needsReview: !fixOk || findMistakes > 0,
      explain: data.explain,
    });
  }

  return (
    <div style={{ animation: 'intelmeFadeUp 0.25s ease' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <span style={{
          fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.9px', textTransform: 'uppercase',
          color: THEME.rose, background: THEME.roseDim, border: '1px solid rgba(251,113,133,0.32)',
          padding: '4px 10px', borderRadius: 99, display: 'inline-flex', alignItems: 'center', gap: 5,
        }}>
          <Search size={12} /> Caça à Pegadinha
        </span>
        <span style={{ fontSize: '0.7rem', color: THEME.muted, fontWeight: 700 }}>
          {stage === 'find' ? '1. Toque no erro' : stage === 'fix' ? '2. Corrija o termo' : 'Corrigido'}
        </span>
      </div>

      <p style={{ fontSize: '0.86rem', color: THEME.textSecondary, lineHeight: 1.45, marginBottom: 14 }}>
        {data.prompt}
      </p>

      {/* Frase com tokens clicáveis */}
      <div style={{
        padding: '16px 14px', borderRadius: 18,
        background: 'rgba(255,255,255,0.03)', border: `1px solid ${THEME.borderStrong}`,
        display: 'flex', flexWrap: 'wrap', gap: '6px 5px', alignItems: 'center',
        marginBottom: 14,
      }}>
        {tokens.map((tok, i) => {
          const isTarget = i === wrongIndex;
          const isWrongTap = wrongTapIdx === i;

          if (stage === 'done' && isTarget) {
            return (
              <span
                key={i}
                style={{
                  padding: '4px 10px', borderRadius: 9,
                  background: THEME.emeraldDim, border: `1.5px solid ${THEME.emerald}`,
                  color: THEME.emerald, fontSize: '0.92rem', fontWeight: 800,
                  animation: 'intelmePop 0.25s ease',
                }}
              >
                {data.correction}
              </span>
            );
          }

          if (stage === 'fix' && isTarget) {
            return (
              <span
                key={i}
                style={{
                  padding: '4px 10px', borderRadius: 9,
                  background: THEME.roseDim, border: `1.5px solid ${THEME.rose}`,
                  color: THEME.rose, fontSize: '0.92rem', fontWeight: 800,
                  textDecoration: 'line-through', animation: 'intelmePop 0.2s ease',
                }}
              >
                {tok}
              </span>
            );
          }

          return (
            <button
              key={i}
              type="button"
              disabled={stage !== 'find'}
              onClick={() => handleTokenTap(i)}
              style={{
                padding: '4px 7px', borderRadius: 8,
                border: `1px solid ${isWrongTap ? THEME.rose : 'transparent'}`,
                background: isWrongTap ? THEME.roseDim : 'rgba(255,255,255,0.03)',
                color: isWrongTap ? THEME.rose : THEME.text,
                fontSize: '0.92rem', fontWeight: 600,
                cursor: stage === 'find' ? 'pointer' : 'default',
                animation: isWrongTap ? 'intelmeShake 0.35s ease' : undefined,
                transition: 'all 0.14s ease',
              }}
            >
              {tok}
            </button>
          );
        })}
      </div>

      {/* Etapa 2: Escolher a correção */}
      {stage !== 'find' && (
        <div style={{ animation: 'intelmeFadeUp 0.2s ease' }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 6,
            fontSize: '0.76rem', fontWeight: 700, color: THEME.amber, marginBottom: 10,
          }}>
            <Sparkles size={14} />
            <span>Substituir &ldquo;{tokens[wrongIndex]}&rdquo; por:</span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {fixOptions.map((opt) => {
              const isCorrect = opt === data.correction;
              const isPicked = opt === selectedFix;
              let border = THEME.borderStrong;
              let bg = 'rgba(255,255,255,0.05)';
              let color = THEME.text;

              if (stage === 'done') {
                if (isCorrect) { border = THEME.emerald; bg = THEME.emeraldDim; color = THEME.emerald; }
                else if (isPicked) { border = THEME.rose; bg = THEME.roseDim; color = THEME.rose; }
                else { color = THEME.hint; }
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={stage === 'done'}
                  onClick={() => handlePickFix(opt)}
                  style={{
                    flex: '1 1 auto', padding: '11px 14px', borderRadius: 13,
                    border: `1.5px solid ${border}`, background: bg, color,
                    fontSize: '0.84rem', fontWeight: 800,
                    cursor: stage === 'done' ? 'default' : 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
