import { useState, useEffect } from 'react';
import { Volume2, Snail } from 'lucide-react';
import { THEME } from '../../lib/theme';
import { speakMandarin } from '../../lib/speech';
import MandarinVisualCard from '../MandarinVisualCard';

export default function AudioQuiz({ data, accent = THEME.pink, onResult }) {
  const [selected, setSelected] = useState(null);
  const [speaking, setSpeaking] = useState(false);
  const answered = selected !== null;

  function play(slow = false) {
    setSpeaking(true);
    speakMandarin(data.audio, { slow });
    setTimeout(() => setSpeaking(false), slow ? 1400 : 900);
  }

  useEffect(() => {
    const t = setTimeout(() => play(false), 260);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  function handlePick(idx) {
    if (answered) return;
    setSelected(idx);
    const ok = idx === data.correct;
    onResult({ ok, isQuestion: true, needsReview: !ok, explain: data.explain });
  }

  return (
    <div style={{ animation: 'intelmeFadeUp 0.25s ease' }}>
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: 5,
        fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.9px', textTransform: 'uppercase',
        color: accent, background: `${accent}1F`, border: `1px solid ${accent}40`,
        padding: '4px 10px', borderRadius: 99, marginBottom: 12,
      }}>
        <Volume2 size={12} /> Escuta Ativa · zh-CN
      </span>

      <p style={{ fontSize: '0.9rem', fontWeight: 700, color: THEME.textSecondary, marginBottom: 14, lineHeight: 1.45 }}>
        {data.prompt}
      </p>

      {data.visual && <MandarinVisualCard visualKey={data.visual} />}

      {/* Controles de áudio */}
      <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginBottom: 18 }}>
        <button
          type="button"
          onClick={() => play(false)}
          style={{
            flex: 1, padding: '16px 14px', borderRadius: 18, cursor: 'pointer',
            border: `1.5px solid ${accent}66`,
            background: `linear-gradient(135deg, ${accent}2E, rgba(17,24,39,0.9))`,
            color: THEME.text, fontSize: '0.9rem', fontWeight: 800,
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            transform: speaking ? 'scale(0.98)' : 'scale(1)',
            transition: 'transform 0.15s ease',
          }}
        >
          <Volume2 size={20} color={accent} />
          <span>Ouvir</span>
        </button>

        <button
          type="button"
          onClick={() => play(true)}
          style={{
            padding: '16px 16px', borderRadius: 18, cursor: 'pointer',
            border: `1px solid ${THEME.borderStrong}`,
            background: 'rgba(255,255,255,0.04)',
            color: THEME.textSecondary, fontSize: '0.82rem', fontWeight: 700,
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          }}
        >
          <Snail size={17} color={THEME.amber} />
          <span>Lento</span>
        </button>
      </div>

      {/* Opções */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
        {(data.options || []).map((opt, idx) => {
          let border = THEME.borderStrong;
          let bg = 'rgba(255,255,255,0.03)';
          let color = THEME.text;

          if (answered) {
            if (idx === data.correct) { border = THEME.emerald; bg = THEME.emeraldDim; color = THEME.emerald; }
            else if (idx === selected) { border = THEME.rose; bg = THEME.roseDim; color = THEME.rose; }
            else { color = THEME.hint; }
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={answered}
              onClick={() => handlePick(idx)}
              style={{
                padding: '12px 14px', borderRadius: 15, textAlign: 'left',
                border: `1.5px solid ${border}`, background: bg, color,
                cursor: answered ? 'default' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
                transition: 'all 0.16s ease',
              }}
            >
              <div>
                <div style={{ fontSize: '0.98rem', fontWeight: 800 }}>{opt.pinyin}</div>
                <div style={{ fontSize: '0.78rem', color: answered ? 'inherit' : THEME.muted, marginTop: 2 }}>
                  {opt.hanzi}
                </div>
              </div>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, textAlign: 'right', color: answered ? 'inherit' : THEME.textSecondary }}>
                {opt.meaning}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
