import { useState } from 'react';
import { RotateCw, CheckCircle2, BookmarkPlus, Sparkles, Volume2, Snail } from 'lucide-react';
import { THEME } from '../../lib/theme';
import { playFlip, playCorrect } from '../../lib/sound';
import { speakMandarin } from '../../lib/speech';
import MandarinVisualCard from '../MandarinVisualCard';

export default function Flashcard3D({ data, accent = THEME.indigo, onResult }) {
  const [flipped, setFlipped] = useState(false);
  const [decided, setDecided] = useState(null); // 'mastered' | 'review'

  function handleChoice(choice) {
    if (decided) return;
    setDecided(choice);
    playCorrect();
    onResult({
      ok: choice === 'mastered',
      isQuestion: false,
      needsReview: choice === 'review',
    });
  }

  return (
    <div style={{ animation: 'intelmeFadeUp 0.25s ease' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <span style={{
          fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.9px', textTransform: 'uppercase',
          color: accent, background: `${accent}1A`, border: `1px solid ${accent}33`,
          padding: '4px 10px', borderRadius: 99,
        }}>
          Tarjeta Interativa · {data.tag || 'Conceito'}
        </span>
        <span style={{ fontSize: '0.72rem', color: THEME.hint, display: 'flex', alignItems: 'center', gap: 4 }}>
          <RotateCw size={12} /> {flipped ? 'Verso' : 'Toque para virar'}
        </span>
      </div>

      {/* Card 3D Flip */}
      <div
        className="intelme-card-3d"
        onClick={() => { playFlip(); setFlipped((v) => !v); }}
        style={{ cursor: 'pointer', minHeight: 270 }}
      >
        <div className={`intelme-card-inner ${flipped ? 'flipped' : ''}`} style={{ minHeight: 270 }}>
          {/* FRENTE */}
          <div
            className="intelme-card-face"
            style={{
              position: flipped ? 'absolute' : 'relative',
              inset: 0,
              minHeight: 270,
              borderRadius: 22,
              padding: '26px 22px',
              background: `linear-gradient(155deg, rgba(30, 41, 59, 0.9) 0%, rgba(15, 23, 42, 0.95) 100%)`,
              border: `1px solid ${accent}40`,
              boxShadow: `0 16px 40px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255,255,255,0.08)`,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: accent, fontSize: '0.75rem', fontWeight: 700 }}>
                <Sparkles size={15} />
                <span>Frente</span>
              </div>
              {data.audio && (
                <div style={{ display: 'flex', gap: 6 }} onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => speakMandarin(data.audio, { slow: false })}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 4,
                      padding: '5px 10px', borderRadius: 99, border: `1px solid ${accent}55`,
                      background: `${accent}22`, color: THEME.text, fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer',
                    }}
                  >
                    <Volume2 size={13} color={accent} /> Ouvir
                  </button>
                  <button
                    type="button"
                    onClick={() => speakMandarin(data.audio, { slow: true })}
                    aria-label="Ouvir devagar"
                    style={{
                      display: 'inline-flex', alignItems: 'center', padding: '5px 8px', borderRadius: 99,
                      border: `1px solid ${THEME.borderStrong}`, background: 'rgba(255,255,255,0.05)',
                      color: THEME.amber, cursor: 'pointer',
                    }}
                  >
                    <Snail size={13} />
                  </button>
                </div>
              )}
            </div>

            <div style={{ margin: '14px 0' }}>
              {data.visual && <MandarinVisualCard visualKey={data.visual} />}
              {data.pinyin && (
                <div style={{ fontSize: '1.35rem', fontWeight: 900, color: accent, letterSpacing: '0.2px', marginBottom: 4 }}>
                  {data.pinyin}
                </div>
              )}
              {data.hanzi && (
                <div style={{ fontSize: '0.95rem', fontWeight: 700, color: THEME.muted, letterSpacing: '1.2px', marginBottom: 10 }}>
                  {data.hanzi}
                </div>
              )}
              <div style={{ fontSize: '1.02rem', fontWeight: 800, color: THEME.text, lineHeight: 1.45 }}>
                {data.front}
              </div>
            </div>

            <div style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              padding: '8px 14px', borderRadius: 12, background: 'rgba(255,255,255,0.04)',
              border: `1px solid ${THEME.border}`, color: THEME.muted, fontSize: '0.78rem', fontWeight: 600,
            }}>
              <RotateCw size={14} /> Virar tarjeta
            </div>
          </div>

          {/* VERSO */}
          <div
            className="intelme-card-face intelme-card-back"
            style={{
              position: flipped ? 'relative' : 'absolute',
              inset: 0,
              minHeight: 270,
              borderRadius: 22,
              padding: '22px 20px',
              background: `linear-gradient(155deg, rgba(17, 24, 39, 0.96) 0%, rgba(15, 23, 42, 0.98) 100%)`,
              border: `1px solid ${THEME.emerald}45`,
              boxShadow: `0 16px 40px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255,255,255,0.08)`,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: THEME.emerald, textTransform: 'uppercase', letterSpacing: '0.8px' }}>
              Resposta-chave
            </div>

            <div style={{ fontSize: '0.96rem', fontWeight: 700, color: THEME.text, lineHeight: 1.5 }}>
              {data.back}
            </div>

            {Array.isArray(data.bullets) && data.bullets.length > 0 && (
              <ul style={{ margin: 0, paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {data.bullets.map((b, i) => (
                  <li key={i} style={{ fontSize: '0.8rem', color: THEME.textSecondary, lineHeight: 1.45 }}>{b}</li>
                ))}
              </ul>
            )}

            {data.tip && (
              <div style={{
                marginTop: 4, padding: '10px 12px', borderRadius: 12,
                background: THEME.amberDim, border: '1px solid rgba(251, 191, 36, 0.25)',
                fontSize: '0.76rem', color: '#FDE68A', lineHeight: 1.45,
              }}>
                <strong>Radar de prova:</strong> {data.tip}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Ações após virar */}
      {flipped && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 14, animation: 'intelmeFadeUp 0.2s ease' }}>
          <button
            type="button"
            disabled={!!decided}
            onClick={() => handleChoice('review')}
            style={{
              padding: '13px 12px', borderRadius: 14, cursor: decided ? 'default' : 'pointer',
              border: `1.5px solid ${decided === 'review' ? THEME.amber : 'rgba(251, 191, 36, 0.35)'}`,
              background: decided === 'review' ? THEME.amberDim : 'rgba(251, 191, 36, 0.08)',
              color: THEME.amber, fontWeight: 700, fontSize: '0.82rem',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              opacity: decided && decided !== 'review' ? 0.45 : 1,
            }}
          >
            <BookmarkPlus size={16} /> Revisar depois
          </button>

          <button
            type="button"
            disabled={!!decided}
            onClick={() => handleChoice('mastered')}
            style={{
              padding: '13px 12px', borderRadius: 14, cursor: decided ? 'default' : 'pointer',
              border: `1.5px solid ${decided === 'mastered' ? THEME.emerald : 'rgba(52, 211, 153, 0.35)'}`,
              background: decided === 'mastered' ? THEME.emeraldDim : 'rgba(52, 211, 153, 0.08)',
              color: THEME.emerald, fontWeight: 700, fontSize: '0.82rem',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              opacity: decided && decided !== 'mastered' ? 0.45 : 1,
            }}
          >
            <CheckCircle2 size={16} /> Já domino
          </button>
        </div>
      )}
    </div>
  );
}
