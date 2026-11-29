import { useState, useEffect } from 'react';
import { Clock, Check, X, SkipForward, ShieldCheck, ArrowRight, RotateCcw } from 'lucide-react';
import { THEME, formatTimer } from '../lib/theme';
import { playFanfare } from '../lib/sound';

export default function SimuladoRunner({ concurso, quadrixItems = [], disciplinas = [], onComplete, onCancel, onErrorSRS }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // { atividadeId: true | false | 'skip' }
  const [seconds, setSeconds] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (finished) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [finished]);

  const current = quadrixItems[index];

  function handleMark(val) {
    setAnswers((prev) => ({ ...prev, [current.id]: val }));
  }

  function handleFinishExam() {
    let acertos = 0;
    let erros = 0;
    let brancos = 0;
    const porBloco = { basicos: 0, complementares: 0, especificos: 0 };

    quadrixItems.forEach((item) => {
      const resp = answers[item.id];
      const disc = disciplinas.find((d) => d.id === item.disciplina_id);
      const bloco = disc?.bloco || 'especificos';

      if (resp === undefined || resp === 'skip') {
        brancos += 1;
      } else if (resp === Boolean(item.conteudo.answer)) {
        acertos += 1;
        porBloco[bloco] = (porBloco[bloco] || 0) + 1;
      } else {
        erros += 1;
        porBloco[bloco] = (porBloco[bloco] || 0) - 1;
        if (onErrorSRS) onErrorSRS(item.id, concurso.id, false);
      }
    });

    const pontuacaoLiquida = acertos - erros;
    playFanfare();
    setFinished(true);
    onComplete({
      concursoId: concurso.id,
      totalItens: quadrixItems.length,
      acertos,
      erros,
      brancos,
      pontuacaoLiquida,
      segundosGastos: Math.max(10, seconds),
      detalhes: { porBloco },
    });
  }

  if (finished) {
    let acertos = 0;
    let erros = 0;
    let brancos = 0;
    const porBloco = { basicos: 0, complementares: 0, especificos: 0 };
    quadrixItems.forEach((item) => {
      const resp = answers[item.id];
      const disc = disciplinas.find((d) => d.id === item.disciplina_id);
      const bloco = disc?.bloco || 'especificos';
      if (resp === undefined || resp === 'skip') brancos += 1;
      else if (resp === Boolean(item.conteudo.answer)) { acertos += 1; porBloco[bloco] += 1; }
      else { erros += 1; porBloco[bloco] -= 1; }
    });
    const liquida = acertos - erros;
    const aproveitamento = quadrixItems.length ? Math.round((Math.max(0, liquida) / quadrixItems.length) * 100) : 0;

    return (
      <div style={{ maxWidth: 440, margin: '0 auto', padding: '20px 18px 80px', animation: 'intelmeFadeUp 0.25s ease' }}>
        <div style={{
          background: THEME.surface, backdropFilter: 'blur(16px)',
          border: `1px solid ${THEME.borderStrong}`, borderRadius: 24, padding: '24px 20px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <ShieldCheck size={24} color={THEME.emerald} />
            <div>
              <div style={{ fontSize: '0.68rem', color: THEME.muted, textTransform: 'uppercase', fontWeight: 700 }}>
                Resultado · Padrão Quadrix (+1 / -1)
              </div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 900, color: THEME.text }}>{concurso.nome}</h2>
            </div>
          </div>

          <div style={{
            textAlign: 'center', padding: '18px', borderRadius: 18, marginBottom: 16,
            background: liquida > 0 ? THEME.emeraldDim : THEME.roseDim,
            border: `1px solid ${liquida > 0 ? 'rgba(52,211,153,0.3)' : 'rgba(251,113,133,0.3)'}`,
          }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: THEME.muted, textTransform: 'uppercase' }}>Nota Líquida</div>
            <div style={{ fontSize: '2.2rem', fontWeight: 900, color: liquida > 0 ? THEME.emerald : THEME.rose }}>
              {liquida > 0 ? `+${liquida}` : liquida} <span style={{ fontSize: '0.95rem', color: THEME.muted }}>/ {quadrixItems.length}</span>
            </div>
            <div style={{ fontSize: '0.76rem', color: THEME.textSecondary, marginTop: 2 }}>
              Aproveitamento líquido: {aproveitamento}% · Tempo: {formatTimer(seconds)}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 14 }}>
            {[
              { label: 'Certas', val: acertos, color: THEME.emerald },
              { label: 'Erradas', val: erros, color: THEME.rose },
              { label: 'Branco', val: brancos, color: THEME.amber },
            ].map((s) => (
              <div key={s.label} style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${THEME.border}`, borderRadius: 14, padding: '10px', textAlign: 'center' }}>
                <div style={{ fontSize: '1.2rem', fontWeight: 900, color: s.color }}>{s.val}</div>
                <div style={{ fontSize: '0.68rem', color: THEME.muted }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Desempenho líquido por bloco do edital */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 16 }}>
            {[
              { key: 'basicos', label: 'Básicos' },
              { key: 'complementares', label: 'Complem.' },
              { key: 'especificos', label: 'Específicos' },
            ].map((b) => {
              const v = porBloco[b.key] || 0;
              return (
                <div key={b.key} style={{ background: 'rgba(255,255,255,0.02)', border: `1px solid ${THEME.border}`, borderRadius: 12, padding: '8px 6px', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.64rem', color: THEME.muted, textTransform: 'uppercase' }}>{b.label}</div>
                  <div style={{ fontSize: '0.92rem', fontWeight: 900, color: v > 0 ? THEME.emerald : v < 0 ? THEME.rose : THEME.textSecondary }}>
                    {v > 0 ? `+${v}` : v}
                  </div>
                </div>
              );
            })}
          </div>

          {erros > 0 && (
            <p style={{ fontSize: '0.78rem', color: THEME.textSecondary, marginBottom: 16, lineHeight: 1.45 }}>
              Os <strong>{erros} itens errados</strong> foram enviados automaticamente para sua fila de <strong>Revisão (SRS)</strong>.
            </p>
          )}

          {/* Gabarito comentado */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 260, overflowY: 'auto', marginBottom: 18 }}>
            {quadrixItems.map((item, idx) => {
              const resp = answers[item.id];
              const isSkip = resp === undefined || resp === 'skip';
              const isRight = !isSkip && resp === Boolean(item.conteudo.answer);
              return (
                <div key={item.id} style={{
                  padding: '10px 12px', borderRadius: 12,
                  background: 'rgba(255,255,255,0.025)', border: `1px solid ${THEME.border}`,
                  fontSize: '0.76rem',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontWeight: 800, color: THEME.text }}>Item {idx + 1} · Gabarito: {item.conteudo.answer ? 'CERTO' : 'ERRADO'}</span>
                    <span style={{ fontWeight: 800, color: isSkip ? THEME.amber : isRight ? THEME.emerald : THEME.rose }}>
                      {isSkip ? '0' : isRight ? '+1' : '-1'}
                    </span>
                  </div>
                  <div style={{ color: THEME.muted, lineHeight: 1.4 }}>{item.conteudo.explain}</div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onCancel}
            style={{
              width: '100%', padding: '14px', borderRadius: 14, border: 'none',
              background: THEME.indigoSolid, color: '#fff', fontWeight: 800, fontSize: '0.9rem', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            }}
          >
            <RotateCcw size={16} /> Voltar ao painel
          </button>
        </div>
      </div>
    );
  }

  const currentAns = answers[current.id];

  return (
    <div style={{ maxWidth: 440, margin: '0 auto', padding: '16px 18px 90px' }}>
      {/* Header do Simulado */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <button
          type="button"
          onClick={onCancel}
          style={{ padding: '7px 12px', borderRadius: 10, border: `1px solid ${THEME.border}`, background: THEME.surface, color: THEME.muted, fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}
        >
          Encerrar
        </button>
        <div style={{ fontSize: '0.8rem', fontWeight: 800, color: THEME.text }}>
          Item {index + 1} / {quadrixItems.length}
        </div>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 5, padding: '6px 10px', borderRadius: 10,
          background: THEME.surface, border: `1px solid ${THEME.border}`, color: THEME.amber, fontSize: '0.76rem', fontWeight: 800,
        }}>
          <Clock size={13} /> {formatTimer(seconds)}
        </div>
      </div>

      {/* Card da questão */}
      <div style={{
        background: THEME.surface, backdropFilter: 'blur(16px)',
        border: `1px solid ${THEME.borderStrong}`, borderRadius: 22, padding: '20px 18px', marginBottom: 14,
      }}>
        <div style={{ fontSize: '0.68rem', fontWeight: 700, color: THEME.sky, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 8 }}>
          Simulado Quadrix · {current.conteudo.source || concurso.nome}
        </div>
        {current.conteudo.command && (
          <p style={{ fontSize: '0.78rem', color: THEME.muted, marginBottom: 10, lineHeight: 1.4 }}>{current.conteudo.command}</p>
        )}
        <div style={{ fontSize: '0.98rem', fontWeight: 700, color: THEME.text, lineHeight: 1.55, marginBottom: 18 }}>
          {current.conteudo.statement}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
          {[
            { val: true, label: 'Certo', icon: Check, color: THEME.emerald, bg: THEME.emeraldDim },
            { val: false, label: 'Errado', icon: X, color: THEME.rose, bg: THEME.roseDim },
            { val: 'skip', label: 'Branco', icon: SkipForward, color: THEME.amber, bg: THEME.amberDim },
          ].map((opt) => {
            const Icon = opt.icon;
            const active = currentAns === opt.val;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => handleMark(opt.val)}
                style={{
                  padding: '13px 8px', borderRadius: 14, cursor: 'pointer',
                  border: `1.5px solid ${active ? opt.color : THEME.borderStrong}`,
                  background: active ? opt.bg : 'rgba(255,255,255,0.03)',
                  color: active ? opt.color : THEME.textSecondary,
                  fontSize: '0.82rem', fontWeight: 800,
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                }}
              >
                <Icon size={17} />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Navegação */}
      <div style={{ display: 'flex', gap: 10 }}>
        {index > 0 && (
          <button
            type="button"
            onClick={() => setIndex((i) => i - 1)}
            style={{
              flex: 1, padding: '14px', borderRadius: 14, border: `1px solid ${THEME.borderStrong}`,
              background: THEME.surface, color: THEME.textSecondary, fontWeight: 700, cursor: 'pointer',
            }}
          >
            Anterior
          </button>
        )}
        {index + 1 < quadrixItems.length ? (
          <button
            type="button"
            onClick={() => setIndex((i) => i + 1)}
            style={{
              flex: 2, padding: '14px', borderRadius: 14, border: 'none',
              background: THEME.indigoSolid, color: '#fff', fontWeight: 800, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            }}
          >
            <span>Próximo item</span> <ArrowRight size={16} />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleFinishExam}
            style={{
              flex: 2, padding: '14px', borderRadius: 14, border: 'none',
              background: `linear-gradient(135deg, ${THEME.emeraldSolid}, #059669)`,
              color: '#fff', fontWeight: 800, cursor: 'pointer',
            }}
          >
            Finalizar e corrigir
          </button>
        )}
      </div>
    </div>
  );
}
