import { useState, useEffect, useRef } from 'react';
import { X, Zap, Timer, Check, Trophy, Flame } from 'lucide-react';
import { THEME } from '../lib/theme';
import { playCorrect, playWrong, playCombo, playFanfare } from '../lib/sound';

const INITIAL_SECONDS = 45;

export default function SpeedSprint({ items = [], concursoId, onAnswerSRS, onFinish, onClose }) {
  const [timeLeft, setTimeLeft] = useState(INITIAL_SECONDS);
  const [elapsed, setElapsed] = useState(0);
  const [idx, setIdx] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [xp, setXp] = useState(0);
  const [flash, setFlash] = useState(null); // 'ok' | 'err' | null
  const [bonusBadge, setBonusBadge] = useState(false);
  const [finished, setFinished] = useState(false);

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

  function handleAnswer(val) {
    if (finished || flash || !current) return;
    const ok = val === Boolean(current.conteudo.answer);

    if (onAnswerSRS) onAnswerSRS(current.id, concursoId, ok);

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

    setTimeout(() => {
      setFlash(null);
      if (idx + 1 >= items.length) {
        setFinished(true);
      } else {
        setIdx((i) => i + 1);
      }
    }, 360);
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
            Speed Sprint finalizado
          </h2>
          <p style={{ fontSize: '0.8rem', color: THEME.muted, marginBottom: 20 }}>
            Reflexo rápido no padrão Certo/Errado da Quadrix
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

  return (
    <div style={{ maxWidth: 440, margin: '0 auto', padding: '16px 18px 80px' }}>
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
      <div style={{ height: 6, borderRadius: 99, background: 'rgba(255,255,255,0.08)', overflow: 'hidden', marginBottom: 16 }}>
        <div style={{
          height: '100%', width: `${pctTime}%`, borderRadius: 99,
          background: urgent ? THEME.rose : `linear-gradient(90deg, ${THEME.amber}, ${THEME.emerald})`,
          transition: 'width 0.9s linear',
        }} />
      </div>

      {/* Card rápido */}
      <div style={{
        background: flash === 'ok' ? THEME.emeraldDim : flash === 'err' ? THEME.roseDim : THEME.surface,
        backdropFilter: 'blur(16px)',
        border: `1.5px solid ${flash === 'ok' ? THEME.emerald : flash === 'err' ? THEME.rose : THEME.borderStrong}`,
        borderRadius: 24, padding: '24px 20px', marginBottom: 16, minHeight: 220,
        display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        transition: 'all 0.16s ease',
        animation: flash === 'err' ? 'intelmeShake 0.3s ease' : undefined,
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.68rem', fontWeight: 800, color: THEME.amber, textTransform: 'uppercase', letterSpacing: '0.9px' }}>
            Speed Sprint · {current?.conteudo?.source || 'COREN'}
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
          A cada 3 acertos seguidos você ganha <strong>+3s</strong> e multiplicador de XP.
        </div>
      </div>

      {/* Botões grandes e rápidos */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <button
          type="button"
          onClick={() => handleAnswer(true)}
          style={{
            padding: '18px 12px', borderRadius: 18,
            border: '2px solid rgba(52,211,153,0.45)', background: THEME.emeraldDim,
            color: THEME.emerald, fontSize: '1rem', fontWeight: 900, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          }}
        >
          <Check size={20} strokeWidth={3} /> CERTO
        </button>

        <button
          type="button"
          onClick={() => handleAnswer(false)}
          style={{
            padding: '18px 12px', borderRadius: 18,
            border: '2px solid rgba(251,113,133,0.45)', background: THEME.roseDim,
            color: THEME.rose, fontSize: '1rem', fontWeight: 900, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          }}
        >
          <X size={20} strokeWidth={3} /> ERRADO
        </button>
      </div>
    </div>
  );
}
