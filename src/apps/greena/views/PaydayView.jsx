import { useState } from 'react';
import {
  Plus, Trash2, Check, ChevronLeft, ChevronRight, Copy, X,
  Briefcase, FileEdit, Smartphone, Sparkles,
} from 'lucide-react';
import { ORANGE, formatBRL, formatMonthLabel, shiftMonthRef, cardStyle, inputStyle, labelStyle } from '../lib/theme';

const TIPOS_ENTRADA = [
  { id: 'salario', label: 'Salário', icon: Briefcase, color: ORANGE.primaryDark, bg: ORANGE.soft },
  { id: 'prova', label: 'Aplicação de Prova', icon: FileEdit, color: ORANGE.indigo, bg: ORANGE.indigoSoft },
  { id: 'dev', label: 'Dev de Apps', icon: Smartphone, color: ORANGE.emerald, bg: ORANGE.emeraldSoft },
  { id: 'extra', label: 'Outra Extra', icon: Sparkles, color: ORANGE.amber, bg: ORANGE.amberSoft },
];

export default function PaydayView({ plan }) {
  const {
    mesRef, setMesRef, entradas, contasPagar, totaisMes,
    adicionarEntrada, removerEntrada,
    adicionarConta, toggleContaPaga, removerConta, copiarContasMesAnterior,
  } = plan;

  const [modal, setModal] = useState(null); // 'entrada' | 'conta' | null
  const [titulo, setTitulo] = useState('');
  const [valor, setValor] = useState('');
  const [tipoEntrada, setTipoEntrada] = useState('salario');
  const [diaVenc, setDiaVenc] = useState('');
  const [recorrente, setRecorrente] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [copiando, setCopiando] = useState(false);

  function abrirModal(kind) {
    setTitulo('');
    setValor('');
    setDiaVenc('');
    setRecorrente(true);
    setTipoEntrada('salario');
    setModal(kind);
  }

  async function handleSalvar(e) {
    e.preventDefault();
    const numVal = Number(String(valor).replace(',', '.'));
    if (!titulo.trim() || !numVal || numVal <= 0) return;
    setSalvando(true);
    if (modal === 'entrada') {
      await adicionarEntrada({ titulo: titulo.trim(), tipo: tipoEntrada, valor: numVal });
    } else {
      await adicionarConta({ titulo: titulo.trim(), valor: numVal, diaVencimento: diaVenc || null, recorrente });
    }
    setSalvando(false);
    setModal(null);
  }

  async function handleCopiarAnteriores() {
    setCopiando(true);
    await copiarContasMesAnterior();
    setCopiando(false);
  }

  const pctPago = totaisMes.totalContas > 0
    ? Math.min(100, Math.round((totaisMes.totalPago / totaisMes.totalContas) * 100))
    : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Seletor de Mês */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '2px 4px' }}>
        <button
          type="button"
          onClick={() => setMesRef((m) => shiftMonthRef(m, -1))}
          style={{ width: 34, height: 34, borderRadius: 11, border: `1px solid ${ORANGE.border}`, background: '#fff', color: ORANGE.text, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <ChevronLeft size={18} />
        </button>
        <span style={{ fontSize: '0.94rem', fontWeight: 800, color: ORANGE.text }}>
          {formatMonthLabel(mesRef)}
        </span>
        <button
          type="button"
          onClick={() => setMesRef((m) => shiftMonthRef(m, 1))}
          style={{ width: 34, height: 34, borderRadius: 11, border: `1px solid ${ORANGE.border}`, background: '#fff', color: ORANGE.text, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {/* HERO CARD LARANJA — ABATIMENTO EM TEMPO REAL */}
      <div style={{
        background: ORANGE.gradientDark,
        borderRadius: 24,
        padding: '20px 18px',
        color: '#fff',
        boxShadow: '0 12px 28px rgba(234, 88, 12, 0.28)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <span style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', opacity: 0.85 }}>
            Sobra livre após todas as contas
          </span>
          <span style={{
            fontSize: '0.68rem', fontWeight: 800, padding: '3px 9px', borderRadius: 99,
            background: 'rgba(255,255,255,0.18)',
          }}>
            {pctPago}% pago
          </span>
        </div>

        <div style={{
          fontSize: '2rem', fontWeight: 900, letterSpacing: '-0.8px', marginBottom: 4,
          color: totaisMes.sobraLivre < 0 ? '#FECACA' : '#FFFFFF',
        }}>
          {formatBRL(totaisMes.sobraLivre)}
        </div>

        <div style={{ fontSize: '0.74rem', opacity: 0.88, marginBottom: 14 }}>
          Em conta agora (abatendo só o que já pagou): <strong>{formatBRL(totaisMes.saldoAposPago)}</strong>
        </div>

        {/* 3 mini-métricas */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
          {[
            { label: 'Entradas', val: formatBRL(totaisMes.totalEntradas) },
            { label: 'Já Pago', val: formatBRL(totaisMes.totalPago) },
            { label: 'Falta Pagar', val: formatBRL(totaisMes.faltaPagar) },
          ].map((m) => (
            <div key={m.label} style={{ background: 'rgba(255,255,255,0.13)', borderRadius: 13, padding: '9px 8px' }}>
              <div style={{ fontSize: '0.62rem', opacity: 0.85, textTransform: 'uppercase', fontWeight: 700 }}>{m.label}</div>
              <div style={{ fontSize: '0.82rem', fontWeight: 800, marginTop: 2 }}>{m.val}</div>
            </div>
          ))}
        </div>
      </div>

      {/* SEÇÃO 1: O QUE VOU RECEBER (SALÁRIO + RENDAS EXTRAS) */}
      <div style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <div style={{ fontSize: '0.92rem', fontWeight: 800, color: ORANGE.text }}>O que vou receber</div>
            <div style={{ fontSize: '0.72rem', color: ORANGE.muted }}>
              Salário + extras (provas, dev de apps)
            </div>
          </div>
          <button
            type="button"
            onClick={() => abrirModal('entrada')}
            style={{
              padding: '7px 12px', borderRadius: 12, border: 'none',
              background: ORANGE.soft, color: ORANGE.primaryDark,
              fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer',
              display: 'inline-flex', alignItems: 'center', gap: 4,
            }}
          >
            <Plus size={14} /> Entrada
          </button>
        </div>

        {entradas.length === 0 ? (
          <div style={{ fontSize: '0.78rem', color: ORANGE.hint, textAlign: 'center', padding: '12px 0' }}>
            Adicione seu salário e rendas extras deste mês para ir abatendo as contas.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {entradas.map((ent) => {
              const info = TIPOS_ENTRADA.find((t) => t.id === ent.tipo) || TIPOS_ENTRADA[3];
              const Icon = info.icon;
              return (
                <div key={ent.id} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
                  padding: '10px 12px', borderRadius: 14, background: '#FAFAF9', border: `1px solid ${ORANGE.border}`,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <div style={{ width: 34, height: 34, borderRadius: 10, background: info.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Icon size={16} color={info.color} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.84rem', fontWeight: 700, color: ORANGE.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {ent.titulo}
                      </div>
                      <div style={{ fontSize: '0.68rem', fontWeight: 700, color: info.color }}>{info.label}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    <span style={{ fontSize: '0.86rem', fontWeight: 800, color: ORANGE.emerald }}>
                      +{formatBRL(ent.valor)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removerEntrada(ent.id)}
                      aria-label="Remover entrada"
                      style={{ background: 'none', border: 'none', color: ORANGE.hint, cursor: 'pointer', padding: 2 }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SEÇÃO 2: LISTA DE CONTAS DO DIA DO PAGAMENTO */}
      <div style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <div style={{ fontSize: '0.92rem', fontWeight: 800, color: ORANGE.text }}>Contas para pagar</div>
            <div style={{ fontSize: '0.72rem', color: ORANGE.muted }}>
              Toque para marcar como paga e abater
            </div>
          </div>
          <button
            type="button"
            onClick={() => abrirModal('conta')}
            style={{
              padding: '7px 12px', borderRadius: 12, border: 'none',
              background: ORANGE.gradient, color: '#fff',
              fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer',
              display: 'inline-flex', alignItems: 'center', gap: 4,
            }}
          >
            <Plus size={14} /> Conta
          </button>
        </div>

        {contasPagar.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '14px 8px' }}>
            <div style={{ fontSize: '0.78rem', color: ORANGE.hint, marginBottom: 10 }}>
              Nenhuma conta listada para {formatMonthLabel(mesRef)}.
            </div>
            <button
              type="button"
              disabled={copiando}
              onClick={handleCopiarAnteriores}
              style={{
                padding: '9px 14px', borderRadius: 12,
                border: `1px dashed ${ORANGE.primary}`, background: ORANGE.soft,
                color: ORANGE.primaryDark, fontSize: '0.76rem', fontWeight: 800,
                cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6,
              }}
            >
              <Copy size={14} /> {copiando ? 'Copiando...' : 'Copiar contas fixas do mês anterior'}
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {contasPagar.map((conta) => (
              <div
                key={conta.id}
                onClick={() => toggleContaPaga(conta)}
                style={{
                  cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
                  padding: '11px 12px', borderRadius: 14,
                  background: conta.pago ? ORANGE.emeraldSoft : '#FAFAF9',
                  border: `1px solid ${conta.pago ? '#A7F3D0' : ORANGE.border}`,
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
                  <div style={{
                    width: 24, height: 24, borderRadius: 8, flexShrink: 0,
                    border: `2px solid ${conta.pago ? ORANGE.emerald : '#D6D3D1'}`,
                    background: conta.pago ? ORANGE.emerald : '#fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    {conta.pago && <Check size={14} color="#fff" strokeWidth={3} />}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{
                      fontSize: '0.86rem', fontWeight: 700,
                      color: conta.pago ? ORANGE.muted : ORANGE.text,
                      textDecoration: conta.pago ? 'line-through' : 'none',
                    }}>
                      {conta.titulo}
                    </div>
                    <div style={{ fontSize: '0.68rem', color: ORANGE.muted, display: 'flex', gap: 6 }}>
                      {conta.dia_vencimento && <span>Dia {String(conta.dia_vencimento).padStart(2, '0')}</span>}
                      {conta.recorrente && <span>· Fixa</span>}
                      {conta.pago && <span style={{ color: ORANGE.emerald, fontWeight: 700 }}>· Pago</span>}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                  <span style={{
                    fontSize: '0.88rem', fontWeight: 800,
                    color: conta.pago ? ORANGE.emerald : ORANGE.text,
                  }}>
                    {formatBRL(conta.valor)}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); removerConta(conta.id); }}
                    aria-label="Remover conta"
                    style={{ background: 'none', border: 'none', color: ORANGE.hint, cursor: 'pointer', padding: 2 }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL ADICIONAR ENTRADA OU CONTA */}
      {modal && (
        <div
          onClick={() => setModal(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(28,25,23,0.45)', zIndex: 200, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}
        >
          <form
            onSubmit={handleSalvar}
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 450, background: '#fff', borderRadius: '24px 24px 0 0', padding: '22px 20px 28px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: ORANGE.text }}>
                {modal === 'entrada' ? 'Nova Entrada no Mês' : 'Nova Conta a Pagar'}
              </h3>
              <X size={20} onClick={() => setModal(null)} style={{ cursor: 'pointer', color: ORANGE.muted }} />
            </div>

            {modal === 'entrada' && (
              <>
                <label style={labelStyle}>Tipo de renda</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7, marginBottom: 14 }}>
                  {TIPOS_ENTRADA.map((t) => {
                    const active = tipoEntrada === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setTipoEntrada(t.id);
                          if (!titulo) setTitulo(t.label);
                        }}
                        style={{
                          padding: '9px 10px', borderRadius: 11, cursor: 'pointer',
                          border: `1.5px solid ${active ? ORANGE.primary : '#E7E5E4'}`,
                          background: active ? ORANGE.soft : '#fff',
                          color: active ? ORANGE.primaryDark : ORANGE.muted,
                          fontSize: '0.76rem', fontWeight: 800, textAlign: 'left',
                        }}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            <label style={labelStyle}>{modal === 'entrada' ? 'Descrição' : 'Nome da conta'}</label>
            <input
              type="text"
              required
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder={modal === 'entrada' ? 'Ex: Salário, Prova ENEM, App Freela' : 'Ex: Aluguel, Internet, Cartão Nubank'}
              style={inputStyle}
            />

            <label style={labelStyle}>Valor (R$)</label>
            <input
              type="number"
              step="0.01"
              inputMode="decimal"
              required
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              placeholder="0,00"
              style={inputStyle}
            />

            {modal === 'conta' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, alignItems: 'center', marginBottom: 12 }}>
                <div>
                  <label style={labelStyle}>Dia vencimento</label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={diaVenc}
                    onChange={(e) => setDiaVenc(e.target.value)}
                    placeholder="Ex: 10"
                    style={{ ...inputStyle, marginBottom: 0 }}
                  />
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', fontWeight: 700, color: ORANGE.text, marginTop: 14, cursor: 'pointer' }}>
                  <input type="checkbox" checked={recorrente} onChange={(e) => setRecorrente(e.target.checked)} />
                  Conta fixa mensal
                </label>
              </div>
            )}

            <button
              type="submit"
              disabled={salvando}
              style={{
                width: '100%', padding: '14px', borderRadius: 14, border: 'none',
                background: ORANGE.gradient, color: '#fff', fontSize: '0.9rem', fontWeight: 800, cursor: 'pointer',
              }}
            >
              {salvando ? 'Salvando...' : modal === 'entrada' ? 'Adicionar Entrada' : 'Adicionar Conta'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
