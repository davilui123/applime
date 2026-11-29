import { useState, useMemo } from 'react';
import { Layers, CheckCircle2 } from 'lucide-react';
import { THEME } from '../../lib/theme';
import { playCorrect, playWrong } from '../../lib/sound';

const BUCKET_COLORS = [THEME.indigo, THEME.emerald, THEME.pink, THEME.amber];

export default function BucketSort({ data, onResult }) {
  const buckets = data.buckets || [];
  const items = useMemo(
    () => [...(data.items || [])].sort(() => Math.random() - 0.5),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data]
  );

  const [idx, setIdx] = useState(0);
  const [results, setResults] = useState([]); // array of booleans
  const [flash, setFlash] = useState(null); // { ok, rightBucket }
  const [done, setDone] = useState(false);

  const current = items[idx];

  function handleBucketTap(bucketIdx) {
    if (done || flash || !current) return;
    const ok = bucketIdx === current.bucket;
    if (ok) playCorrect();
    else playWrong();

    setFlash({ ok, rightBucket: current.bucket, picked: bucketIdx });
    const nextResults = [...results, ok];
    setResults(nextResults);

    setTimeout(() => {
      setFlash(null);
      if (idx + 1 >= items.length) {
        setDone(true);
        const mistakes = nextResults.filter((r) => !r).length;
        onResult({
          ok: mistakes === 0,
          isQuestion: true,
          needsReview: mistakes > 0,
          explain: data.explain,
        });
      } else {
        setIdx((i) => i + 1);
      }
    }, ok ? 320 : 620);
  }

  const hits = results.filter(Boolean).length;

  return (
    <div style={{ animation: 'intelmeFadeUp 0.25s ease' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <span style={{
          fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.9px', textTransform: 'uppercase',
          color: THEME.sky, background: THEME.skyDim, border: '1px solid rgba(56,189,248,0.3)',
          padding: '4px 10px', borderRadius: 99, display: 'inline-flex', alignItems: 'center', gap: 5,
        }}>
          <Layers size={12} /> Classificador
        </span>
        <span style={{ fontSize: '0.72rem', color: THEME.muted, fontWeight: 700 }}>
          {Math.min(idx + 1, items.length)}/{items.length}
        </span>
      </div>

      <p style={{ fontSize: '0.86rem', fontWeight: 700, color: THEME.textSecondary, lineHeight: 1.45, marginBottom: 14 }}>
        {data.prompt}
      </p>

      {/* Pontos de progresso dos itens */}
      <div style={{ display: 'flex', gap: 5, marginBottom: 14 }}>
        {items.map((_, i) => {
          const res = results[i];
          return (
            <div
              key={i}
              style={{
                flex: 1, height: 5, borderRadius: 99,
                background: res === true ? THEME.emerald : res === false ? THEME.rose : i === idx && !done ? THEME.sky : 'rgba(255,255,255,0.08)',
                transition: 'background 0.2s ease',
              }}
            />
          );
        })}
      </div>

      {!done && current ? (
        <>
          {/* Card atual para classificar */}
          <div style={{
            minHeight: 112, borderRadius: 18, padding: '20px 16px', marginBottom: 14,
            display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center',
            background: flash ? (flash.ok ? THEME.emeraldDim : THEME.roseDim) : 'linear-gradient(155deg, rgba(30,41,59,0.85), rgba(15,23,42,0.92))',
            border: `1.5px solid ${flash ? (flash.ok ? THEME.emerald : THEME.rose) : THEME.borderStrong}`,
            boxShadow: '0 10px 26px rgba(0,0,0,0.28)',
            animation: flash && !flash.ok ? 'intelmeShake 0.35s ease' : 'intelmePop 0.22s ease',
            transition: 'all 0.16s ease',
          }}>
            <span style={{ fontSize: '0.98rem', fontWeight: 800, color: THEME.text, lineHeight: 1.4 }}>
              {current.text}
            </span>
          </div>

          {/* Baldes de destino */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: buckets.length === 3 ? '1fr 1fr 1fr' : '1fr 1fr',
            gap: 9,
          }}>
            {buckets.map((label, bIdx) => {
              const col = BUCKET_COLORS[bIdx % BUCKET_COLORS.length];
              const isRightFlash = flash && flash.rightBucket === bIdx;
              const isWrongFlash = flash && !flash.ok && flash.picked === bIdx;

              return (
                <button
                  key={label}
                  type="button"
                  disabled={!!flash}
                  onClick={() => handleBucketTap(bIdx)}
                  style={{
                    padding: '14px 8px', borderRadius: 15, cursor: flash ? 'default' : 'pointer',
                    border: `1.5px solid ${isRightFlash ? THEME.emerald : isWrongFlash ? THEME.rose : `${col}55`}`,
                    background: isRightFlash ? THEME.emeraldDim : isWrongFlash ? THEME.roseDim : `${col}18`,
                    color: isRightFlash ? THEME.emerald : isWrongFlash ? THEME.rose : THEME.text,
                    fontSize: buckets.length === 3 ? '0.73rem' : '0.82rem',
                    fontWeight: 800, lineHeight: 1.3, textAlign: 'center',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <div style={{
          padding: '18px 14px', borderRadius: 16, textAlign: 'center',
          background: hits === items.length ? THEME.emeraldDim : 'rgba(255,255,255,0.03)',
          border: `1px solid ${hits === items.length ? 'rgba(52,211,153,0.35)' : THEME.border}`,
        }}>
          <CheckCircle2 size={24} color={hits === items.length ? THEME.emerald : THEME.amber} style={{ marginBottom: 6 }} />
          <div style={{ fontSize: '0.92rem', fontWeight: 800, color: THEME.text }}>
            Classificação concluída: {hits}/{items.length} de primeira
          </div>
        </div>
      )}
    </div>
  );
}
