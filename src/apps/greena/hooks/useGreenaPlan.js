import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../../../lib/supabaseClient';
import { currentMonthRef, shiftMonthRef } from '../lib/theme';

export function useGreenaPlan(user) {
  const userId = user?.id || null;

  const [mesRef, setMesRef] = useState(currentMonthRef);
  const [loading, setLoading] = useState(true);
  const [entradas, setEntradas] = useState([]);
  const [contasPagar, setContasPagar] = useState([]);
  const [metas, setMetas] = useState([]);
  const [dividas, setDividas] = useState([]);

  const carregar = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [resEnt, resContas, resMetas, resDiv] = await Promise.all([
      supabase.from('greena_entradas_mes').select('*').eq('user_id', userId).eq('mes_ref', mesRef).order('created_at', { ascending: true }),
      supabase.from('greena_contas_pagar').select('*').eq('user_id', userId).eq('mes_ref', mesRef).order('pago', { ascending: true }).order('dia_vencimento', { ascending: true }),
      supabase.from('greena_metas').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      supabase.from('greena_dividas').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    ]);

    setEntradas(resEnt.data || []);
    setContasPagar(resContas.data || []);
    setMetas(resMetas.data || []);
    setDividas(resDiv.data || []);
    setLoading(false);
  }, [userId, mesRef]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  // ── ENTRADAS (Salário + Rendas Extras: provas, dev, etc.) ──
  const adicionarEntrada = useCallback(async ({ titulo, tipo, valor, recebido = true }) => {
    if (!userId) return;
    const { data } = await supabase
      .from('greena_entradas_mes')
      .insert([{ user_id: userId, mes_ref: mesRef, titulo, tipo, valor: Number(valor), recebido }])
      .select()
      .single();
    if (data) setEntradas((prev) => [...prev, data]);
  }, [userId, mesRef]);

  const toggleEntradaRecebida = useCallback(async (entrada) => {
    const { data } = await supabase
      .from('greena_entradas_mes')
      .update({ recebido: !entrada.recebido })
      .eq('id', entrada.id)
      .select()
      .single();
    if (data) setEntradas((prev) => prev.map((e) => (e.id === data.id ? data : e)));
  }, []);

  const removerEntrada = useCallback(async (id) => {
    const { error } = await supabase.from('greena_entradas_mes').delete().eq('id', id);
    if (!error) setEntradas((prev) => prev.filter((e) => e.id !== id));
  }, []);

  // ── CONTAS A PAGAR NO DIA DO PAGAMENTO ──
  const adicionarConta = useCallback(async ({ titulo, valor, diaVencimento, recorrente = true }) => {
    if (!userId) return;
    const { data } = await supabase
      .from('greena_contas_pagar')
      .insert([{
        user_id: userId,
        mes_ref: mesRef,
        titulo,
        valor: Number(valor),
        dia_vencimento: diaVencimento ? Number(diaVencimento) : null,
        recorrente,
        pago: false,
      }])
      .select()
      .single();
    if (data) setContasPagar((prev) => [...prev, data]);
  }, [userId, mesRef]);

  const toggleContaPaga = useCallback(async (conta) => {
    const nextPago = !conta.pago;
    const { data } = await supabase
      .from('greena_contas_pagar')
      .update({ pago: nextPago, pago_em: nextPago ? new Date().toISOString() : null })
      .eq('id', conta.id)
      .select()
      .single();
    if (data) {
      setContasPagar((prev) =>
        prev.map((c) => (c.id === data.id ? data : c)).sort((a, b) => Number(a.pago) - Number(b.pago))
      );
    }
  }, []);

  const removerConta = useCallback(async (id) => {
    const { error } = await supabase.from('greena_contas_pagar').delete().eq('id', id);
    if (!error) setContasPagar((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const copiarContasMesAnterior = useCallback(async () => {
    if (!userId) return 0;
    const prevMes = shiftMonthRef(mesRef, -1);
    const { data: anteriores } = await supabase
      .from('greena_contas_pagar')
      .select('titulo, valor, dia_vencimento, recorrente')
      .eq('user_id', userId)
      .eq('mes_ref', prevMes)
      .eq('recorrente', true);

    if (!anteriores?.length) return 0;

    const novas = anteriores.map((c) => ({
      user_id: userId,
      mes_ref: mesRef,
      titulo: c.titulo,
      valor: c.valor,
      dia_vencimento: c.dia_vencimento,
      recorrente: true,
      pago: false,
    }));

    const { data: inseridas } = await supabase.from('greena_contas_pagar').insert(novas).select();
    if (inseridas) setContasPagar((prev) => [...prev, ...inseridas]);
    return inseridas?.length || 0;
  }, [userId, mesRef]);

  // ── CAIXINHAS / METAS (ex: Viagem Internacional 2027) ──
  const adicionarMeta = useCallback(async ({ nome, tipo = 'viagem', valorAlvo, valorAtual = 0, dataAlvo, icone = '✈️' }) => {
    if (!userId) return;
    const { data } = await supabase
      .from('greena_metas')
      .insert([{
        user_id: userId,
        nome,
        tipo,
        valor_alvo: Number(valorAlvo),
        valor_atual: Number(valorAtual) || 0,
        data_alvo: dataAlvo || null,
        icone,
        cor: '#F97316',
        status: 'ativa',
      }])
      .select()
      .single();
    if (data) setMetas((prev) => [data, ...prev]);
  }, [userId]);

  const aportarMeta = useCallback(async (meta, delta) => {
    const novoAtual = Math.max(0, Number(meta.valor_atual || 0) + Number(delta));
    const status = novoAtual >= Number(meta.valor_alvo) ? 'concluida' : 'ativa';
    const { data } = await supabase
      .from('greena_metas')
      .update({ valor_atual: novoAtual, status })
      .eq('id', meta.id)
      .select()
      .single();
    if (data) setMetas((prev) => prev.map((m) => (m.id === data.id ? data : m)));
  }, []);

  const removerMeta = useCallback(async (id) => {
    const { error } = await supabase.from('greena_metas').delete().eq('id', id);
    if (!error) setMetas((prev) => prev.filter((m) => m.id !== id));
  }, []);

  // ── DÍVIDAS & ACORDOS ──
  const adicionarDivida = useCallback(async ({ nome, tipo = 'outro', valorTotal, valorAcordo, valorParcela, statusNegociacao = 'negociar', observacao }) => {
    if (!userId) return;
    const { data } = await supabase
      .from('greena_dividas')
      .insert([{
        user_id: userId,
        nome,
        tipo,
        valor_total: Number(valorTotal),
        valor_acordo: valorAcordo ? Number(valorAcordo) : null,
        valor_pago: 0,
        valor_parcela: valorParcela ? Number(valorParcela) : null,
        status_negociacao: statusNegociacao,
        status: 'ativa',
        observacao: observacao || null,
      }])
      .select()
      .single();
    if (data) setDividas((prev) => [data, ...prev]);
  }, [userId]);

  const atualizarAcordoDivida = useCallback(async (divida, { valorAcordo, valorParcela, statusNegociacao }) => {
    const { data } = await supabase
      .from('greena_dividas')
      .update({
        valor_acordo: valorAcordo ? Number(valorAcordo) : divida.valor_acordo,
        valor_parcela: valorParcela ? Number(valorParcela) : divida.valor_parcela,
        status_negociacao: statusNegociacao || 'acordo_fechado',
      })
      .eq('id', divida.id)
      .select()
      .single();
    if (data) setDividas((prev) => prev.map((d) => (d.id === data.id ? data : d)));
  }, []);

  const abaterDivida = useCallback(async (divida, valorPagoAgora) => {
    const alvo = Number(divida.valor_acordo || divida.valor_total);
    const novoPago = Math.min(alvo, Number(divida.valor_pago || 0) + Number(valorPagoAgora));
    const quitada = novoPago >= alvo;
    const { data } = await supabase
      .from('greena_dividas')
      .update({
        valor_pago: novoPago,
        status: quitada ? 'quitada' : 'ativa',
        status_negociacao: quitada ? 'quitada' : divida.status_negociacao,
      })
      .eq('id', divida.id)
      .select()
      .single();
    if (data) setDividas((prev) => prev.map((d) => (d.id === data.id ? data : d)));
  }, []);

  const removerDivida = useCallback(async (id) => {
    const { error } = await supabase.from('greena_dividas').delete().eq('id', id);
    if (!error) setDividas((prev) => prev.filter((d) => d.id !== id));
  }, []);

  // ── CÁLCULOS DO MÊS EM TEMPO REAL ──
  const totaisMes = useMemo(() => {
    const totalEntradas = entradas.reduce((s, e) => s + Number(e.valor || 0), 0);
    const totalSalario = entradas.filter((e) => e.tipo === 'salario').reduce((s, e) => s + Number(e.valor || 0), 0);
    const totalExtras = totalEntradas - totalSalario;
    const totalContas = contasPagar.reduce((s, c) => s + Number(c.valor || 0), 0);
    const totalPago = contasPagar.filter((c) => c.pago).reduce((s, c) => s + Number(c.valor || 0), 0);
    const faltaPagar = totalContas - totalPago;
    const sobraLivre = totalEntradas - totalContas;
    const saldoAposPago = totalEntradas - totalPago;

    return {
      totalEntradas,
      totalSalario,
      totalExtras,
      totalContas,
      totalPago,
      faltaPagar,
      sobraLivre,
      saldoAposPago,
    };
  }, [entradas, contasPagar]);

  return {
    mesRef,
    setMesRef,
    loading,
    entradas,
    contasPagar,
    metas,
    dividas,
    totaisMes,
    recarregar: carregar,
    adicionarEntrada,
    toggleEntradaRecebida,
    removerEntrada,
    adicionarConta,
    toggleContaPaga,
    removerConta,
    copiarContasMesAnterior,
    adicionarMeta,
    aportarMeta,
    removerMeta,
    adicionarDivida,
    atualizarAcordoDivida,
    abaterDivida,
    removerDivida,
  };
}
