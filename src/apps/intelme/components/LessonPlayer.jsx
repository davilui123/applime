import { useState, useEffect, useRef } from 'react';
import { X, Clock, Zap, CheckCircle2, XCircle, SkipForward, Trophy, ArrowRight, Flame } from 'lucide-react';
import { THEME, formatTimer } from '../lib/theme';
import { playCorrect, playWrong, playCombo, playFanfare } from '../lib/sound';
import Flashcard3D from './activities/Flashcard3D';
import QuadrixJudge from './activities/QuadrixJudge';
import MatchPairs from './activities/MatchPairs';
import ClozeExercise from './activities/ClozeExercise';
import McExercise from './activities/McExercise';
import OrderSteps from './activities/OrderSteps';
import SpotError from './activities/SpotError';
import BucketSort from './activities/BucketSort';
import AudioQuiz from './activities/AudioQuiz';

export default function LessonPlayer({
  title,
  accent = THEME.indigo,
  items = [],
  baseXp = 60,
  concursoId,
  onClose,
  onAnswerSRS,
  onFinish,
}) {
  const [index, setIndex] = useState(0);
  const [stepResult, setStepResult] = useState(null);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [stats, setStats] = useState({ questoes: 0, certas: 0, puladas: 0, bonusXp: 0 });
  const [seconds, setSeconds] = useState(0);
  const [done, setDone] = useState(false);

  const finishedRef = useRef(false);
  const current = items[index];

  // Cronômetro real de estudo ativo
  useEffect(() => {
    if (done) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [done]);

  function handleActivityResult(res) {
    setStepResult(res);

    // Alimenta fila de repetição espaçada (SRS)
    if (current?.id && onAnswerSRS) {
      onAnswerSRS(current.id, concursoId, !res.needsReview);
    }

    if (res.isQuestion) {
      const acertou = res.ok && !res.skipped;
      const nextCombo = acertou ? combo + 1 : 0;
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      const comboBonus = nextCombo >= 3 ? 10 : nextCombo === 2 ? 5 : 0;

      if (acertou) {
        if (nextCombo >= 3) playCombo();
        else playCorrect();
      } else if (!res.skipped) {
        playWrong();
      }

      setStats((prev) => ({
        questoes: prev.questoes + 1,
        certas: prev.certas + (acertou ? 1 : 0),
        puladas: prev.puladas + (res.skipped ? 1 : 0),
        bonusXp: prev.bonusXp + comboBonus,
      }));
    }
  }

  function handleNext() {
    if (index + 1 >= items.length) {
      if (!finishedRef.current) {
        finishedRef.current = true;
        playFanfare();
        const totalXp = baseXp + stats.bonusXp;
        const precisao = stats.questoes > 0 ? Math.round((stats.certas / stats.questoes) * 100) : 100;
        onFinish({
          xp: totalXp,
          questoes: stats.questoes,
          certas: stats.certas,
          segundos: Math.max(15, seconds),
          precisao,
        });
      }
      setDone(true);
      return;
    }
    setStepResult(null);
    setIndex((i) => i + 1);
  }

  if (!items.length) {
    return (
      <div style={{ padding: '40px 20px', textAlign: 'center', color: THEME.muted }}>
        <p>Nenhuma atividade disponível neste módulo.</p>
        <button onClick={onClose} style={{ marginTop: 16, padding: '10px 18px', borderRadius: 12, border: 'none', background: accent, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
          Voltar
        </button>
      </div>
    );
  }

  if (done) {
    const totalXp = baseXp + stats.bonusXp;
    const precisao = stats.questoes > 0 ? Math.round((stats.certas / stats.questoes) * 100) : 100;

    return (
      <div style={{ maxWidth: 440, margin: '0 auto', padding: '28px 18px 80px', animation: 'intelmeFadeUp 0.3s ease' }}>
        <div style={{
          background: THEME.surface, backdropFilter: 'blur(16px)',
          border: `1px solid ${accent}44`, borderRadius: 28, padding: '30px 22px',
          textAlign: 'center', boxShadow: `0 20px 50px rgba(0,0,0,0.45)`,
        }}>
          <div style={{
            width: 68, height: 68, borderRadius: 22, margin: '0 auto 16px',
            background: `linear-gradient(135deg, ${accent}, ${THEME.emeraldSolid})`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: `0 12px 30px ${accent}45`, animation: 'intelmePop 0.4s ease',
          }}>
            <Trophy size={32} color="#fff" />
          </div>

          <h2 style={{ fontSize: '1.4rem', fontWeight: 900, color: THEME.text, marginBottom: 4 }}>
            Sessão concluída
          </h2>
          <p style={{ fontSize: '0.84rem', color: THEME.muted, marginBottom: 22 }}>{title}</p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 22 }}>
            {[
              { label: 'XP ganho', value: `+${totalXp}`, color: THEME.amber },
              { label: 'Precisão', value: `${precisao}%`, color: THEME.emerald },
              { label: 'Questões', value: `${stats.questoes}`, color: THEME.sky },
              { label: 'Tempo ativo', value: formatTimer(seconds), color: accent },
            ].map((stat) => (
              <div key={stat.label} style={{
                background: 'rgba(255,255,255,0.03)', border: `1px solid ${THEME.border}`,
                borderRadius: 16, padding: '14px 10px',
              }}>
                <div style={{ fontSize: '1.35rem', fontWeight: 900, color: stat.color }}>{stat.value}</div>
                <div style={{ fontSize: '0.68rem', color: THEME.muted, textTransform: 'uppercase', letterSpacing: '0.6px', marginTop: 2 }}>
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          {bestCombo >= 2 && (
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 20,
              padding: '6px 12px', borderRadius: 99, background: THEME.amberDim,
              border: '1px solid rgba(251,191,36,0.28)', color: THEME.amber,
              fontSize: '0.76rem', fontWeight: 700,
            }}>
              <Flame size={14} /> Melhor sequência: {bestCombo} acertos seguidos
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            style={{
              width: '100%', padding: '15px', borderRadius: 16, border: 'none',
              background: `linear-gradient(135deg, ${THEME.emeraldSolid}, #059669)`,
              color: '#fff', fontSize: '0.95rem', fontWeight: 800, cursor: 'pointer',
              boxShadow: '0 8px 24px rgba(16, 185, 129, 0.35)',
            }}
          >
            Voltar às trilhas
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 440, margin: '0 auto', padding: '16px 18px 90px' }}>
      {/* Barra superior: Fechar + Progresso + Timer + Combo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <button
          type="button"
          onClick={onClose}
          aria-label="Sair da lição"
          style={{
            width: 36, height: 36, borderRadius: 12, border: `1px solid ${THEME.borderStrong}`,
            background: THEME.surface, color: THEME.muted, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}
        >
          <X size={18} />
        </button>

        {/* Barra segmentada */}
        <div style={{ display: 'flex', gap: 5, flex: 1 }}>
          {items.map((_, i) => (
            <div key={i} style={{ flex: 1, height: 6, borderRadius: 99, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
              <div style={{
                height: '100%', borderRadius: 99,
                background: i < index ? THEME.emerald : i === index ? accent : 'transparent',
                width: i <= index ? '100%' : '0%',
                transition: 'width 0.3s ease',
              }} />
            </div>
          ))}
        </div>

        <div style={{
          display: 'flex', alignItems: 'center', gap: 4, padding: '5px 9px', borderRadius: 10,
          background: THEME.surface, border: `1px solid ${THEME.border}`,
          color: THEME.textSecondary, fontSize: '0.74rem', fontWeight: 700, flexShrink: 0,
        }}>
          <Clock size={13} color={accent} />
          <span>{formatTimer(seconds)}</span>
        </div>

        {combo >= 2 && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 3, padding: '5px 8px', borderRadius: 10,
            background: THEME.amberDim, border: '1px solid rgba(251,191,36,0.3)',
            color: THEME.amber, fontSize: '0.74rem', fontWeight: 800, animation: 'intelmePop 0.25s ease',
          }}>
            <Zap size={13} /> x{combo}
          </div>
        )}
      </div>

      {/* Card principal da atividade */}
      <div style={{
        background: THEME.surface, backdropFilter: 'blur(16px)',
        borderRadius: 24, padding: '20px 18px',
        border: `1px solid ${THEME.borderStrong}`,
        boxShadow: '0 16px 40px rgba(0, 0, 0, 0.3)',
        marginBottom: 14,
      }}>
        {current.tipo === 'flashcard' && (
          <Flashcard3D key={current.id} data={current.conteudo} accent={accent} onResult={handleActivityResult} />
        )}
        {current.tipo === 'quadrix' && (
          <QuadrixJudge key={current.id} data={current.conteudo} onResult={handleActivityResult} />
        )}
        {current.tipo === 'match' && (
          <MatchPairs key={current.id} data={current.conteudo} accent={accent} onResult={handleActivityResult} />
        )}
        {current.tipo === 'cloze' && (
          <ClozeExercise key={current.id} data={current.conteudo} onResult={handleActivityResult} />
        )}
        {current.tipo === 'mc' && (
          <McExercise key={current.id} data={current.conteudo} onResult={handleActivityResult} />
        )}
        {current.tipo === 'order' && (
          <OrderSteps key={current.id} data={current.conteudo} accent={accent} onResult={handleActivityResult} />
        )}
        {current.tipo === 'spot_error' && (
          <SpotError key={current.id} data={current.conteudo} onResult={handleActivityResult} />
        )}
        {current.tipo === 'buckets' && (
          <BucketSort key={current.id} data={current.conteudo} onResult={handleActivityResult} />
        )}
        {current.tipo === 'audio_quiz' && (
          <AudioQuiz key={current.id} data={current.conteudo} accent={accent} onResult={handleActivityResult} />
        )}
      </div>

      {/* Feedback objetivo (sem persona/mascote) */}
      {stepResult && stepResult.explain && (
        <div style={{
          borderRadius: 16, padding: '14px 16px', marginBottom: 14,
          display: 'flex', gap: 11, alignItems: 'flex-start',
          background: stepResult.skipped ? THEME.amberDim : stepResult.ok ? THEME.emeraldDim : THEME.roseDim,
          border: `1px solid ${
            stepResult.skipped
              ? 'rgba(251,191,36,0.32)'
              : stepResult.ok
                ? 'rgba(52,211,153,0.32)'
                : 'rgba(251,113,133,0.32)'
          }`,
          animation: 'intelmeFadeUp 0.2s ease',
        }}>
          {stepResult.skipped ? (
            <SkipForward size={19} color={THEME.amber} style={{ flexShrink: 0, marginTop: 2 }} />
          ) : stepResult.ok ? (
            <CheckCircle2 size={19} color={THEME.emerald} style={{ flexShrink: 0, marginTop: 2 }} />
          ) : (
            <XCircle size={19} color={THEME.rose} style={{ flexShrink: 0, marginTop: 2 }} />
          )}
          <div>
            <div style={{
              fontSize: '0.84rem', fontWeight: 800, marginBottom: 3,
              color: stepResult.skipped ? THEME.amber : stepResult.ok ? THEME.emerald : THEME.rose,
            }}>
              {stepResult.skipped
                ? 'Item pulado (0 pt) · Enviado para revisão'
                : stepResult.ok
                  ? 'Correto'
                  : 'Incorreto · Enviado para revisão espaçada'}
            </div>
            <div style={{ fontSize: '0.8rem', color: THEME.textSecondary, lineHeight: 1.5 }}>
              {stepResult.explain}
            </div>
          </div>
        </div>
      )}

      {/* Botão continuar */}
      <button
        type="button"
        disabled={!stepResult}
        onClick={handleNext}
        style={{
          width: '100%', padding: '15px', borderRadius: 16, border: 'none',
          background: stepResult ? `linear-gradient(135deg, ${accent}, ${THEME.indigoSolid})` : 'rgba(255,255,255,0.06)',
          color: stepResult ? '#fff' : THEME.hint,
          fontSize: '0.94rem', fontWeight: 800,
          cursor: stepResult ? 'pointer' : 'not-allowed',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          boxShadow: stepResult ? `0 8px 24px ${accent}38` : 'none',
          transition: 'all 0.2s ease',
        }}
      >
        <span>{index + 1 >= items.length ? 'Finalizar sessão' : 'Continuar'}</span>
        <ArrowRight size={17} />
      </button>
    </div>
  );
}
