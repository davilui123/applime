import { useState, useMemo } from 'react';
import { ListOrdered, RotateCcw, Check } from 'lucide-react';
import { THEME } from '../../lib/theme';
import { playFlip } from '../../lib/sound';

export default function OrderSteps({ data, accent = THEME.indigo, onResult }) {
  const correctItems = data.items || [];
  const shuffled = useMemo(
    () => correctItems.map((text, idx) => ({ idx, text })).sort(() => Math.random() - 0.5),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data]
  );

  const [ordered, setOrdered] = useState([]); // array of shuffled item objects
  const [checked, setChecked] = useState(false);
  const [shaking, setShaking] = useState(false);

  const usedIdx = useMemo(() => new Set(ordered.map((o) => o.idx)), [ordered]);

  function handlePick(item) {
    if (checked || usedIdx.has(item.idx)) return;
    playFlip();
    setOrdered((prev) => [...prev, item]);
  }

  function handleRemove(pos) {
    if (checked) return;
    playFlip();
    setOrdered((prev) => prev.filter((_, i) => i !== pos));
  }

  function handleVerify() {
    if (checked || ordered.length !== correctItems.length) return;
    const ok = ordered.every((item, i) => item.idx === i);
    setChecked(true);
    if (!ok) {
      setShaking(true);
      setTimeout(() => setShaking(false), 420);
    }
    onResult({
      ok,
      isQuestion: true,
      needsReview: !ok,
      explain: data.explain,
    });
  }

  return (
    <div style={{ animation: shaking ? 'intelmeShake 0.38s ease' : 'intelmeFadeUp 0.25s ease' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <span style={{
          fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.9px', textTransform: 'uppercase',
          color: '#C084FC', background: 'rgba(192, 132, 252, 0.14)', border: '1px solid rgba(192, 132, 252, 0.3)',
          padding: '4px 10px', borderRadius: 99, display: 'inline-flex', alignItems: 'center', gap: 5,
        }}>
          <ListOrdered size={12} /> Ordene as etapas
        </span>

        {!checked && ordered.length > 0 && (
          <button
            type="button"
            onClick={() => setOrdered([])}
            style={{
              background: 'none', border: 'none', color: THEME.muted, fontSize: '0.72rem', fontWeight: 700,
              cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4,
            }}
          >
            <RotateCcw size={12} /> Limpar
          </button>
        )}
      </div>

      <p style={{ fontSize: '0.92rem', fontWeight: 700, color: THEME.text, lineHeight: 1.45, marginBottom: 14 }}>
        {data.prompt}
      </p>

      {/* Sequência montada pelo usuário */}
      <div style={{
        display: 'flex', flexDirection: 'column', gap: 7, marginBottom: 14,
        minHeight: 72, padding: 10, borderRadius: 16,
        background: 'rgba(255,255,255,0.025)', border: `1px dashed ${THEME.borderStrong}`,
      }}>
        {ordered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '14px 8px', fontSize: '0.76rem', color: THEME.hint }}>
            Toque nas etapas abaixo na ordem correta (1 → {correctItems.length})
          </div>
        ) : (
          ordered.map((item, pos) => {
            const isRightPos = checked && item.idx === pos;
            const isWrongPos = checked && item.idx !== pos;
            return (
              <button
                key={item.idx}
                type="button"
                disabled={checked}
                onClick={() => handleRemove(pos)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px',
                  borderRadius: 12, textAlign: 'left', cursor: checked ? 'default' : 'pointer',
                  border: `1.5px solid ${isRightPos ? THEME.emerald : isWrongPos ? THEME.rose : `${accent}55`}`,
                  background: isRightPos ? THEME.emeraldDim : isWrongPos ? THEME.roseDim : `${accent}18`,
                  color: THEME.text, fontSize: '0.8rem', fontWeight: 700, lineHeight: 1.35,
                  animation: 'intelmePop 0.2s ease',
                }}
              >
                <span style={{
                  width: 22, height: 22, borderRadius: 7, flexShrink: 0,
                  background: isRightPos ? THEME.emerald : isWrongPos ? THEME.rose : accent,
                  color: '#090D16', fontSize: '0.72rem', fontWeight: 900,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {pos + 1}
                </span>
                <span>{item.text}</span>
              </button>
            );
          })
        )}
      </div>

      {/* Banco de etapas disponíveis */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginBottom: 12 }}>
        {shuffled.map((item) => {
          const used = usedIdx.has(item.idx);
          return (
            <button
              key={item.idx}
              type="button"
              disabled={used || checked}
              onClick={() => handlePick(item)}
              style={{
                padding: '11px 13px', borderRadius: 13, textAlign: 'left',
                border: `1px solid ${used ? THEME.border : THEME.borderStrong}`,
                background: used ? 'transparent' : 'rgba(255,255,255,0.04)',
                color: used ? THEME.hint : THEME.textSecondary,
                fontSize: '0.8rem', fontWeight: 600, lineHeight: 1.35,
                cursor: used || checked ? 'default' : 'pointer',
                opacity: used ? 0.3 : 1, transition: 'all 0.15s ease',
              }}
            >
              {item.text}
            </button>
          );
        })}
      </div>

      {!checked && ordered.length === correctItems.length && (
        <button
          type="button"
          onClick={handleVerify}
          style={{
            width: '100%', padding: '12px', borderRadius: 13, border: 'none',
            background: `linear-gradient(135deg, ${THEME.emeraldSolid}, #059669)`,
            color: '#fff', fontSize: '0.86rem', fontWeight: 800, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            animation: 'intelmeFadeUp 0.2s ease',
          }}
        >
          <Check size={16} /> Verificar sequência
        </button>
      )}
    </div>
  );
}
