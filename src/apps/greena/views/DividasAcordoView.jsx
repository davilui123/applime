import { useState } from 'react';
import { Plus, Handshake, CheckCircle2, Trash2, X, TrendingDown } from 'lucide-react';
import { ORANGE, formatBRL, cardStyle, inputStyle, labelStyle } from '../lib/theme';

const STATUS_BADGE = {
  negociar: { label: 'A negociar', color: ORANGE.amber, bg: ORANGE.amberSoft },
  acordo_fechado: { label: 'Acordo fechado', color: ORANGE.primaryDark, bg: ORANGE.soft },
  quitada: { label: 'Quitada', color: ORANGE.emerald, bg: ORANGE.emeraldSoft },
};

export default function DividasAcordoView({ plan }) {
  const { dividas, adicionarDivida, atualizarAcordoDivida, abaterDivida, removerDivida } = plan;

  const [modalNova, setModalNova] = useState(false);
  const [nome, setNome] = useState('');
  const [valorTotal, setValorTotal] = useState('');
  const [valorAcordo, setValorAcordo] = useState('');
  const [valorParcela, setValorParcela] = useState('');
  const [statusNeg, setStatusNeg] = useState('negociar');
  const [salvando, setSalvando] = useState(false);

  const [acordoModal, setAcordoModal] = useState(null);
  const [editAcordo, setEditAcordo] = useState('');
  const [editParcela, setEditParcela] = useState('');

  const [abaterModal, setAbaterModal] = useState(null);
  const [valorAbater, setValorAbater] = useState('');

  async function handleCriar(e) {
    e.preventDefault();
    if (!nome.trim() || !Number(valorTotal)) return;
    setSalvando(true);
    await adicionarDivida({
      nome: nome.trim(),
      valorTotal: Number(valorTotal),
      valorAcordo: valorAcordo ? Number(valorAcordo) : null,
      valorParcela: valorParcela ? Number(valorParcela) : null,
      statusNegociacao: valorAcordo ? 'acordo_fechado' : statusNeg,
    });
    setSalvando(false);
    setModalNova(false);
    setNome(''); setValorTotal(''); setValorAcordo(''); setValorParcela('');
  }

  async function handleSalvarAcordo(e) {
    e.preventDefault();
    if (!acordoModal || !Number(editAcordo)) return;
    await atualizarAcordoDivida(acordoModal, {
      valorAcordo: Number(editAcordo),
      valorParcela: editParcela ? Number(editParcela) : null,
      statusNegociacao: 'acordo_fechado',
    });
    setAcordoModal(null);
  }

  async function handleAbater(e) {
    e.preventDefault();
    const v = Number(String(valorAbater).replace(',', '.'));
    if (!abaterModal || !v) return;
    await abaterDivida(abaterModal, v);
    setAbaterModal(null);
    setValorAbater('');
  }

  const ativas = dividas.filter((d) => d.status !== 'quitada');
  const totalRestante = ativas.reduce((s, d) => {
    const alvo = Number(d.valor_acordo || d.valor_total || 0);
    return s + Math.max(0, alvo - Number(d.valor_pago || 0));
  }, 0);
  const economiaAcordos = dividas.reduce((s, d) => {
    if (!d.valor_acordo) return s;
    return s + Math.max(0, Number(d.valor_total || 0) - Number(d.valor_acordo || 0));
  }, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Resumo Dívidas */}
      <div style={{
        background: 'linear-gradient(145deg, #292524 0%, #44403C 100%)',
        borderRadius: 24, padding: '20px 18px', color: '#fff',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <span style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', color: '#FED7AA' }}>
            Falta quitar
          </span>
          <button
            type="button"
            onClick={() => setModalNova(true)}
            style={{
              padding: '6px 11px', borderRadius: 10, border: 'none',
              background: ORANGE.primary, color: '#fff', fontSize: '0.74rem', fontWeight: 800,
              cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4,
            }}
          >
            <Plus size={14} /> Dívida
          </button>
        </div>

        <div style={{ fontSize: '1.9rem', fontWeight: 900, letterSpacing: '-0.6px' }}>
          {formatBRL(totalRestante)}
        </div>

        {economiaAcordos > 0 && (
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 8,
            padding: '4px 10px', borderRadius: 99, background: 'rgba(16,185,129,0.2)', color: '#6EE7B7',
            fontSize: '0.72rem', fontWeight: 800,
          }}>
            <TrendingDown size={13} /> Economizou {formatBRL(economiaAcordos)} nos acordos!
          </div>
        )}
      </div>

      {dividas.length === 0 ? (
        <div style={{ ...cardStyle, textAlign: 'center', padding: '26px 18px' }}>
          <Handshake size={28} color={ORANGE.primary} style={{ marginBottom: 8 }} />
          <div style={{ fontSize: '0.94rem', fontWeight: 800, color: ORANGE.text, marginBottom: 4 }}>
            Mapa de Acordos & Quitação
          </div>
          <p style={{ fontSize: '0.78rem', color: ORANGE.muted, lineHeight: 1.45 }}>
            Cadastre as dívidas que pretende negociar, registre o valor do acordo fechado e vá abatendo parcela por parcela.
          </p>
        </div>
      ) : (
        dividas.map((d) => {
          const stKey = d.status === 'quitada' ? 'quitada' : (d.status_negociacao || 'negociar');
          const badge = STATUS_BADGE[stKey] || STATUS_BADGE.negociar;
          const original = Number(d.valor_total || 0);
          const alvo = Number(d.valor_acordo || original);
          const pago = Number(d.valor_pago || 0);
          const falta = Math.max(0, alvo - pago);
          const pct = alvo > 0 ? Math.min(100, Math.round((pago / alvo) * 100)) : 0;
          const desconto = d.valor_acordo && original > d.valor_acordo ? original - Number(d.valor_acordo) : 0;

          return (
            <div key={d.id} style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                <div>
                  <span style={{
                    display: 'inline-block', fontSize: '0.64rem', fontWeight: 800, textTransform: 'uppercase',
                    padding: '2px 8px', borderRadius: 99, color: badge.color, background: badge.bg, marginBottom: 4,
                  }}>
                    {badge.label}
                  </span>
                  <div style={{ fontSize: '0.96rem', fontWeight: 800, color: ORANGE.text }}>{d.nome}</div>
                </div>
                <button type="button" onClick={() => removerDivida(d.id)} style={{ background: 'none', border: 'none', color: ORANGE.hint, cursor: 'pointer', padding: 4 }}>
                  <Trash2 size={15} />
                </button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
                <div>
                  <span style={{ fontSize: '1.05rem', fontWeight: 900, color: stKey === 'quitada' ? ORANGE.emerald : ORANGE.text }}>
                    {stKey === 'quitada' ? 'Quitada!' : `Falta ${formatBRL(falta)}`}
                  </span>
                  {desconto > 0 && (
                    <span style={{ fontSize: '0.7rem', color: ORANGE.emerald, fontWeight: 700, marginLeft: 6 }}>
                      (-{formatBRL(desconto)})
                    </span>
                  )}
                </div>
                <span style={{ fontSize: '0.72rem', color: ORANGE.muted, fontWeight: 700 }}>
                  {formatBRL(pago)} / {formatBRL(alvo)}
                </span>
              </div>

              <div style={{ height: 7, borderRadius: 99, background: '#F5F5F4', overflow: 'hidden', marginBottom: 12 }}>
                <div style={{
                  height: '100%', width: `${pct}%`, borderRadius: 99,
                  background: stKey === 'quitada' ? ORANGE.emerald : ORANGE.gradient,
                }} />
              </div>

              {stKey !== 'quitada' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => {
                      setAcordoModal(d);
                      setEditAcordo(String(d.valor_acordo || d.valor_total || ''));
                      setEditParcela(String(d.valor_parcela || ''));
                    }}
                    style={{
                      padding: '9px 10px', borderRadius: 11, border: `1px solid ${ORANGE.softBorder}`,
                      background: ORANGE.soft, color: ORANGE.primaryDark, fontSize: '0.76rem', fontWeight: 800, cursor: 'pointer',
                    }}
                  >
                    {d.valor_acordo ? 'Editar acordo' : 'Fechar acordo'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (d.valor_parcela) {
                        abaterDivida(d, Number(d.valor_parcela));
                      } else {
                        setAbaterModal(d);
                        setValorAbater('');
                      }
                    }}
                    style={{
                      padding: '9px 10px', borderRadius: 11, border: 'none',
                      background: ORANGE.gradient, color: '#fff', fontSize: '0.76rem', fontWeight: 800, cursor: 'pointer',
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4,
                    }}
                  >
                    <CheckCircle2 size={14} /> {d.valor_parcela ? `Pagar ${formatBRL(d.valor_parcela)}` : 'Abater valor'}
                  </button>
                </div>
              )}
            </div>
          );
        })
      )}

      {/* Modal Nova Dívida */}
      {modalNova && (
        <div onClick={() => setModalNova(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(28,25,23,0.45)', zIndex: 200, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <form onSubmit={handleCriar} onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 450, background: '#fff', borderRadius: '24px 24px 0 0', padding: '22px 20px 28px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: ORANGE.text }}>Cadastrar Dívida</h3>
              <X size={20} onClick={() => setModalNova(false)} style={{ cursor: 'pointer', color: ORANGE.muted }} />
            </div>

            <label style={labelStyle}>Credor / Nome</label>
            <input type="text" required value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: Cartão Santander, Serasa" style={inputStyle} />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label style={labelStyle}>Valor original (R$)</label>
                <input type="number" step="0.01" required value={valorTotal} onChange={(e) => setValorTotal(e.target.value)} placeholder="2000" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Valor do acordo (opc.)</label>
                <input type="number" step="0.01" value={valorAcordo} onChange={(e) => setValorAcordo(e.target.value)} placeholder="850" style={inputStyle} />
              </div>
            </div>

            <label style={labelStyle}>Valor da parcela do acordo (opcional)</label>
            <input type="number" step="0.01" value={valorParcela} onChange={(e) => setValorParcela(e.target.value)} placeholder="Ex: 150" style={inputStyle} />

            <button type="submit" disabled={salvando} style={{ width: '100%', padding: '14px', borderRadius: 14, border: 'none', background: ORANGE.gradient, color: '#fff', fontSize: '0.9rem', fontWeight: 800, cursor: 'pointer' }}>
              {salvando ? 'Salvando...' : 'Salvar Dívida'}
            </button>
          </form>
        </div>
      )}

      {/* Modal Fechar Acordo */}
      {acordoModal && (
        <div onClick={() => setAcordoModal(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(28,25,23,0.45)', zIndex: 200, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <form onSubmit={handleSalvarAcordo} onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 450, background: '#fff', borderRadius: '24px 24px 0 0', padding: '22px 20px 28px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 800, color: ORANGE.text }}>Acordo · {acordoModal.nome}</h3>
              <X size={20} onClick={() => setAcordoModal(null)} style={{ cursor: 'pointer', color: ORANGE.muted }} />
            </div>
            <label style={labelStyle}>Valor fechado no acordo (R$)</label>
            <input type="number" step="0.01" required value={editAcordo} onChange={(e) => setEditAcordo(e.target.value)} style={inputStyle} />
            <label style={labelStyle}>Parcela mensal (R$, opcional)</label>
            <input type="number" step="0.01" value={editParcela} onChange={(e) => setEditParcela(e.target.value)} placeholder="Ex: 150" style={inputStyle} />
            <button type="submit" style={{ width: '100%', padding: '14px', borderRadius: 14, border: 'none', background: ORANGE.gradient, color: '#fff', fontSize: '0.9rem', fontWeight: 800, cursor: 'pointer' }}>
              Confirmar Acordo
            </button>
          </form>
        </div>
      )}

      {/* Modal Abater Valor */}
      {abaterModal && (
        <div onClick={() => setAbaterModal(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(28,25,23,0.45)', zIndex: 200, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <form onSubmit={handleAbater} onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 450, background: '#fff', borderRadius: '24px 24px 0 0', padding: '22px 20px 28px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 800, color: ORANGE.text }}>Abater em {abaterModal.nome}</h3>
              <X size={20} onClick={() => setAbaterModal(null)} style={{ cursor: 'pointer', color: ORANGE.muted }} />
            </div>
            <label style={labelStyle}>Valor pago agora (R$)</label>
            <input type="number" step="0.01" required autoFocus value={valorAbater} onChange={(e) => setValorAbater(e.target.value)} placeholder="Ex: 200" style={inputStyle} />
            <button type="submit" style={{ width: '100%', padding: '14px', borderRadius: 14, border: 'none', background: ORANGE.gradient, color: '#fff', fontSize: '0.9rem', fontWeight: 800, cursor: 'pointer' }}>
              Abater dívida
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
