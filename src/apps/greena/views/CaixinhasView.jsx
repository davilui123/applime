import { useState } from 'react';
import { Plus, Plane, Trash2, X, Calendar, Sparkles } from 'lucide-react';
import { ORANGE, formatBRL, monthsUntilDate, cardStyle, inputStyle, labelStyle } from '../lib/theme';

const ICONES_CAIXINHA = ['✈️', '🛡️', '💻', '🚗', '🏠', '🎯'];

export default function CaixinhasView({ plan }) {
  const { metas, adicionarMeta, aportarMeta, removerMeta } = plan;

  const [modal, setModal] = useState(false);
  const [nome, setNome] = useState('');
  const [valorAlvo, setValorAlvo] = useState('');
  const [valorAtual, setValorAtual] = useState('');
  const [dataAlvo, setDataAlvo] = useState('2027-07-01');
  const [icone, setIcone] = useState('✈️');
  const [salvando, setSalvando] = useState(false);

  const [aporteModal, setAporteModal] = useState(null);
  const [valorAporte, setValorAporte] = useState('');

  function abrirPresetViagem() {
    setNome('Viagem Internacional 2027');
    setValorAlvo('15000');
    setValorAtual('0');
    setDataAlvo('2027-07-01');
    setIcone('✈️');
    setModal(true);
  }

  async function handleSalvar(e) {
    e.preventDefault();
    if (!nome.trim() || !Number(valorAlvo)) return;
    setSalvando(true);
    await adicionarMeta({
      nome: nome.trim(),
      tipo: icone === '✈️' ? 'viagem' : 'outro',
      valorAlvo: Number(valorAlvo),
      valorAtual: Number(valorAtual) || 0,
      dataAlvo: dataAlvo || null,
      icone,
    });
    setSalvando(false);
    setModal(false);
  }

  async function handleAporteCustom(e) {
    e.preventDefault();
    const v = Number(String(valorAporte).replace(',', '.'));
    if (!aporteModal || !v) return;
    await aportarMeta(aporteModal, v);
    setAporteModal(null);
    setValorAporte('');
  }

  const totalGuardado = metas.reduce((s, m) => s + Number(m.valor_atual || 0), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Header resumo */}
      <div style={{
        background: ORANGE.gradient,
        borderRadius: 24, padding: '20px 18px', color: '#fff',
        boxShadow: '0 10px 26px rgba(249, 115, 22, 0.25)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <span style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', opacity: 0.9 }}>
            Total nas Caixinhas
          </span>
          <button
            type="button"
            onClick={() => { setNome(''); setValorAlvo(''); setValorAtual(''); setDataAlvo('2027-07-01'); setIcone('✈️'); setModal(true); }}
            style={{
              padding: '6px 11px', borderRadius: 10, border: 'none',
              background: 'rgba(255,255,255,0.22)', color: '#fff',
              fontSize: '0.74rem', fontWeight: 800, cursor: 'pointer',
              display: 'inline-flex', alignItems: 'center', gap: 4,
            }}
          >
            <Plus size={14} /> Nova
          </button>
        </div>
        <div style={{ fontSize: '1.9rem', fontWeight: 900, letterSpacing: '-0.6px' }}>
          {formatBRL(totalGuardado)}
        </div>
        <div style={{ fontSize: '0.74rem', opacity: 0.9, marginTop: 2 }}>
          {metas.length} {metas.length === 1 ? 'caixinha ativa' : 'caixinhas ativas'}
        </div>
      </div>

      {/* Atalho 1-clique para criar Viagem 2027 se ainda não tiver */}
      {metas.length === 0 && (
        <div style={{
          ...cardStyle,
          background: ORANGE.soft,
          border: `1.5px dashed ${ORANGE.primary}`,
          textAlign: 'center',
          padding: '22px 18px',
        }}>
          <div style={{ fontSize: '2.2rem', marginBottom: 8 }}>✈️</div>
          <div style={{ fontSize: '1rem', fontWeight: 800, color: ORANGE.text, marginBottom: 4 }}>
            Planeje sua Viagem Internacional 2027
          </div>
          <p style={{ fontSize: '0.78rem', color: ORANGE.muted, lineHeight: 1.45, marginBottom: 14 }}>
            Defina o valor alvo e a data — o Greena calcula automaticamente quanto guardar por mês.
          </p>
          <button
            type="button"
            onClick={abrirPresetViagem}
            style={{
              padding: '12px 18px', borderRadius: 14, border: 'none',
              background: ORANGE.gradient, color: '#fff', fontSize: '0.84rem', fontWeight: 800,
              cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 7,
            }}
          >
            <Plane size={16} /> Criar Caixinha Viagem 2027
          </button>
        </div>
      )}

      {/* Lista de Caixinhas */}
      {metas.map((meta) => {
        const atual = Number(meta.valor_atual || 0);
        const alvo = Number(meta.valor_alvo || 1);
        const falta = Math.max(0, alvo - atual);
        const pct = Math.min(100, Math.round((atual / alvo) * 100));
        const meses = monthsUntilDate(meta.data_alvo);
        const porMes = meses && falta > 0 ? falta / meses : 0;

        return (
          <div key={meta.id} style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 14, background: ORANGE.soft,
                  border: `1px solid ${ORANGE.softBorder}`, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '1.35rem',
                }}>
                  {meta.icone || '🎯'}
                </div>
                <div>
                  <div style={{ fontSize: '0.96rem', fontWeight: 800, color: ORANGE.text }}>{meta.nome}</div>
                  {meta.data_alvo && (
                    <div style={{ fontSize: '0.7rem', color: ORANGE.muted, display: 'flex', alignItems: 'center', gap: 4, marginTop: 1 }}>
                      <Calendar size={11} /> Meta: {new Date(`${meta.data_alvo}T00:00:00`).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })}
                      {meses && falta > 0 && <span>· {meses} {meses === 1 ? 'mês' : 'meses'}</span>}
                    </div>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => removerMeta(meta.id)}
                style={{ background: 'none', border: 'none', color: ORANGE.hint, cursor: 'pointer', padding: 4 }}
              >
                <Trash2 size={15} />
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
              <span style={{ fontSize: '1.1rem', fontWeight: 900, color: ORANGE.primaryDark }}>{formatBRL(atual)}</span>
              <span style={{ fontSize: '0.76rem', color: ORANGE.muted, fontWeight: 700 }}>de {formatBRL(alvo)} ({pct}%)</span>
            </div>

            <div style={{ height: 8, borderRadius: 99, background: '#F5F5F4', overflow: 'hidden', marginBottom: 10 }}>
              <div style={{
                height: '100%', width: `${pct}%`, borderRadius: 99,
                background: pct >= 100 ? ORANGE.emerald : ORANGE.gradient,
                transition: 'width 0.4s ease',
              }} />
            </div>

            {porMes > 0 && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '8px 10px', borderRadius: 11, background: ORANGE.soft,
                fontSize: '0.74rem', color: ORANGE.primaryDark, fontWeight: 700, marginBottom: 12,
              }}>
                <Sparkles size={13} />
                <span>Guardar <strong>{formatBRL(porMes)}/mês</strong> para bater no prazo</span>
              </div>
            )}

            {/* Aportes rápidos */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 7 }}>
              {[100, 250].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => aportarMeta(meta, v)}
                  style={{
                    padding: '9px 6px', borderRadius: 11, border: `1px solid ${ORANGE.softBorder}`,
                    background: ORANGE.soft, color: ORANGE.primaryDark, fontSize: '0.76rem', fontWeight: 800, cursor: 'pointer',
                  }}
                >
                  +R$ {v}
                </button>
              ))}
              <button
                type="button"
                onClick={() => { setAporteModal(meta); setValorAporte(''); }}
                style={{
                  padding: '9px 6px', borderRadius: 11, border: 'none',
                  background: ORANGE.gradient, color: '#fff', fontSize: '0.76rem', fontWeight: 800, cursor: 'pointer',
                }}
              >
                + Outro
              </button>
            </div>
          </div>
        );
      })}

      {/* Modal Nova Caixinha */}
      {modal && (
        <div onClick={() => setModal(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(28,25,23,0.45)', zIndex: 200, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <form onSubmit={handleSalvar} onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 450, background: '#fff', borderRadius: '24px 24px 0 0', padding: '22px 20px 28px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: ORANGE.text }}>Nova Caixinha</h3>
              <X size={20} onClick={() => setModal(false)} style={{ cursor: 'pointer', color: ORANGE.muted }} />
            </div>

            <label style={labelStyle}>Ícone</label>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              {ICONES_CAIXINHA.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => setIcone(ic)}
                  style={{
                    width: 40, height: 40, borderRadius: 12, fontSize: '1.2rem', cursor: 'pointer',
                    border: `2px solid ${icone === ic ? ORANGE.primary : '#E7E5E4'}`,
                    background: icone === ic ? ORANGE.soft : '#fff',
                  }}
                >
                  {ic}
                </button>
              ))}
            </div>

            <label style={labelStyle}>Nome da caixinha</label>
            <input type="text" required value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: Viagem Internacional 2027" style={inputStyle} />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label style={labelStyle}>Valor alvo (R$)</label>
                <input type="number" step="0.01" required value={valorAlvo} onChange={(e) => setValorAlvo(e.target.value)} placeholder="15000" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Já guardado (R$)</label>
                <input type="number" step="0.01" value={valorAtual} onChange={(e) => setValorAtual(e.target.value)} placeholder="0" style={inputStyle} />
              </div>
            </div>

            <label style={labelStyle}>Data alvo</label>
            <input type="date" value={dataAlvo} onChange={(e) => setDataAlvo(e.target.value)} style={inputStyle} />

            <button type="submit" disabled={salvando} style={{ width: '100%', padding: '14px', borderRadius: 14, border: 'none', background: ORANGE.gradient, color: '#fff', fontSize: '0.9rem', fontWeight: 800, cursor: 'pointer' }}>
              {salvando ? 'Salvando...' : 'Criar Caixinha'}
            </button>
          </form>
        </div>
      )}

      {/* Modal Aporte Livre */}
      {aporteModal && (
        <div onClick={() => setAporteModal(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(28,25,23,0.45)', zIndex: 200, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <form onSubmit={handleAporteCustom} onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 450, background: '#fff', borderRadius: '24px 24px 0 0', padding: '22px 20px 28px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 800, color: ORANGE.text }}>Guardar em {aporteModal.nome}</h3>
              <X size={20} onClick={() => setAporteModal(null)} style={{ cursor: 'pointer', color: ORANGE.muted }} />
            </div>
            <label style={labelStyle}>Valor do aporte (R$)</label>
            <input type="number" step="0.01" required autoFocus value={valorAporte} onChange={(e) => setValorAporte(e.target.value)} placeholder="Ex: 500" style={inputStyle} />
            <button type="submit" style={{ width: '100%', padding: '14px', borderRadius: 14, border: 'none', background: ORANGE.gradient, color: '#fff', fontSize: '0.9rem', fontWeight: 800, cursor: 'pointer' }}>
              Confirmar aporte
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
