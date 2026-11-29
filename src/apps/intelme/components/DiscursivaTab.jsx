import { useState, useEffect } from 'react';
import {
  FileText, Sparkles, ChevronDown, ChevronUp, Clock, CheckCircle2,
  AlertTriangle, BookOpen, ArrowLeft, Award, SlidersHorizontal,
} from 'lucide-react';
import { supabase } from '../../../lib/supabaseClient';
import { THEME, formatTimer } from '../lib/theme';
import { playFanfare } from '../lib/sound';

function estimateLines(text) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const paragraphs = trimmed.split(/\n+/).filter((p) => p.trim().length > 0);
  return paragraphs.reduce((acc, p) => {
    const words = p.trim().split(/\s+/).length;
    return acc + Math.max(1, Math.ceil(words / 11.5));
  }, 0);
}

function calcQuadrixScore(cac, ot, dlp) {
  return Math.round((((cac * 7) + (ot * 1.5) + (dlp * 1.5)) / 0.3) * 100) / 100;
}

export default function DiscursivaTab({ concurso, discursivas = [], redacoes = [], onSaveRedacao }) {
  const [showGuide, setShowGuide] = useState(false);
  const [selected, setSelected] = useState(null);
  const [texto, setTexto] = useState('');
  const [showSkeleton, setShowSkeleton] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const [grading, setGrading] = useState(false);
  const [gradeError, setGradeError] = useState('');
  const [needsKeyHint, setNeedsKeyHint] = useState(false);
  const [result, setResult] = useState(null);

  // Modo autoavaliação guiada
  const [selfMode, setSelfMode] = useState(false);
  const [selfCac, setSelfCac] = useState(2);
  const [selfOt, setSelfOt] = useState(2);
  const [selfDlp, setSelfDlp] = useState(2);

  useEffect(() => {
    if (!selected || result) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [selected, result]);

  const linhas = estimateLines(texto);
  const words = texto.trim() ? texto.trim().split(/\s+/).length : 0;
  const lineStatus = linhas === 0 ? 'empty' : linhas < 20 ? 'short' : linhas <= 30 ? 'ok' : 'long';

  function openCase(item) {
    setSelected(item);
    setTexto('');
    setSeconds(0);
    setResult(null);
    setGradeError('');
    setNeedsKeyHint(false);
    setSelfMode(false);
    setShowSkeleton(true);
  }

  async function handleGradeAI() {
    if (words < 30) {
      setGradeError('Escreva pelo menos ~30 palavras antes de enviar para correção.');
      return;
    }
    setGrading(true);
    setGradeError('');
    setNeedsKeyHint(false);

    try {
      const { data: sess } = await supabase.auth.getSession();
      const token = sess?.session?.access_token;
      const resp = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/intelme-grade-essay`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            titulo: selected.titulo,
            enunciado: selected.enunciado,
            comandos: selected.comandos,
            padrao_resposta: selected.padrao_resposta,
            texto,
            linhas_estimadas: linhas,
          }),
        }
      );

      const json = await resp.json();
      if (!resp.ok) throw new Error(json?.error || 'Falha ao chamar correção por IA');

      if (json.configured === false) {
        setNeedsKeyHint(true);
        setSelfMode(true);
        return;
      }

      playFanfare();
      setResult(json);
      await onSaveRedacao({
        discursivaId: selected.id,
        concursoId: concurso.id,
        texto,
        linhasEstimadas: linhas,
        notaCac: json.nota_cac,
        notaOt: json.nota_ot,
        notaDlp: json.nota_dlp,
        notaFinal: json.nota_final,
        modoCorrecao: 'ia',
        feedback: json.feedback,
        segundos: Math.max(30, seconds),
      });
    } catch (err) {
      setGradeError(err?.message || 'Erro ao corrigir com IA');
    } finally {
      setGrading(false);
    }
  }

  async function handleSaveSelfGrade() {
    const notaFinal = calcQuadrixScore(selfCac, selfOt, selfDlp);
    const resObj = {
      nota_cac: selfCac,
      nota_ot: selfOt,
      nota_dlp: selfDlp,
      nota_final: notaFinal,
      aprovado: notaFinal >= 50,
      feedback: {
        resumo: 'Autoavaliação salva com base no Padrão de Resposta Oficial do COREN-SP.',
        pontos_fortes: [],
        lacunas_comando: [],
        correcoes_portugues: [],
        dica_ouro: 'Compare seus argumentos com o padrão de resposta acima e garanta 20 a 30 linhas em prosa dissertativa.',
      },
    };
    playFanfare();
    setResult(resObj);
    await onSaveRedacao({
      discursivaId: selected.id,
      concursoId: concurso.id,
      texto: texto || '(Treino de autoavaliação)',
      linhasEstimadas: linhas,
      notaCac: selfCac,
      notaOt: selfOt,
      notaDlp: selfDlp,
      notaFinal,
      modoCorrecao: 'autoavaliacao',
      feedback: resObj.feedback,
      segundos: Math.max(30, seconds),
    });
  }

  // ── TELA DE ESCRITA / CORREÇÃO DO ESTUDO DE CASO ──
  if (selected) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, animation: 'intelmeFadeUp 0.25s ease' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <button
            type="button"
            onClick={() => setSelected(null)}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 12px', borderRadius: 11,
              background: THEME.surface, border: `1px solid ${THEME.borderStrong}`, color: THEME.textSecondary,
              fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer',
            }}
          >
            <ArrowLeft size={14} /> Temas
          </button>

          <div style={{
            display: 'flex', alignItems: 'center', gap: 5, padding: '6px 10px', borderRadius: 10,
            background: THEME.surface, border: `1px solid ${THEME.border}`, color: THEME.amber,
            fontSize: '0.76rem', fontWeight: 800,
          }}>
            <Clock size={13} /> {formatTimer(seconds)}
          </div>
        </div>

        {/* Enunciado + Comandos */}
        <div style={{
          background: THEME.surface, backdropFilter: 'blur(14px)',
          border: `1px solid ${THEME.borderStrong}`, borderRadius: 20, padding: '16px',
        }}>
          <div style={{ fontSize: '0.66rem', fontWeight: 800, color: THEME.indigo, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 4 }}>
            Estudo de Caso · {selected.tema}
          </div>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 900, color: THEME.text, marginBottom: 10 }}>
            {selected.titulo}
          </h3>
          <p style={{ fontSize: '0.82rem', color: THEME.textSecondary, lineHeight: 1.55, marginBottom: 12 }}>
            {selected.enunciado}
          </p>

          <div style={{ fontSize: '0.72rem', fontWeight: 800, color: THEME.amber, marginBottom: 6 }}>
            Atenda obrigatoriamente a todos os comandos (CAC = 70% da nota):
          </div>
          <ol style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 5 }}>
            {(selected.comandos || []).map((c, i) => (
              <li key={i} style={{ fontSize: '0.78rem', color: THEME.text, lineHeight: 1.45 }}>{c}</li>
            ))}
          </ol>

          {/* Esqueleto 4 parágrafos */}
          <button
            type="button"
            onClick={() => setShowSkeleton((v) => !v)}
            style={{
              marginTop: 12, width: '100%', padding: '8px 10px', borderRadius: 11,
              border: `1px dashed ${THEME.borderStrong}`, background: 'rgba(255,255,255,0.025)',
              color: THEME.sky, fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}
          >
            <span>Esqueleto sugerido (4 parágrafos · 20–30 linhas)</span>
            {showSkeleton ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>

          {showSkeleton && (
            <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {(selected.esqueleto || []).map((step, i) => (
                <div key={i} style={{ fontSize: '0.74rem', color: THEME.muted, lineHeight: 1.45, paddingLeft: 8, borderLeft: `2px solid ${THEME.sky}55` }}>
                  {step}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Resultado da Correção */}
        {result ? (
          <div style={{
            background: THEME.surface, backdropFilter: 'blur(16px)',
            border: `1.5px solid ${result.aprovado ? THEME.emerald : THEME.rose}`,
            borderRadius: 22, padding: '20px 18px', animation: 'intelmeFadeUp 0.25s ease',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: '0.68rem', fontWeight: 800, color: result.aprovado ? THEME.emerald : THEME.rose, textTransform: 'uppercase' }}>
                  {result.aprovado ? 'Aprovado no corte (≥ 50 pts)' : 'Abaixo do corte (< 50 pts)'}
                </div>
                <div style={{ fontSize: '1.9rem', fontWeight: 900, color: THEME.text }}>
                  {result.nota_final} <span style={{ fontSize: '0.9rem', color: THEME.muted }}>/ 100</span>
                </div>
              </div>
              <Award size={34} color={result.aprovado ? THEME.emerald : THEME.rose} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 14 }}>
              {[
                { label: 'CAC (70%)', val: `${result.nota_cac}/3`, color: THEME.indigo },
                { label: 'OT (15%)', val: `${result.nota_ot}/3`, color: THEME.sky },
                { label: 'DLP (15%)', val: `${result.nota_dlp}/3`, color: THEME.pink },
              ].map((c) => (
                <div key={c.label} style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${THEME.border}`, borderRadius: 12, padding: '8px', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.65rem', color: THEME.muted }}>{c.label}</div>
                  <div style={{ fontSize: '1rem', fontWeight: 900, color: c.color }}>{c.val}</div>
                </div>
              ))}
            </div>

            {result.feedback?.resumo && (
              <p style={{ fontSize: '0.82rem', color: THEME.text, lineHeight: 1.5, marginBottom: 12 }}>
                {result.feedback.resumo}
              </p>
            )}

            {result.feedback?.pontos_fortes?.length > 0 && (
              <div style={{ marginBottom: 10 }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: THEME.emerald, marginBottom: 4 }}>Pontos fortes</div>
                <ul style={{ margin: 0, paddingLeft: 16, fontSize: '0.78rem', color: THEME.textSecondary, lineHeight: 1.45 }}>
                  {result.feedback.pontos_fortes.map((p, i) => <li key={i}>{p}</li>)}
                </ul>
              </div>
            )}

            {result.feedback?.lacunas_comando?.length > 0 && (
              <div style={{ marginBottom: 10 }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: THEME.amber, marginBottom: 4 }}>O que melhorar no conteúdo</div>
                <ul style={{ margin: 0, paddingLeft: 16, fontSize: '0.78rem', color: THEME.textSecondary, lineHeight: 1.45 }}>
                  {result.feedback.lacunas_comando.map((p, i) => <li key={i}>{p}</li>)}
                </ul>
              </div>
            )}

            {result.feedback?.correcoes_portugues?.length > 0 && (
              <div style={{ marginBottom: 10 }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: THEME.rose, marginBottom: 4 }}>Ajustes de Português</div>
                <ul style={{ margin: 0, paddingLeft: 16, fontSize: '0.78rem', color: THEME.textSecondary, lineHeight: 1.45 }}>
                  {result.feedback.correcoes_portugues.map((p, i) => <li key={i}>{p}</li>)}
                </ul>
              </div>
            )}

            <div style={{
              marginTop: 12, padding: '12px', borderRadius: 14,
              background: 'rgba(56,189,248,0.08)', border: '1px solid rgba(56,189,248,0.22)',
              fontSize: '0.76rem', color: THEME.textSecondary, lineHeight: 1.5,
            }}>
              <strong style={{ color: THEME.sky }}>Padrão de Resposta Referencial:</strong> {selected.padrao_resposta}
            </div>
          </div>
        ) : (
          <>
            {/* Editor da Folha Discursiva */}
            <div style={{
              background: THEME.surface, backdropFilter: 'blur(14px)',
              border: `1px solid ${THEME.borderStrong}`, borderRadius: 20, padding: '14px',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: THEME.muted }}>
                  Texto dissertativo (sem tópicos soltos)
                </span>
                <span style={{
                  fontSize: '0.72rem', fontWeight: 800, padding: '3px 9px', borderRadius: 99,
                  background: lineStatus === 'ok' ? THEME.emeraldDim : lineStatus === 'long' ? THEME.roseDim : THEME.amberDim,
                  color: lineStatus === 'ok' ? THEME.emerald : lineStatus === 'long' ? THEME.rose : THEME.amber,
                }}>
                  ~{linhas} linhas ({words} palavras)
                </span>
              </div>

              <textarea
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                rows={11}
                placeholder="Redija aqui seu estudo de caso em prosa dissertativa (meta: 20 a 30 linhas)..."
                style={{
                  width: '100%', resize: 'vertical', borderRadius: 14, padding: '12px',
                  border: `1px solid ${THEME.border}`, background: 'rgba(9, 13, 22, 0.55)',
                  color: THEME.text, fontSize: '0.86rem', lineHeight: 1.6, outline: 'none',
                  fontFamily: 'inherit',
                }}
              />

              {gradeError && (
                <div style={{
                  marginTop: 10, padding: '10px 12px', borderRadius: 12,
                  background: THEME.roseDim, border: '1px solid rgba(251,113,133,0.3)',
                  color: THEME.rose, fontSize: '0.76rem', fontWeight: 700,
                }}>
                  {gradeError}
                </div>
              )}

              {needsKeyHint && (
                <div style={{
                  marginTop: 10, padding: '10px 12px', borderRadius: 12,
                  background: THEME.amberDim, border: '1px solid rgba(251,191,36,0.35)',
                  color: '#FDE68A', fontSize: '0.75rem', lineHeight: 1.45,
                }}>
                  <strong>Dica para ativar a IA gratuita:</strong> crie uma chave grátis em <code>console.groq.com</code> e adicione como secret <code>GROQ_API_KEY</code> no Supabase. Enquanto isso, você já pode usar a <strong>Autoavaliação Guiada</strong> abaixo!
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 8, marginTop: 12 }}>
                <button
                  type="button"
                  disabled={grading}
                  onClick={handleGradeAI}
                  style={{
                    padding: '13px 10px', borderRadius: 14, border: 'none', cursor: grading ? 'wait' : 'pointer',
                    background: `linear-gradient(135deg, ${THEME.indigo}, ${THEME.indigoSolid})`,
                    color: '#fff', fontSize: '0.82rem', fontWeight: 800,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  }}
                >
                  <Sparkles size={15} /> {grading ? 'Corrigindo...' : 'Corrigir com IA'}
                </button>

                <button
                  type="button"
                  onClick={() => setSelfMode((v) => !v)}
                  style={{
                    padding: '13px 10px', borderRadius: 14, cursor: 'pointer',
                    border: `1px solid ${THEME.borderStrong}`, background: 'rgba(255,255,255,0.04)',
                    color: THEME.textSecondary, fontSize: '0.78rem', fontWeight: 700,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
                  }}
                >
                  <SlidersHorizontal size={14} /> Padrão & Nota
                </button>
              </div>
            </div>

            {/* Autoavaliação Guiada com Padrão de Resposta */}
            {selfMode && (
              <div style={{
                background: THEME.surface, border: `1px solid ${THEME.sky}44`,
                borderRadius: 20, padding: '16px', animation: 'intelmeFadeUp 0.2s ease',
              }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: THEME.sky, textTransform: 'uppercase', marginBottom: 6 }}>
                  Padrão de Resposta Oficial
                </div>
                <p style={{ fontSize: '0.8rem', color: THEME.textSecondary, lineHeight: 1.55, marginBottom: 14 }}>
                  {selected.padrao_resposta}
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 12 }}>
                  {[
                    { label: 'CAC (0–3)', val: selfCac, set: setSelfCac },
                    { label: 'OT (0–3)', val: selfOt, set: setSelfOt },
                    { label: 'DLP (0–3)', val: selfDlp, set: setSelfDlp },
                  ].map((item) => (
                    <div key={item.label} style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 12, padding: 8, textAlign: 'center' }}>
                      <div style={{ fontSize: '0.66rem', color: THEME.muted, marginBottom: 4 }}>{item.label}</div>
                      <select
                        value={item.val}
                        onChange={(e) => item.set(Number(e.target.value))}
                        style={{
                          width: '100%', padding: '5px', borderRadius: 8, border: `1px solid ${THEME.borderStrong}`,
                          background: '#090D16', color: THEME.text, fontWeight: 800, textAlign: 'center',
                        }}
                      >
                        {[0, 1, 2, 3].map((n) => <option key={n} value={n}>{n}.0</option>)}
                      </select>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleSaveSelfGrade}
                  style={{
                    width: '100%', padding: '12px', borderRadius: 13, border: 'none',
                    background: THEME.emeraldSolid, color: '#fff', fontWeight: 800, fontSize: '0.84rem', cursor: 'pointer',
                  }}
                >
                  Salvar Autoavaliação ({calcQuadrixScore(selfCac, selfOt, selfDlp)} / 100 pts)
                </button>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  // ── LISTA DE ESTUDOS DE CASO + GUIA QUADRIX ──
  const trainedSet = new Set(redacoes.map((r) => r.discursiva_id));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, animation: 'intelmeFadeUp 0.25s ease' }}>
      {/* Card Guia da Discursiva Quadrix */}
      <div style={{
        background: `linear-gradient(145deg, rgba(129, 140, 248, 0.2) 0%, rgba(17, 24, 39, 0.9) 75%)`,
        border: '1px solid rgba(129, 140, 248, 0.35)', borderRadius: 22, padding: '18px',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div>
            <div style={{ fontSize: '0.68rem', fontWeight: 800, color: THEME.indigo, textTransform: 'uppercase', letterSpacing: '0.9px' }}>
              Prova Discursiva · 100 pts (Mín. 50)
            </div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 900, color: THEME.text }}>
              Estudo de Caso · COREN
            </h2>
          </div>
          <FileText size={24} color={THEME.indigo} />
        </div>

        <p style={{ fontSize: '0.78rem', color: THEME.textSecondary, lineHeight: 1.5, marginBottom: 10 }}>
          Texto dissertativo de <strong>20 a 30 linhas</strong>. Fórmula da banca: <strong>CAC (70%) + OT (15%) + DLP (15%)</strong>.
        </p>

        <button
          type="button"
          onClick={() => setShowGuide((v) => !v)}
          style={{
            width: '100%', padding: '9px 12px', borderRadius: 12,
            border: `1px solid ${THEME.borderStrong}`, background: 'rgba(255,255,255,0.04)',
            color: THEME.text, fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <BookOpen size={14} color={THEME.sky} /> Estrutura ideal & o que zera a prova
          </span>
          {showGuide ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </button>

        {showGuide && (
          <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.76rem', color: THEME.textSecondary, lineHeight: 1.5 }}>
            <div><strong>1. Introdução (4–5 linhas):</strong> situe o caso e cite a lei/resolução central.</div>
            <div><strong>2. Desenvolvimento 1 (7–9 linhas):</strong> responda diretamente o 1º comando com fundamento legal.</div>
            <div><strong>3. Desenvolvimento 2 (7–9 linhas):</strong> responda os comandos restantes com solução prática.</div>
            <div><strong>4. Conclusão (3–5 linhas):</strong> feche conectando à legalidade, eficiência e interesse público.</div>
            <div style={{ display: 'flex', gap: 6, padding: '8px 10px', borderRadius: 10, background: THEME.roseDim, color: THEME.rose }}>
              <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 2 }} />
              <span><strong>Zera a prova:</strong> menos de 20 linhas, resposta em tópicos soltos (sem texto dissertativo) ou fuga ao comando.</span>
            </div>
          </div>
        )}
      </div>

      {/* Lista de 6 Estudos de Caso */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {discursivas.map((item) => {
          const trained = trainedSet.has(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => openCase(item)}
              style={{
                textAlign: 'left', padding: '15px 16px', borderRadius: 18, cursor: 'pointer',
                background: THEME.surface, border: `1px solid ${trained ? 'rgba(52,211,153,0.35)' : THEME.borderStrong}`,
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12,
              }}
            >
              <div>
                <div style={{ fontSize: '0.66rem', fontWeight: 700, color: THEME.sky, textTransform: 'uppercase', marginBottom: 3 }}>
                  {item.tema}
                </div>
                <div style={{ fontSize: '0.9rem', fontWeight: 800, color: THEME.text, lineHeight: 1.3 }}>
                  {item.titulo}
                </div>
                <div style={{ fontSize: '0.72rem', color: THEME.muted, marginTop: 3 }}>
                  {(item.comandos || []).length} comandos · {item.dificuldade}
                </div>
              </div>
              {trained ? (
                <CheckCircle2 size={20} color={THEME.emerald} style={{ flexShrink: 0 }} />
              ) : (
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: THEME.indigo, flexShrink: 0 }}>Treinar →</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Histórico de redações corrigidas */}
      {redacoes.length > 0 && (
        <div style={{ background: THEME.surface, border: `1px solid ${THEME.border}`, borderRadius: 18, padding: 14 }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 800, color: THEME.text, marginBottom: 8 }}>
            Redações corrigidas ({redacoes.length})
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {redacoes.slice(0, 5).map((r) => {
              const disc = discursivas.find((d) => d.id === r.discursiva_id);
              const ok = Number(r.nota_final) >= 50;
              return (
                <div key={r.id} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '9px 11px', borderRadius: 11, background: 'rgba(255,255,255,0.03)', fontSize: '0.76rem',
                }}>
                  <div>
                    <div style={{ fontWeight: 700, color: THEME.text }}>{disc?.titulo || r.discursiva_id}</div>
                    <div style={{ fontSize: '0.66rem', color: THEME.muted }}>
                      {r.modo_correcao === 'ia' ? 'Correção IA' : 'Autoavaliação'} · ~{r.linhas_estimadas} linhas
                    </div>
                  </div>
                  <span style={{ fontWeight: 900, color: ok ? THEME.emerald : THEME.rose }}>
                    {r.nota_final} pts
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
