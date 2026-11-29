import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Zap, Timer, Check, Trophy, Flame, SkipForward, Hand } from 'lucide-react';
import { THEME } from '../lib/theme';
import { playCorrect, playWrong, playCombo, playFanfare, playFlip } from '../lib/sound';

const INITIAL_SECONDS = 45;
const SWIPE_THRESHOLD = 68;

export default function SpeedSprint({ items = [], concursoId, onAnswerSRS, onFinish, onClose }) {
  const [timeLeft, setTimeLeft] = useState(INITIAL_SECONDS);
  const [elapsed, setElapsed] = useState(0);
  const [idx, setIdx] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [skips, setSkips] = useState(0);
  const [xp, setXp] = useState(0);
  const [flash, setFlash] = useState(null); // 'ok' | 'err' | 'skip' | null
  const [bonusBadge, setBonusBadge] = useState(false);
  const [finished, setFinished] = useState(false);

  // Estado de drag/swipe estilo Tinder
  const [drag, setDrag] = useState({ x: 0, y: 0, dragging: false });
  const [flyOut, setFlyOut] = useState(null); // { x, y, rot } | null
  const pointerStartRef = useRef(null);
  const savedRef = useRef(false);

  const current = items[idx % Math.max(1, items.length)];

  useEffect(() => {
    if (finished) return;
    const id = setInterval(() => {
      setElapsed((e) => e + 1);
      setTimeLeft((t) => {
        if (t <= 1) {
          setFinished(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [finished]);

  useEffect(() => {
    if (!finished || savedRef.current) return;
    savedRef.current = true;
    playFanfare();
    const totalXp = Math.max(15, xp);
    onFinish({
      xp: totalXp,
      questoes: hits + misses,
      certas: hits,
      segundos: Math.max(10, elapsed),
    });
  }, [finished, xp, hits, misses, elapsed, onFinish]);

  const handleAnswer = useCallback((val) => {
    if (finished || flash || !current) return;

    if (val === 'skip') {
      playFlip();
      setSkips((s) => s + 1);
      setFlash('skip');
      setFlyOut({ x: 0, y: -320, rot: 0 });
      if (onAnswerSRS) onAnswerSRS(current.id, concursoId, false);
    } else {
      const ok = val === Boolean(current.conteudo.answer);
      if (onAnswerSRS) onAnswerSRS(current.id, concursoId, ok);

      setFlyOut({ x: val ? 340 : -340, y: 20, rot: val ? 18 : -18 });

      if (ok) {
        const nextCombo = combo + 1;
        const mult = nextCombo >= 6 ? 3 : nextCombo >= 3 ? 2 : 1;
        setCombo(nextCombo);
        setBestCombo((b) => Math.max(b, nextCombo));
        setHits((h) => h + 1);
        setXp((x) => x + 10 * mult);
        setFlash('ok');

        if (nextCombo % 3 === 0) {
          playCombo();
          setTimeLeft((t) => Math.min(60, t + 3));
          setBonusBadge(true);
          setTimeout(() => setBonusBadge(false), 750);
        } else {
          playCorrect();
        }
      } else {
        playWrong();
        setCombo(0);
        setMisses((m) => m + 1);
        setFlash('err');
      }
    }

    setDrag({ x: 0, y: 0, dragging: false });

    setTimeout(() => {
      setFlash(null);
      setFlyOut(null);
      if (idx + 1 >= items.length) {
        setFinished(true);
      } else {
        setIdx((i) => i + 1);
      }
    }, 300);
  }, [finished, flash, current, onAnswerSRS, concursoId, combo, idx, items.length]);

  // Suporte a setas no teclado (desktop)
  useEffect(() => {
    if (finished) return;
    const onKeyDown = (e) => {
      if (e.key === 'ArrowRight') handleAnswer(true);
      else if (e.key === 'ArrowLeft') handleAnswer(false);
      else if (e.key === 'ArrowUp') handleAnswer('skip');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finished, handleAnswer]);

  function onPointerDown(e) {
    if (finished || flash) return;
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDrag({ x: 0, y: 0, dragging: true });
  }

  function onPointerMove(e) {
    if (!pointerStartRef.current || finished || flash) return;
    const dx = e.clientX - pointerStartRef.current.x;
    const dy = e.clientY - pointerStartRef.current.y;
    setDrag({ x: dx, y: dy, dragging: true });
  }

  function onPointerUp() {
    if (!pointerStartRef.current) return;
    const { x, y } = drag;
    pointerStartRef.current = null;

    if (x > SWIPE_THRESHOLD) {
      handleAnswer(true);
    } else if (x < -SWIPE_THRESHOLD) {
      handleAnswer(false);
    } else if (y < -SWIPE_THRESHOLD) {
      handleAnswer('skip');
    } else {
      setDrag({ x: 0, y: 0, dragging: false });
    }
  }

  if (finished) {
    const total = hits + misses;
    const acc = total > 0 ? Math.round((hits / total) * 100) : 0;
    return (
      <div style={{ maxWidth: 440, margin: '0 auto', padding: '28px 18px 80px', animation: 'intelmeFadeUp 0.25s ease' }}>
        <div style={{
          background: THEME.surface, backdropFilter: 'blur(16px)',
          border: '1px solid rgba(251, 191, 36, 0.38)', borderRadius: 28, padding: '28px 20px',
          textAlign: 'center', boxShadow: '0 20px 50px rgba(0,0,0,0.45)',
        }}>
          <div style={{
            width: 66, height: 66, borderRadius: 20, margin: '0 auto 14px',
            background: `linear-gradient(135deg, ${THEME.amber}, #F97316)`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 10px 28px rgba(251,191,36,0.35)', animation: 'intelmePop 0.35s ease',
          }}>
            <Trophy size={30} color="#090D16" />
          </div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 900, color: THEME.text, marginBottom: 4 }}>
            Swipe Sprint finalizado
          </h2>
          <p style={{ fontSize: '0.8rem', color: THEME.muted, marginBottom: 20 }}>
            {skips > 0 ? `${skips} pulados estrategicamente · ` : ''}Ritmo rápido no padrão Quadrix
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 20 }}>
            {[
              { label: 'XP ganho', val: `+${Math.max(15, xp)}`, color: THEME.amber },
              { label: 'Acertos', val: `${hits}/${total}`, color: THEME.emerald },
              { label: 'Precisão', val: `${acc}%`, color: THEME.sky },
              { label: 'Melhor combo', val: `x${bestCombo}`, color: THEME.pink },
            ].map((s) => (
              <div key={s.label} style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${THEME.border}`, borderRadius: 14, padding: '12px' }}>
                <div style={{ fontSize: '1.3rem', fontWeight: 900, color: s.color }}>{s.val}</div>
                <div style={{ fontSize: '0.68rem', color: THEME.muted, textTransform: 'uppercase' }}>{s.label}</div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              width: '100%', padding: '15px', borderRadius: 16, border: 'none',
              background: `linear-gradient(135deg, ${THEME.emeraldSolid}, #059669)`,
              color: '#fff', fontSize: '0.94rem', fontWeight: 800, cursor: 'pointer',
            }}
          >
            Voltar
          </button>
        </div>
      </div>
    );
  }

  const mult = combo >= 6 ? 3 : combo >= 3 ? 2 : 1;
  const pctTime = Math.min(100, Math.round((timeLeft / INITIAL_SECONDS) * 100));
  const urgent = timeLeft <= 10;

  // Intenção de swipe ao arrastar
  const dragIntent =
    drag.x > 35 ? 'right' : drag.x < -35 ? 'left' : drag.y < -35 ? 'up' : null;
  const tx = flyOut ? flyOut.x : drag.x;
  const ty = flyOut ? flyOut.y : drag.y * 0.65;
  const rot = flyOut ? flyOut.rot : drag.x * 0.06;

  return (
    <div style={{ maxWidth: 440, margin: '0 auto', padding: '16px 18px 80px', overflow: 'hidden' }}>
      {/* Topbar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <button
          type="button"
          onClick={onClose}
          style={{
            width: 36, height: 36, borderRadius: 12, border: `1px solid ${THEME.borderStrong}`,
            background: THEME.surface, color: THEME.muted, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <X size={18} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {bonusBadge && (
            <span style={{
              padding: '4px 9px', borderRadius: 99, background: THEME.emeraldDim,
              color: THEME.emerald, fontSize: '0.72rem', fontWeight: 900, animation: 'intelmePop 0.25s ease',
            }}>
              +3s!
            </span>
          )}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 99,
            background: urgent ? THEME.roseDim : THEME.amberDim,
            border: `1px solid ${urgent ? 'rgba(251,113,133,0.4)' : 'rgba(251,191,36,0.35)'}`,
            color: urgent ? THEME.rose : THEME.amber, fontSize: '0.88rem', fontWeight: 900,
          }}>
            <Timer size={15} /> {timeLeft}s
          </div>
        </div>

        <div style={{
          display: 'flex', alignItems: 'center', gap: 4, padding: '6px 10px', borderRadius: 99,
          background: 'rgba(129, 140, 248, 0.16)', border: '1px solid rgba(129, 140, 248, 0.35)',
          color: THEME.indigo, fontSize: '0.78rem', fontWeight: 900,
        }}>
          <Zap size={13} /> +{xp}
        </div>
      </div>

      {/* Barra de tempo */}
      <div style={{ height: 6, borderRadius: 99, background: 'rgba(255,255,255,0.08)', overflow: 'hidden', marginBottom: 14 }}>
        <div style={{
          height: '100%', width: `${pctTime}%`, borderRadius: 99,
          background: urgent ? THEME.rose : `linear-gradient(90deg, ${THEME.amber}, ${THEME.emerald})`,
          transition: 'width 0.9s linear',
        }} />
      </div>

      {/* Legenda de gestos */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
        fontSize: '0.68rem', color: THEME.hint, marginBottom: 12, fontWeight: 700,
      }}>
        <Hand size={12} />
        <span>← Errado</span>
        <span>·</span>
        <span>↑ Pular</span>
        <span>·</span>
        <span>Certo →</span>
      </div>

      {/* Card arrastável (Swipe Tinder) */}
      <div style={{ position: 'relative', minHeight: 246, marginBottom: 16 }}>
        {/* Card fantasma de fundo (profundidade de baralho) */}
        <div style={{
          position: 'absolute', inset: '10px 10px -6px 10px', borderRadius: 24,
          background: 'rgba(17, 24, 39, 0.45)', border: `1px solid ${THEME.border}`,
          pointerEvents: 'none',
        }} />

        <div
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          style={{
            position: 'relative',
            touchAction: 'none',
            userSelect: 'none',
            cursor: drag.dragging ? 'grabbing' : 'grab',
            transform: `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg)`,
            opacity: flyOut ? 0 : 1,
            transition: drag.dragging ? 'none' : 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.24s ease',
            background:
              flash === 'ok' || dragIntent === 'right'
                ? 'linear-gradient(155deg, rgba(16,185,129,0.22), rgba(17,24,39,0.95))'
                : flash === 'err' || dragIntent === 'left'
                  ? 'linear-gradient(155deg, rgba(251,113,133,0.22), rgba(17,24,39,0.95))'
                  : flash === 'skip' || dragIntent === 'up'
                    ? 'linear-gradient(155deg, rgba(251,191,36,0.2), rgba(17,24,39,0.95))'
                    : 'linear-gradient(155deg, rgba(30,41,59,0.92), rgba(15,23,42,0.96))',
            backdropFilter: 'blur(16px)',
            border: `1.5px solid ${
              flash === 'ok' || dragIntent === 'right'
                ? THEME.emerald
                : flash === 'err' || dragIntent === 'left'
                  ? THEME.rose
                  : flash === 'skip' || dragIntent === 'up'
                    ? THEME.amber
                    : THEME.borderStrong
            }`,
            borderRadius: 24,
            padding: '22px 20px',
            minHeight: 240,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxShadow: '0 18px 40px rgba(0,0,0,0.38)',
          }}
        >
          {/* Carimbo visual estilo Tinder */}
          {dragIntent && (
            <div style={{
              position: 'absolute', top: 16, right: dragIntent === 'left' ? 16 : undefined, left: dragIntent === 'right' ? 16 : undefined,
              ...(dragIntent === 'up' ? { left: '50%', transform: 'translateX(-50%)' } : {}),
              padding: '4px 12px', borderRadius: 10, fontWeight: 900, fontSize: '0.78rem', letterSpacing: '1px',
              border: `2px solid ${dragIntent === 'right' ? THEME.emerald : dragIntent === 'left' ? THEME.rose : THEME.amber}`,
              color: dragIntent === 'right' ? THEME.emerald : dragIntent === 'left' ? THEME.rose : THEME.amber,
              background: 'rgba(9,13,22,0.82)',
            }}>
              {dragIntent === 'right' ? 'CERTO' : dragIntent === 'left' ? 'ERRADO' : 'PULAR (0 PT)'}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.68rem', fontWeight: 800, color: THEME.amber, textTransform: 'uppercase', letterSpacing: '0.9px' }}>
              Swipe Sprint · {current?.conteudo?.source || 'COREN'}
            </span>
            {combo >= 2 && (
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 9px', borderRadius: 99,
                background: THEME.amberDim, color: THEME.amber, fontSize: '0.72rem', fontWeight: 900,
              }}>
                <Flame size={12} /> {combo} · x{mult} XP
              </span>
            )}
          </div>

          <div style={{ fontSize: '1.02rem', fontWeight: 700, color: THEME.text, lineHeight: 1.5, margin: '18px 0' }}>
            {current?.conteudo?.statement}
          </div>

          <div style={{ fontSize: '0.7rem', color: THEME.hint }}>
            Arraste o card ou toque abaixo · 3 acertos seguidos = <strong>+3s</strong>
          </div>
        </div>
      </div>

      {/* Botões rápidos (Errado · Pular · Certo) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 0.72fr 1fr', gap: 10 }}>
        <button
          type="button"
          onClick={() => handleAnswer(false)}
          style={{
            padding: '16px 8px', borderRadius: 18,
            border: '2px solid rgba(251,113,133,0.45)', background: THEME.roseDim,
            color: THEME.rose, fontSize: '0.9rem', fontWeight: 900, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          }}
        >
          <X size={18} strokeWidth={3} /> ERRADO
        </button>

        <button
          type="button"
          onClick={() => handleAnswer('skip')}
          style={{
            padding: '16px 6px', borderRadius: 18,
            border: '1.5px solid rgba(251,191,36,0.35)', background: THEME.amberDim,
            color: THEME.amber, fontSize: '0.78rem', fontWeight: 800, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
          }}
        >
          <SkipForward size={15} /> Pular
        </button>

        <button
          type="button"
          onClick={() => handleAnswer(true)}
          style={{
            padding: '16px 8px', borderRadius: 18,
            border: '2px solid rgba(52,211,153,0.45)', background: THEME.emeraldDim,
            color: THEME.emerald, fontSize: '0.9rem', fontWeight: 900, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          }}
        >
          <Check size={18} strokeWidth={3} /> CERTO
        </button>
      </div>
    </div>
  );
}
