import { useState, useMemo } from 'react';
import {
  ArrowLeft, Plane, Plus, Calendar, MapPin, Map, Receipt,
  PiggyBank, Trash2, CheckCircle2, Circle, FileText, Users,
  ArrowRight, Sparkles, X, ExternalLink, Globe2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useInterGoData, computeSettlements } from './hooks/useInterGoData';
import {
  IG, INTERGO_CSS, CATEGORY_META, DESTINATION_TEMPLATES,
  formatBRL, monthsUntil, daysUntilDate,
} from './lib/theme';
import { COUNTRY_BRIEFINGS, getCountryBriefing } from './lib/countryBriefings';
import TripMapView from './components/TripMapView';
import ImportReservationModal from './components/ImportReservationModal';
import CountryBriefingCard from './components/CountryBriefingCard';

export default function InterGo({ user: propUser, onBack, onNavigateApp }) {
  const { user: authUser } = useAuth();
  const user = propUser || authUser;

  const {
    loading,
    viagens,
    itens,
    gastos,
    greenaMetas,
    criarViagem,
    removerViagem,
    atualizarViajantes,
    adicionarItemRoteiro,
    toggleItemRoteiro,
    removerItemRoteiro,
    adicionarGasto,
    removerGasto,
    criarCaixinhaNoGreena,
    lancarContaNoGreena,
  } = useInterGoData(user);

  const [selectedTripId, setSelectedTripId] = useState(null);
  const [previewTemplate, setPreviewTemplate] = useState(null);
  const [tripTab, setTripTab] = useState('roteiro');
  const [selectedDay, setSelectedDay] = useState(1);

  // Modais e formulários
  const [showNewTrip, setShowNewTrip] = useState(false);
  const [showAddStop, setShowAddStop] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [toast, setToast] = useState(null);

  // Form Nova Viagem
  const [newTrip, setNewTrip] = useState({
    titulo: '', pais: '', cidade_principal: '', data_inicio: '2027-07-01',
    duracao_dias: 7, orcamento_estimado: 10000, viajantesText: 'Eu',
  });

  // Form Novo Local no Roteiro
  const [newStop, setNewStop] = useState({
    titulo: '', categoria: 'ponto_turistico', horario: '09:00',
    endereco: '', custo_estimado: '', codigo_reserva: '', lat: '', lng: '',
  });

  // Form Novo Gasto / Viajante
  const [newTraveler, setNewTraveler] = useState('');
  const [newExpense, setNewExpense] = useState({
    descricao: '', valor: '', pago_por: 'Eu', dividir_entre: ['Eu'],
  });

  function showMsg(msg) {
    setToast(msg);
    setTimeout(() => setToast((c) => (c === msg ? null : c)), 3400);
  }

  const activeTrip = useMemo(
    () => viagens.find((v) => v.id === selectedTripId) || null,
    [viagens, selectedTripId],
  );

  const tripItems = useMemo(
    () => itens.filter((i) => i.viagem_id === selectedTripId).sort((a, b) => a.dia - b.dia || (a.horario || '').localeCompare(b.horario || '')),
    [itens, selectedTripId],
  );

  const dayItems = useMemo(
    () => tripItems.filter((i) => i.dia === selectedDay),
    [tripItems, selectedDay],
  );

  const tripExpenses = useMemo(
    () => gastos.filter((g) => g.viagem_id === selectedTripId),
    [gastos, selectedTripId],
  );

  const linkedMeta = useMemo(() => {
    if (!activeTrip?.greena_meta_id) return null;
    return greenaMetas.find((m) => m.id === activeTrip.greena_meta_id) || null;
  }, [activeTrip, greenaMetas]);

  async function handleCreateFromTemplate(tpl) {
    const created = await criarViagem({
      titulo: tpl.titulo,
      pais: tpl.pais,
      cidade_principal: tpl.cidade_principal,
      data_inicio: tpl.data_inicio,
      duracao_dias: tpl.duracao_dias,
      orcamento_estimado: tpl.orcamento_estimado,
      cor: tpl.cor,
      emoji: tpl.emoji,
      lat: tpl.lat,
      lng: tpl.lng,
      viajantes: ['Eu'],
    }, tpl.itens);
    if (created) {
      setPreviewTemplate(null);
      setSelectedTripId(created.id);
      setSelectedDay(1);
      setTripTab('roteiro');
      showMsg(`Viagem ${tpl.titulo} criada com ${tpl.itens.length} pontos no mapa!`);
    }
  }

  async function handleCreateCustomTrip(e) {
    e.preventDefault();
    if (!newTrip.titulo.trim() || !newTrip.pais.trim()) return;
    const people = newTrip.viajantesText.split(',').map((s) => s.trim()).filter(Boolean);
    const created = await criarViagem({
      ...newTrip,
      viajantes: people.length ? people : ['Eu'],
    });
    if (created) {
      setShowNewTrip(false);
      setNewTrip({ titulo: '', pais: '', cidade_principal: '', data_inicio: '2027-07-01', duracao_dias: 7, orcamento_estimado: 10000, viajantesText: 'Eu' });
      setSelectedTripId(created.id);
      setSelectedDay(1);
      showMsg('Viagem criada! Agora monte o roteiro ou crie a caixinha no Greena.');
    }
  }

  async function handleAddStop(e) {
    e.preventDefault();
    if (!activeTrip || !newStop.titulo.trim()) return;
    await adicionarItemRoteiro(activeTrip.id, { ...newStop, dia: selectedDay });
    setNewStop({ titulo: '', categoria: 'ponto_turistico', horario: '09:00', endereco: '', custo_estimado: '', codigo_reserva: '', lat: '', lng: '' });
    setShowAddStop(false);
    showMsg(`Local adicionado ao Dia ${selectedDay}!`);
  }

  async function handleAddTraveler(e) {
    e.preventDefault();
    if (!activeTrip || !newTraveler.trim()) return;
    const current = Array.isArray(activeTrip.viajantes) ? activeTrip.viajantes : ['Eu'];
    if (current.includes(newTraveler.trim())) return;
    const updated = [...current, newTraveler.trim()];
    await atualizarViajantes(activeTrip.id, updated);
    setNewExpense((prev) => ({ ...prev, dividir_entre: updated }));
    setNewTraveler('');
  }

  async function handleAddExpense(e) {
    e.preventDefault();
    if (!activeTrip || !newExpense.descricao.trim() || !Number(newExpense.valor)) return;
    const people = Array.isArray(activeTrip.viajantes) && activeTrip.viajantes.length ? activeTrip.viajantes : ['Eu'];
    const split = newExpense.dividir_entre.length ? newExpense.dividir_entre : people;
    await adicionarGasto(activeTrip.id, {
      descricao: newExpense.descricao,
      valor: Number(newExpense.valor),
      pago_por: newExpense.pago_por || people[0],
      dividir_entre: split,
    });
    setNewExpense({ descricao: '', valor: '', pago_por: people[0], dividir_entre: people });
    showMsg('Gasto adicionado e rateado entre os viajantes!');
  }

  async function handleCreateGreenaBox() {
    if (!activeTrip) return;
    const res = await criarCaixinhaNoGreena(activeTrip);
    if (res) {
      showMsg(`Caixinha criada no Greena! Parcela ideal: ${formatBRL(res.parcelaIdeal)}/mês.`);
    } else {
      showMsg('Não foi possível criar a caixinha agora.');
    }
  }

  async function handleSendShareToGreena(gasto) {
    const split = Array.isArray(gasto.dividir_entre) && gasto.dividir_entre.length ? gasto.dividir_entre : ['Eu'];
    const share = Math.round((Number(gasto.valor) / split.length) * 100) / 100;
    const ok = await lancarContaNoGreena(gasto.descricao, share);
    showMsg(ok ? `Sua parte (${formatBRL(share)}) foi lançada nas Contas do Mês do Greena!` : 'Erro ao lançar no Greena.');
  }

  // ==================== TELA DE DETALHE DA VIAGEM ====================
  if (activeTrip) {
    const travelers = Array.isArray(activeTrip.viajantes) && activeTrip.viajantes.length ? activeTrip.viajantes : ['Eu'];
    const totalGasto = tripExpenses.reduce((s, g) => s + Number(g.valor || 0), 0);
    const { transfers } = computeSettlements(tripExpenses, travelers);
    const meses = monthsUntil(activeTrip.data_inicio);
    const orcamento = Number(activeTrip.orcamento_estimado) || 0;
    const restanteMeta = linkedMeta ? Math.max(0, Number(linkedMeta.valor_alvo) - Number(linkedMeta.valor_atual)) : orcamento;
    const parcelaIdeal = Math.ceil(restanteMeta / meses);
    const pctMeta = linkedMeta && Number(linkedMeta.valor_alvo) > 0
      ? Math.min(100, Math.round((Number(linkedMeta.valor_atual) / Number(linkedMeta.valor_alvo)) * 100))
      : 0;

    return (
      <div style={{ minHeight: '100vh', backgroundColor: IG.bg, color: IG.text, paddingBottom: 88 }}>
        <style>{INTERGO_CSS}</style>

        {/* HEADER DA VIAGEM */}
        <header style={{ background: IG.headerBg, color: '#FFF', borderBottomLeftRadius: 26, borderBottomRightRadius: 26, paddingBottom: 22 }}>
          <div style={{ maxWidth: 450, margin: '0 auto', padding: '14px 16px 0' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <button
                type="button"
                onClick={() => setSelectedTripId(null)}
                style={{
                  width: 34, height: 34, borderRadius: 11, border: '1px solid rgba(255,255,255,0.28)',
                  background: 'rgba(255,255,255,0.14)', color: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                }}
              >
                <ArrowLeft size={16} />
              </button>

              <span style={{ fontSize: '0.72rem', fontWeight: 800, background: 'rgba(255,255,255,0.18)', padding: '4px 10px', borderRadius: 99 }}>
                {activeTrip.duracao_dias} dias · {travelers.length} {travelers.length === 1 ? 'viajante' : 'viajantes'}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: '2rem' }}>{activeTrip.emoji || '✈️'}</span>
              <div>
                <h1 style={{ fontSize: '1.22rem', fontWeight: 900, margin: 0, lineHeight: 1.15 }}>{activeTrip.titulo}</h1>
                <div style={{ fontSize: '0.76rem', color: 'rgba(255,255,255,0.88)', marginTop: 2 }}>
                  {activeTrip.cidade_principal ? `${activeTrip.cidade_principal} · ` : ''}{activeTrip.pais}
                </div>
              </div>
            </div>
          </div>
        </header>

        <div style={{ maxWidth: 450, margin: '14px auto 0', padding: '0 16px' }}>
          {toast && (
            <div style={{
              marginBottom: 12, padding: '10px 14px', borderRadius: 14,
              backgroundColor: IG.emeraldSoft, border: '1px solid #A7F3D0',
              color: '#065F46', fontSize: '0.76rem', fontWeight: 800, textAlign: 'center',
            }}>
              {toast}
            </div>
          )}

          {/* 5 ABAS DA VIAGEM (INCLUINDO GUIA / BRIEFING DO PAÍS) */}
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 4,
            padding: 4, borderRadius: 15, backgroundColor: '#FFF', border: `1px solid ${IG.border}`, marginBottom: 14,
          }}>
            {[
              { id: 'guia', label: 'Guia', Icon: Globe2 },
              { id: 'roteiro', label: 'Roteiro', Icon: Calendar },
              { id: 'mapa', label: 'Mapa', Icon: Map },
              { id: 'gastos', label: 'Gastos', Icon: Receipt },
              { id: 'greena', label: 'Greena', Icon: PiggyBank },
            ].map(({ id, label, Icon }) => {
              const active = tripTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTripTab(id)}
                  style={{
                    padding: '8px 2px', borderRadius: 11, border: 'none', cursor: 'pointer',
                    background: active ? (id === 'greena' ? IG.orange : IG.blue) : 'transparent',
                    color: active ? '#FFF' : IG.muted,
                    fontSize: '0.68rem', fontWeight: 800,
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
                  }}
                >
                  <Icon size={14} />
                  {label}
                </button>
              );
            })}
          </div>

          {/* ─── ABA 0: BRIEFING / GUIA DO PAÍS ─── */}
          {tripTab === 'guia' && (
            <CountryBriefingCard briefing={getCountryBriefing(activeTrip.pais)} />
          )}

          {/* ─── ABA 1: ROTEIRO DIA A DIA ─── */}
          {tripTab === 'roteiro' && (
            <div style={{ animation: 'igFadeUp 0.25s ease' }}>
              {/* Seletor de dias */}
              <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 10, marginBottom: 10 }}>
                {Array.from({ length: activeTrip.duracao_dias }).map((_, i) => {
                  const d = i + 1;
                  const count = tripItems.filter((it) => it.dia === d).length;
                  const active = selectedDay === d;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSelectedDay(d)}
                      style={{
                        padding: '8px 13px', borderRadius: 13, flexShrink: 0, cursor: 'pointer',
                        border: `1px solid ${active ? IG.blue : IG.border}`,
                        backgroundColor: active ? IG.blue : '#FFF',
                        color: active ? '#FFF' : IG.textSecondary,
                        fontSize: '0.76rem', fontWeight: 800,
                      }}
                    >
                      Dia {d}{count > 0 ? ` (${count})` : ''}
                    </button>
                  );
                })}
              </div>

              {/* Ações: + Local | Importar Reserva */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14 }}>
                <button
                  type="button"
                  onClick={() => setShowAddStop((s) => !s)}
                  style={{
                    padding: '10px', borderRadius: 13, border: 'none', background: IG.headerBg,
                    color: '#FFF', fontSize: '0.78rem', fontWeight: 800, cursor: 'pointer',
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  }}
                >
                  <Plus size={15} /> Adicionar local
                </button>
                <button
                  type="button"
                  onClick={() => setShowImport(true)}
                  style={{
                    padding: '10px', borderRadius: 13, border: `1px solid ${IG.blueBorder}`,
                    backgroundColor: IG.blueSoft, color: IG.blueDark, fontSize: '0.78rem', fontWeight: 800, cursor: 'pointer',
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  }}
                >
                  <FileText size={15} /> Importar reserva
                </button>
              </div>

              {/* Form rápido de adicionar local */}
              {showAddStop && (
                <form onSubmit={handleAddStop} style={{
                  backgroundColor: '#FFF', border: `1px solid ${IG.blueBorder}`, borderRadius: 18,
                  padding: '14px', marginBottom: 14, display: 'flex', flexDirection: 'column', gap: 9,
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 900, color: IG.text }}>Novo local · Dia {selectedDay}</span>
                    <button type="button" onClick={() => setShowAddStop(false)} style={{ background: 'none', border: 'none', color: IG.muted, cursor: 'pointer' }}><X size={16} /></button>
                  </div>
                  <input
                    required
                    placeholder="Nome (ex: Templo Wat Pho, Hotel, Restaurante...)"
                    value={newStop.titulo}
                    onChange={(e) => setNewStop({ ...newStop, titulo: e.target.value })}
                    style={{ width: '100%', padding: '10px', borderRadius: 11, border: `1px solid ${IG.borderStrong}`, fontSize: '0.82rem', boxSizing: 'border-box' }}
                  />
                  <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 0.7fr', gap: 8 }}>
                    <select
                      value={newStop.categoria}
                      onChange={(e) => setNewStop({ ...newStop, categoria: e.target.value })}
                      style={{ padding: '9px', borderRadius: 11, border: `1px solid ${IG.borderStrong}`, fontSize: '0.78rem', fontWeight: 700 }}
                    >
                      {Object.entries(CATEGORY_META).map(([k, v]) => (
                        <option key={k} value={k}>{v.emoji} {v.label}</option>
                      ))}
                    </select>
                    <input
                      type="time"
                      value={newStop.horario}
                      onChange={(e) => setNewStop({ ...newStop, horario: e.target.value })}
                      style={{ padding: '9px', borderRadius: 11, border: `1px solid ${IG.borderStrong}`, fontSize: '0.78rem', fontWeight: 700 }}
                    />
                  </div>
                  <input
                    placeholder="Endereço ou bairro (opcional)"
                    value={newStop.endereco}
                    onChange={(e) => setNewStop({ ...newStop, endereco: e.target.value })}
                    style={{ width: '100%', padding: '9px 10px', borderRadius: 11, border: `1px solid ${IG.borderStrong}`, fontSize: '0.78rem', boxSizing: 'border-box' }}
                  />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <input
                      type="number"
                      placeholder="Custo estimado (R$)"
                      value={newStop.custo_estimado}
                      onChange={(e) => setNewStop({ ...newStop, custo_estimado: e.target.value })}
                      style={{ padding: '9px 10px', borderRadius: 11, border: `1px solid ${IG.borderStrong}`, fontSize: '0.78rem', boxSizing: 'border-box' }}
                    />
                    <input
                      placeholder="Código reserva (opcional)"
                      value={newStop.codigo_reserva}
                      onChange={(e) => setNewStop({ ...newStop, codigo_reserva: e.target.value })}
                      style={{ padding: '9px 10px', borderRadius: 11, border: `1px solid ${IG.borderStrong}`, fontSize: '0.78rem', boxSizing: 'border-box' }}
                    />
                  </div>
                  <button
                    type="submit"
                    style={{ padding: '11px', borderRadius: 12, border: 'none', background: IG.headerBg, color: '#FFF', fontWeight: 800, cursor: 'pointer' }}
                  >
                    Salvar no Dia {selectedDay}
                  </button>
                </form>
              )}

              {/* Lista de locais do dia */}
              {dayItems.length === 0 ? (
                <div style={{
                  padding: '24px 16px', borderRadius: 18, backgroundColor: '#FFF',
                  border: `1px dashed ${IG.borderStrong}`, textAlign: 'center', color: IG.muted, fontSize: '0.8rem',
                }}>
                  Dia {selectedDay} livre! Adicione uma atração, restaurante, hotel ou importe uma reserva acima.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                  {dayItems.map((it) => {
                    const meta = CATEGORY_META[it.categoria] || CATEGORY_META.ponto_turistico;
                    return (
                      <div
                        key={it.id}
                        style={{
                          backgroundColor: '#FFF', border: `1px solid ${it.concluido ? '#A7F3D0' : IG.border}`,
                          borderRadius: 17, padding: '12px 13px',
                          display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10,
                        }}
                      >
                        <div style={{ display: 'flex', gap: 10, minWidth: 0, flex: 1 }}>
                          <button
                            type="button"
                            onClick={() => toggleItemRoteiro(it.id)}
                            style={{ background: 'none', border: 'none', padding: 0, marginTop: 2, cursor: 'pointer', flexShrink: 0 }}
                          >
                            {it.concluido ? <CheckCircle2 size={20} color={IG.emerald} /> : <Circle size={20} color={IG.borderStrong} />}
                          </button>

                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 3 }}>
                              <span style={{ fontSize: '0.68rem', fontWeight: 900, color: IG.blueDark }}>{it.horario || '09:00'}</span>
                              <span style={{
                                fontSize: '0.64rem', fontWeight: 800, padding: '2px 7px', borderRadius: 99,
                                backgroundColor: meta.bg, color: meta.color,
                              }}>
                                {meta.emoji} {meta.label}
                              </span>
                              {it.codigo_reserva && (
                                <span style={{
                                  fontSize: '0.62rem', fontWeight: 800, padding: '2px 7px', borderRadius: 99,
                                  backgroundColor: '#F1F5F9', color: IG.textSecondary,
                                }}>
                                  #{it.codigo_reserva}
                                </span>
                              )}
                            </div>

                            <div style={{
                              fontSize: '0.88rem', fontWeight: 800, color: IG.text,
                              textDecoration: it.concluido ? 'line-through' : 'none',
                            }}>
                              {it.titulo}
                            </div>

                            {(it.endereco || Number(it.custo_estimado) > 0) && (
                              <div style={{ fontSize: '0.7rem', color: IG.muted, marginTop: 3, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                {it.endereco && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><MapPin size={10} /> {it.endereco}</span>}
                                {Number(it.custo_estimado) > 0 && <strong style={{ color: IG.textSecondary }}>{formatBRL(it.custo_estimado)}</strong>}
                              </div>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => removerItemRoteiro(it.id)}
                          style={{ background: 'none', border: 'none', color: IG.hint, cursor: 'pointer', padding: 4 }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ─── ABA 2: MAPA INTERATIVO ─── */}
          {tripTab === 'mapa' && <TripMapView viagem={activeTrip} itens={tripItems} />}

          {/* ─── ABA 3: DIVISÃO DE GASTOS ENTRE VIAJANTES ─── */}
          {tripTab === 'gastos' && (
            <div style={{ animation: 'igFadeUp 0.25s ease', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Viajantes */}
              <div style={{ backgroundColor: '#FFF', border: `1px solid ${IG.border}`, borderRadius: 18, padding: '14px' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 900, color: IG.text, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 9 }}>
                  <Users size={15} color={IG.blue} /> Viajantes ({travelers.length})
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                  {travelers.map((p) => (
                    <span key={p} style={{ padding: '4px 10px', borderRadius: 99, background: IG.blueSoft, color: IG.blueDark, fontSize: '0.72rem', fontWeight: 800 }}>
                      {p}
                    </span>
                  ))}
                </div>
                <form onSubmit={handleAddTraveler} style={{ display: 'flex', gap: 6 }}>
                  <input
                    value={newTraveler}
                    onChange={(e) => setNewTraveler(e.target.value)}
                    placeholder="Adicionar amigo/viajante..."
                    style={{ flex: 1, padding: '8px 10px', borderRadius: 10, border: `1px solid ${IG.borderStrong}`, fontSize: '0.78rem' }}
                  />
                  <button type="submit" style={{ padding: '8px 12px', borderRadius: 10, border: 'none', background: IG.blue, color: '#FFF', fontSize: '0.74rem', fontWeight: 800, cursor: 'pointer' }}>
                    + Add
                  </button>
                </form>
              </div>

              {/* Acerto automático: Quem deve para quem */}
              <div style={{ backgroundColor: '#FFF', border: `1px solid ${IG.border}`, borderRadius: 18, padding: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 900, color: IG.text }}>Total da viagem</span>
                  <strong style={{ fontSize: '1rem', color: IG.blueDark }}>{formatBRL(totalGasto)}</strong>
                </div>
                {transfers.length === 0 ? (
                  <div style={{ fontSize: '0.74rem', color: IG.muted }}>Tudo quitado ou sem gastos divididos ainda.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {transfers.map((t, i) => (
                      <div key={i} style={{ padding: '8px 10px', borderRadius: 11, backgroundColor: IG.orangeSoft, border: '1px solid #FED7AA', display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', fontWeight: 800, color: '#9A3412' }}>
                        <span>{t.from} → paga para {t.to}</span>
                        <span>{formatBRL(t.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Form novo gasto */}
              <form onSubmit={handleAddExpense} style={{ backgroundColor: '#FFF', border: `1px solid ${IG.border}`, borderRadius: 18, padding: '14px', display: 'flex', flexDirection: 'column', gap: 9 }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 900, color: IG.text }}>Registrar gasto para dividir</span>
                <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 0.8fr', gap: 8 }}>
                  <input
                    required
                    placeholder="Ex: Hotel Bangkok, Jantar..."
                    value={newExpense.descricao}
                    onChange={(e) => setNewExpense({ ...newExpense, descricao: e.target.value })}
                    style={{ padding: '9px 10px', borderRadius: 10, border: `1px solid ${IG.borderStrong}`, fontSize: '0.8rem' }}
                  />
                  <input
                    required
                    type="number"
                    step="0.01"
                    placeholder="R$ Valor"
                    value={newExpense.valor}
                    onChange={(e) => setNewExpense({ ...newExpense, valor: e.target.value })}
                    style={{ padding: '9px 10px', borderRadius: 10, border: `1px solid ${IG.borderStrong}`, fontSize: '0.8rem' }}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: IG.muted }}>Pago por:</span>
                  <select
                    value={newExpense.pago_por}
                    onChange={(e) => setNewExpense({ ...newExpense, pago_por: e.target.value })}
                    style={{ flex: 1, padding: '7px 10px', borderRadius: 9, border: `1px solid ${IG.borderStrong}`, fontSize: '0.78rem', fontWeight: 700 }}
                  >
                    {travelers.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <button type="submit" style={{ padding: '11px', borderRadius: 12, border: 'none', background: IG.headerBg, color: '#FFF', fontWeight: 800, cursor: 'pointer' }}>
                  + Dividir gasto entre {travelers.length} {travelers.length === 1 ? 'pessoa' : 'pessoas'}
                </button>
              </form>

              {/* Lista de gastos */}
              {tripExpenses.map((g) => {
                const split = Array.isArray(g.dividir_entre) && g.dividir_entre.length ? g.dividir_entre : travelers;
                const each = Number(g.valor) / split.length;
                return (
                  <div key={g.id} style={{ backgroundColor: '#FFF', border: `1px solid ${IG.border}`, borderRadius: 16, padding: '12px 13px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                      <div>
                        <div style={{ fontSize: '0.84rem', fontWeight: 800, color: IG.text }}>{g.descricao}</div>
                        <div style={{ fontSize: '0.7rem', color: IG.muted, marginTop: 2 }}>
                          Pago por <strong>{g.pago_por}</strong> · {formatBRL(each)} por pessoa
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <strong style={{ fontSize: '0.88rem', color: IG.text }}>{formatBRL(g.valor)}</strong>
                        <button type="button" onClick={() => removerGasto(g.id)} style={{ background: 'none', border: 'none', color: IG.hint, cursor: 'pointer' }}><Trash2 size={14} /></button>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSendShareToGreena(g)}
                      style={{
                        marginTop: 9, padding: '6px 10px', borderRadius: 9,
                        border: '1px solid #FED7AA', backgroundColor: IG.orangeSoft, color: IG.orange,
                        fontSize: '0.7rem', fontWeight: 800, cursor: 'pointer',
                      }}
                    >
                      Lançar minha parte ({formatBRL(each)}) no Greena →
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* ─── ABA 4: CAIXINHA AUTOMÁTICA NO GREENA ─── */}
          {tripTab === 'greena' && (
            <div style={{ animation: 'igFadeUp 0.25s ease', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{
                background: 'linear-gradient(145deg, #FFF7ED 0%, #FFFFFF 100%)',
                border: '1.5px solid #FDBA74',
                borderRadius: 22,
                padding: '18px 16px',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <img src="/logo-greena.png" alt="Greena" style={{ width: 34, height: 34, borderRadius: 10, objectFit: 'cover' }} />
                    <div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 900, color: '#9A3412' }}>Caixinha no Greena</div>
                      <div style={{ fontSize: '0.7rem', color: '#C2410C', fontWeight: 600 }}>
                        {linkedMeta ? 'Conectada em tempo real' : 'Cálculo automático até a data da viagem'}
                      </div>
                    </div>
                  </div>
                  <span style={{ fontSize: '0.72rem', fontWeight: 900, color: IG.orange, background: '#FFEDD5', padding: '4px 9px', borderRadius: 99 }}>
                    {meses} {meses === 1 ? 'mês' : 'meses'}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
                  <div style={{ background: '#FFF', borderRadius: 14, padding: '11px', border: '1px solid #FED7AA' }}>
                    <div style={{ fontSize: '0.68rem', color: IG.muted, fontWeight: 700 }}>Orçamento alvo</div>
                    <div style={{ fontSize: '1.08rem', fontWeight: 900, color: IG.text, marginTop: 2 }}>
                      {formatBRL(linkedMeta ? linkedMeta.valor_alvo : orcamento)}
                    </div>
                  </div>
                  <div style={{ background: '#FFF', borderRadius: 14, padding: '11px', border: '1px solid #FED7AA' }}>
                    <div style={{ fontSize: '0.68rem', color: IG.orange, fontWeight: 800 }}>Parcela mensal ideal</div>
                    <div style={{ fontSize: '1.08rem', fontWeight: 900, color: IG.orange, marginTop: 2 }}>
                      {formatBRL(parcelaIdeal)}/mês
                    </div>
                  </div>
                </div>

                {linkedMeta ? (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', fontWeight: 800, color: '#9A3412', marginBottom: 5 }}>
                      <span>Guardado: {formatBRL(linkedMeta.valor_atual)}</span>
                      <span>{pctMeta}%</span>
                    </div>
                    <div style={{ height: 9, borderRadius: 99, background: '#FFEDD5', overflow: 'hidden', marginBottom: 14 }}>
                      <div style={{ height: '100%', width: `${pctMeta}%`, background: 'linear-gradient(90deg, #F97316, #EA580C)', borderRadius: 99 }} />
                    </div>
                    {onNavigateApp && (
                      <button
                        type="button"
                        onClick={() => onNavigateApp('greena')}
                        style={{
                          width: '100%', padding: '13px', borderRadius: 14, border: 'none',
                          background: 'linear-gradient(135deg, #F97316, #EA580C)', color: '#FFF',
                          fontSize: '0.86rem', fontWeight: 900, cursor: 'pointer',
                          display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                        }}
                      >
                        Fazer aporte no Greena <ExternalLink size={15} />
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleCreateGreenaBox}
                    style={{
                      width: '100%', padding: '14px', borderRadius: 14, border: 'none',
                      background: 'linear-gradient(135deg, #F97316, #EA580C)', color: '#FFF',
                      fontSize: '0.88rem', fontWeight: 900, cursor: 'pointer',
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                      boxShadow: '0 8px 20px rgba(234, 88, 12, 0.28)',
                    }}
                  >
                    <PiggyBank size={17} /> Criar Caixinha Automática no Greena
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {showImport && (
          <ImportReservationModal
            duracaoDias={activeTrip.duracao_dias}
            defaultDay={selectedDay}
            onImport={(item) => adicionarItemRoteiro(activeTrip.id, item)}
            onClose={() => setShowImport(false)}
          />
        )}
      </div>
    );
  }

  // ==================== TELA DE BRIEFING DO PAÍS-META (ANTES DE CRIAR) ====================
  if (previewTemplate) {
    const briefing = COUNTRY_BRIEFINGS[previewTemplate.id] || getCountryBriefing(previewTemplate.pais);
    return (
      <div style={{ minHeight: '100vh', backgroundColor: IG.bg, color: IG.text, paddingBottom: 48 }}>
        <style>{INTERGO_CSS}</style>
        <header style={{ background: IG.headerBg, color: '#FFF', padding: '14px 16px' }}>
          <div style={{ maxWidth: 450, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              onClick={() => setPreviewTemplate(null)}
              style={{
                width: 34, height: 34, borderRadius: 11, border: '1px solid rgba(255,255,255,0.28)',
                background: 'rgba(255,255,255,0.14)', color: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
              }}
            >
              <ArrowLeft size={16} />
            </button>
            <div>
              <h1 style={{ fontSize: '1.08rem', fontWeight: 900, margin: 0 }}>Briefing · {previewTemplate.pais}</h1>
              <span style={{ fontSize: '0.66rem', color: 'rgba(255,255,255,0.85)' }}>
                {previewTemplate.duracao_dias} dias · Orçamento base {formatBRL(previewTemplate.orcamento_estimado)}
              </span>
            </div>
          </div>
        </header>
        <div style={{ maxWidth: 450, margin: '14px auto 0', padding: '0 16px' }}>
          <CountryBriefingCard
            briefing={briefing}
            onCreateTrip={() => handleCreateFromTemplate(previewTemplate)}
            createLabel={`Criar viagem ${previewTemplate.titulo} (${previewTemplate.itens.length} pontos no mapa)`}
          />
        </div>
      </div>
    );
  }

  // ==================== TELA INICIAL: LISTA DE VIAGENS + PAÍSES-META ====================
  return (
    <div style={{ minHeight: '100vh', backgroundColor: IG.bg, color: IG.text, paddingBottom: 48 }}>
      <style>{INTERGO_CSS}</style>

      <header style={{ background: IG.headerBg, color: '#FFF', borderBottomLeftRadius: 28, borderBottomRightRadius: 28, paddingBottom: 36 }}>
        <div style={{ maxWidth: 450, margin: '0 auto', padding: '14px 16px 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              onClick={onBack}
              aria-label="Voltar ao Hub"
              style={{
                width: 34, height: 34, borderRadius: 11, border: '1px solid rgba(255,255,255,0.28)',
                background: 'rgba(255,255,255,0.14)', color: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
              }}
            >
              <ArrowLeft size={16} />
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Plane size={18} color="#FFF" />
              </div>
              <div>
                <h1 style={{ fontSize: '1.14rem', fontWeight: 900, margin: 0, lineHeight: 1.05 }}>InterGo</h1>
                <span style={{ fontSize: '0.64rem', color: 'rgba(255,255,255,0.86)', fontWeight: 600 }}>Viagens conectadas ao Greena</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowNewTrip((s) => !s)}
            style={{
              padding: '7px 12px', borderRadius: 99, border: 'none', background: '#FFF', color: IG.blueDark,
              fontSize: '0.74rem', fontWeight: 900, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4,
            }}
          >
            <Plus size={14} /> Nova
          </button>
        </div>
      </header>

      <div style={{ maxWidth: 450, margin: '-24px auto 0', padding: '0 16px' }}>
        {toast && (
          <div style={{ marginBottom: 12, padding: '10px 14px', borderRadius: 14, backgroundColor: IG.emeraldSoft, border: '1px solid #A7F3D0', color: '#065F46', fontSize: '0.76rem', fontWeight: 800, textAlign: 'center' }}>
            {toast}
          </div>
        )}

        {/* FORM NOVA VIAGEM PERSONALIZADA */}
        {showNewTrip && (
          <form onSubmit={handleCreateCustomTrip} style={{
            backgroundColor: '#FFF', borderRadius: 22, padding: '16px', marginBottom: 16,
            border: `1px solid ${IG.blueBorder}`, boxShadow: '0 12px 28px rgba(15,23,42,0.08)',
            display: 'flex', flexDirection: 'column', gap: 10,
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.88rem', fontWeight: 900, color: IG.text }}>Criar Nova Viagem</span>
              <button type="button" onClick={() => setShowNewTrip(false)} style={{ background: 'none', border: 'none', color: IG.muted, cursor: 'pointer' }}><X size={16} /></button>
            </div>
            <input required placeholder="Nome da viagem (ex: Tailândia 2027)" value={newTrip.titulo} onChange={(e) => setNewTrip({ ...newTrip, titulo: e.target.value })} style={{ padding: '10px', borderRadius: 11, border: `1px solid ${IG.borderStrong}`, fontSize: '0.82rem' }} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <input required placeholder="País" value={newTrip.pais} onChange={(e) => setNewTrip({ ...newTrip, pais: e.target.value })} style={{ padding: '9px 10px', borderRadius: 11, border: `1px solid ${IG.borderStrong}`, fontSize: '0.8rem' }} />
              <input placeholder="Cidades" value={newTrip.cidade_principal} onChange={(e) => setNewTrip({ ...newTrip, cidade_principal: e.target.value })} style={{ padding: '9px 10px', borderRadius: 11, border: `1px solid ${IG.borderStrong}`, fontSize: '0.8rem' }} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 0.7fr 1fr', gap: 8 }}>
              <input type="date" value={newTrip.data_inicio} onChange={(e) => setNewTrip({ ...newTrip, data_inicio: e.target.value })} style={{ padding: '8px', borderRadius: 11, border: `1px solid ${IG.borderStrong}`, fontSize: '0.74rem' }} />
              <input type="number" min="1" max="60" placeholder="Dias" value={newTrip.duracao_dias} onChange={(e) => setNewTrip({ ...newTrip, duracao_dias: Number(e.target.value) || 7 })} style={{ padding: '8px', borderRadius: 11, border: `1px solid ${IG.borderStrong}`, fontSize: '0.8rem' }} />
              <input type="number" placeholder="Orçamento R$" value={newTrip.orcamento_estimado} onChange={(e) => setNewTrip({ ...newTrip, orcamento_estimado: Number(e.target.value) || 0 })} style={{ padding: '8px', borderRadius: 11, border: `1px solid ${IG.borderStrong}`, fontSize: '0.8rem' }} />
            </div>
            <input placeholder="Viajantes separados por vírgula (ex: Eu, Ana)" value={newTrip.viajantesText} onChange={(e) => setNewTrip({ ...newTrip, viajantesText: e.target.value })} style={{ padding: '9px 10px', borderRadius: 11, border: `1px solid ${IG.borderStrong}`, fontSize: '0.8rem' }} />
            <button type="submit" style={{ padding: '12px', borderRadius: 13, border: 'none', background: IG.headerBg, color: '#FFF', fontWeight: 900, cursor: 'pointer' }}>
              Criar Viagem
            </button>
          </form>
        )}

        {/* PAÍSES-META PRONTOS COM FOTO & BRIEFING: TAILÂNDIA, CHINA E BOLÍVIA */}
        <section style={{
          backgroundColor: '#FFF', borderRadius: 22, padding: '15px', marginBottom: 16,
          border: `1px solid ${IG.border}`, boxShadow: '0 8px 24px rgba(15,23,42,0.05)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={15} color={IG.blue} />
              <span style={{ fontSize: '0.84rem', fontWeight: 900, color: IG.text }}>Países-Meta · Briefing</span>
            </div>
            <span style={{ fontSize: '0.66rem', color: IG.muted, fontWeight: 700 }}>Toque para explorar</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            {DESTINATION_TEMPLATES.map((tpl) => {
              const brief = COUNTRY_BRIEFINGS[tpl.id];
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setPreviewTemplate(tpl)}
                  style={{
                    padding: 0, borderRadius: 16, cursor: 'pointer', textAlign: 'left',
                    border: `1px solid ${IG.border}`, backgroundColor: '#FFF', overflow: 'hidden',
                    display: 'flex', flexDirection: 'column',
                  }}
                >
                  <div style={{ position: 'relative', width: '100%', height: 68 }}>
                    <img
                      src={brief?.image}
                      alt={tpl.pais}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                    <span style={{
                      position: 'absolute', top: 5, right: 6, fontSize: '1.05rem',
                      filter: 'drop-shadow(0 1px 4px rgba(0,0,0,0.5))',
                    }}>
                      {tpl.emoji}
                    </span>
                  </div>
                  <div style={{ padding: '7px 8px 8px' }}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 900, color: IG.text }}>{tpl.pais}</div>
                    <div style={{ fontSize: '0.62rem', color: IG.blueDark, fontWeight: 800, marginTop: 1 }}>
                      {tpl.duracao_dias}d · Guia
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* MINHAS VIAGENS */}
        <h2 style={{ fontSize: '0.92rem', fontWeight: 900, color: IG.text, marginBottom: 10 }}>
          Suas Viagens ({viagens.length})
        </h2>

        {loading ? (
          <div style={{ padding: 24, textAlign: 'center', color: IG.muted, fontSize: '0.82rem' }}>Carregando viagens...</div>
        ) : viagens.length === 0 ? (
          <div style={{
            padding: '26px 16px', borderRadius: 20, backgroundColor: '#FFF',
            border: `1px dashed ${IG.borderStrong}`, textAlign: 'center', color: IG.muted, fontSize: '0.8rem', lineHeight: 1.5,
          }}>
            Toque em <strong>Tailândia</strong>, <strong>China</strong> ou <strong>Bolívia</strong> acima para gerar seu primeiro roteiro completo com mapa e caixinha no Greena!
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            {viagens.map((v) => {
              const daysLeft = daysUntilDate(v.data_inicio);
              const countLocais = itens.filter((i) => i.viagem_id === v.id).length;
              const meta = v.greena_meta_id ? greenaMetas.find((m) => m.id === v.greena_meta_id) : null;
              const meses = monthsUntil(v.data_inicio);
              const parcela = Math.ceil((Number(v.orcamento_estimado) || 0) / meses);

              return (
                <div
                  key={v.id}
                  onClick={() => { setSelectedTripId(v.id); setSelectedDay(1); setTripTab('roteiro'); }}
                  style={{
                    backgroundColor: '#FFF', border: `1px solid ${IG.border}`, borderRadius: 20,
                    padding: '14px 15px', cursor: 'pointer', boxShadow: '0 6px 16px rgba(15,23,42,0.04)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: '1.8rem' }}>{v.emoji || '✈️'}</span>
                      <div>
                        <div style={{ fontSize: '0.96rem', fontWeight: 900, color: IG.text }}>{v.titulo}</div>
                        <div style={{ fontSize: '0.72rem', color: IG.muted }}>
                          {v.duracao_dias} dias · {countLocais} locais no roteiro
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); removerViagem(v.id); }}
                      style={{ background: 'none', border: 'none', color: IG.hint, cursor: 'pointer', padding: 4 }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, paddingTop: 10, borderTop: `1px solid ${IG.border}` }}>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {daysLeft !== null && daysLeft >= 0 && (
                        <span style={{ fontSize: '0.68rem', fontWeight: 800, padding: '3px 8px', borderRadius: 99, background: IG.blueSoft, color: IG.blueDark }}>
                          Faltam {daysLeft}d
                        </span>
                      )}
                      <span style={{ fontSize: '0.68rem', fontWeight: 800, padding: '3px 8px', borderRadius: 99, background: IG.orangeSoft, color: IG.orange }}>
                        {meta ? `Greena: ${formatBRL(meta.valor_atual)}` : `Ideal: ${formatBRL(parcela)}/mês`}
                      </span>
                    </div>
                    <span style={{ fontSize: '0.74rem', fontWeight: 900, color: IG.blue, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      Abrir <ArrowRight size={13} />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
