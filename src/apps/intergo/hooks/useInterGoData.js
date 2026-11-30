import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../../lib/supabaseClient';
import { monthsUntil } from '../lib/theme';

const LS_KEY = (userId) => `intergo_local_state_${userId}`;

function readLocal(userId) {
  try {
    const raw = localStorage.getItem(LS_KEY(userId));
    if (raw) return JSON.parse(raw);
  } catch { /* noop */ }
  return { viagens: [], itens: [], gastos: [] };
}

function writeLocal(userId, state) {
  try {
    localStorage.setItem(LS_KEY(userId), JSON.stringify(state));
  } catch { /* noop */ }
}

function makeUuid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `loc-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

// Algoritmo simples de "Quem paga para quem"
export function computeSettlements(gastos = [], viajantes = ['Eu']) {
  const people = Array.from(new Set(viajantes.length ? viajantes : ['Eu']));
  const balances = {};
  people.forEach((p) => { balances[p] = 0; });

  gastos.forEach((g) => {
    const val = Number(g.valor || 0);
    if (val <= 0) return;
    const payer = g.pago_por || people[0];
    const split = Array.isArray(g.dividir_entre) && g.dividir_entre.length ? g.dividir_entre : people;
    const share = val / split.length;
    if (balances[payer] === undefined) balances[payer] = 0;
    balances[payer] += val;
    split.forEach((p) => {
      if (balances[p] === undefined) balances[p] = 0;
      balances[p] -= share;
    });
  });

  const debtors = [];
  const creditors = [];
  Object.entries(balances).forEach(([person, bal]) => {
    if (bal < -0.01) debtors.push({ person, amount: -bal });
    else if (bal > 0.01) creditors.push({ person, amount: bal });
  });

  const transfers = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amount, creditors[j].amount);
    if (pay > 0.01) {
      transfers.push({
        from: debtors[i].person,
        to: creditors[j].person,
        amount: Math.round(pay * 100) / 100,
      });
    }
    debtors[i].amount -= pay;
    creditors[j].amount -= pay;
    if (debtors[i].amount <= 0.01) i += 1;
    if (creditors[j].amount <= 0.01) j += 1;
  }

  return { balances, transfers };
}

export function useInterGoData(user) {
  const userId = user?.id || null;
  const [loading, setLoading] = useState(true);
  const [cloudReady, setCloudReady] = useState(true);
  const [viagens, setViagens] = useState([]);
  const [itens, setItens] = useState([]);
  const [gastos, setGastos] = useState([]);
  const [greenaMetas, setGreenaMetas] = useState([]);

  const carregar = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    setLoading(true);

    const [vRes, iRes, gRes, gmRes] = await Promise.allSettled([
      supabase.from('intergo_viagens').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      supabase.from('intergo_roteiro_itens').select('*').eq('user_id', userId).order('dia').order('horario'),
      supabase.from('intergo_gastos').select('*').eq('user_id', userId).order('data', { ascending: false }),
      supabase.from('greena_metas').select('*').eq('user_id', userId).eq('status', 'ativa'),
    ]);

    const gm = gmRes.status === 'fulfilled' && !gmRes.value?.error ? (gmRes.value.data || []) : [];
    setGreenaMetas(gm);

    const vOk = vRes.status === 'fulfilled' && !vRes.value?.error;
    if (vOk) {
      setCloudReady(true);
      const nextV = vRes.value.data || [];
      const nextI = iRes.status === 'fulfilled' && !iRes.value?.error ? (iRes.value.data || []) : [];
      const nextG = gRes.status === 'fulfilled' && !gRes.value?.error ? (gRes.value.data || []) : [];
      setViagens(nextV);
      setItens(nextI);
      setGastos(nextG);
      writeLocal(userId, { viagens: nextV, itens: nextI, gastos: nextG });
    } else {
      setCloudReady(false);
      const local = readLocal(userId);
      setViagens(local.viagens || []);
      setItens(local.itens || []);
      setGastos(local.gastos || []);
    }

    setLoading(false);
  }, [userId]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  // Persistência local espelhada
  function syncLocal(nextV, nextI, nextG) {
    if (!userId) return;
    writeLocal(userId, {
      viagens: nextV ?? viagens,
      itens: nextI ?? itens,
      gastos: nextG ?? gastos,
    });
  }

  // 1. Criar Viagem (manual ou por template Tailândia/China/Bolívia)
  const criarViagem = useCallback(async (payload, initialItems = []) => {
    if (!userId) return null;
    const base = {
      user_id: userId,
      titulo: payload.titulo.trim(),
      pais: payload.pais.trim(),
      cidade_principal: payload.cidade_principal?.trim() || '',
      data_inicio: payload.data_inicio || null,
      duracao_dias: Number(payload.duracao_dias) || 7,
      orcamento_estimado: Number(payload.orcamento_estimado) || 0,
      viajantes: payload.viajantes?.length ? payload.viajantes : ['Eu'],
      cor: payload.cor || '#0284C7',
      emoji: payload.emoji || '✈️',
      lat: payload.lat ?? null,
      lng: payload.lng ?? null,
    };

    let createdTrip = null;
    if (cloudReady) {
      const { data, error } = await supabase.from('intergo_viagens').insert([base]).select().single();
      if (!error && data) createdTrip = data;
    }
    if (!createdTrip) {
      createdTrip = { ...base, id: makeUuid(), created_at: new Date().toISOString(), greena_meta_id: null };
    }

    const nextViagens = [createdTrip, ...viagens];
    setViagens(nextViagens);

    let createdItems = [];
    if (initialItems.length > 0) {
      const rows = initialItems.map((it) => ({
        viagem_id: createdTrip.id,
        user_id: userId,
        dia: it.dia || 1,
        horario: it.horario || '09:00',
        titulo: it.titulo,
        categoria: it.categoria || 'ponto_turistico',
        endereco: it.endereco || '',
        lat: it.lat ?? null,
        lng: it.lng ?? null,
        custo_estimado: Number(it.custo_estimado) || 0,
        codigo_reserva: it.codigo_reserva || '',
        notas: it.notas || '',
        concluido: false,
      }));
      if (cloudReady) {
        const { data, error } = await supabase.from('intergo_roteiro_itens').insert(rows).select();
        if (!error && data) createdItems = data;
      }
      if (!createdItems.length) {
        createdItems = rows.map((r) => ({ ...r, id: makeUuid(), created_at: new Date().toISOString() }));
      }
    }

    const nextItens = [...itens, ...createdItems];
    setItens(nextItens);
    syncLocal(nextViagens, nextItens, gastos);
    return createdTrip;
  }, [userId, cloudReady, viagens, itens, gastos]);

  const removerViagem = useCallback(async (viagemId) => {
    if (cloudReady) {
      await supabase.from('intergo_viagens').delete().eq('id', viagemId);
    }
    const nextV = viagens.filter((v) => v.id !== viagemId);
    const nextI = itens.filter((i) => i.viagem_id !== viagemId);
    const nextG = gastos.filter((g) => g.viagem_id !== viagemId);
    setViagens(nextV);
    setItens(nextI);
    setGastos(nextG);
    syncLocal(nextV, nextI, nextG);
  }, [cloudReady, viagens, itens, gastos]);

  const atualizarViajantes = useCallback(async (viagemId, novaLista) => {
    const clean = novaLista.length ? novaLista : ['Eu'];
    if (cloudReady) {
      await supabase.from('intergo_viagens').update({ viajantes: clean }).eq('id', viagemId);
    }
    const nextV = viagens.map((v) => (v.id === viagemId ? { ...v, viajantes: clean } : v));
    setViagens(nextV);
    syncLocal(nextV, itens, gastos);
  }, [cloudReady, viagens, itens, gastos]);

  // 2. Itens do Roteiro
  const adicionarItemRoteiro = useCallback(async (viagemId, payload) => {
    if (!userId || !payload.titulo?.trim()) return null;
    const row = {
      viagem_id: viagemId,
      user_id: userId,
      dia: Number(payload.dia) || 1,
      horario: payload.horario || '09:00',
      titulo: payload.titulo.trim(),
      categoria: payload.categoria || 'ponto_turistico',
      endereco: payload.endereco?.trim() || '',
      lat: payload.lat !== '' && payload.lat != null ? Number(payload.lat) : null,
      lng: payload.lng !== '' && payload.lng != null ? Number(payload.lng) : null,
      custo_estimado: Number(payload.custo_estimado) || 0,
      codigo_reserva: payload.codigo_reserva?.trim() || '',
      notas: payload.notas?.trim() || '',
      concluido: false,
    };

    let created = null;
    if (cloudReady) {
      const { data, error } = await supabase.from('intergo_roteiro_itens').insert([row]).select().single();
      if (!error && data) created = data;
    }
    if (!created) {
      created = { ...row, id: makeUuid(), created_at: new Date().toISOString() };
    }
    const nextI = [...itens, created];
    setItens(nextI);
    syncLocal(viagens, nextI, gastos);
    return created;
  }, [userId, cloudReady, viagens, itens, gastos]);

  const toggleItemRoteiro = useCallback(async (itemId) => {
    const target = itens.find((i) => i.id === itemId);
    if (!target) return;
    const nextVal = !target.concluido;
    if (cloudReady) {
      await supabase.from('intergo_roteiro_itens').update({ concluido: nextVal }).eq('id', itemId);
    }
    const nextI = itens.map((i) => (i.id === itemId ? { ...i, concluido: nextVal } : i));
    setItens(nextI);
    syncLocal(viagens, nextI, gastos);
  }, [cloudReady, viagens, itens, gastos]);

  const removerItemRoteiro = useCallback(async (itemId) => {
    if (cloudReady) {
      await supabase.from('intergo_roteiro_itens').delete().eq('id', itemId);
    }
    const nextI = itens.filter((i) => i.id !== itemId);
    setItens(nextI);
    syncLocal(viagens, nextI, gastos);
  }, [cloudReady, viagens, itens, gastos]);

  // 3. Divisão de Gastos
  const adicionarGasto = useCallback(async (viagemId, payload) => {
    if (!userId || !payload.descricao?.trim() || !Number(payload.valor)) return null;
    const row = {
      viagem_id: viagemId,
      user_id: userId,
      descricao: payload.descricao.trim(),
      valor: Number(payload.valor),
      pago_por: payload.pago_por || 'Eu',
      dividir_entre: payload.dividir_entre?.length ? payload.dividir_entre : ['Eu'],
      categoria: payload.categoria || 'geral',
      data: payload.data || new Date().toISOString().split('T')[0],
    };

    let created = null;
    if (cloudReady) {
      const { data, error } = await supabase.from('intergo_gastos').insert([row]).select().single();
      if (!error && data) created = data;
    }
    if (!created) {
      created = { ...row, id: makeUuid(), created_at: new Date().toISOString() };
    }
    const nextG = [created, ...gastos];
    setGastos(nextG);
    syncLocal(viagens, itens, nextG);
    return created;
  }, [userId, cloudReady, viagens, itens, gastos]);

  const removerGasto = useCallback(async (gastoId) => {
    if (cloudReady) {
      await supabase.from('intergo_gastos').delete().eq('id', gastoId);
    }
    const nextG = gastos.filter((g) => g.id !== gastoId);
    setGastos(nextG);
    syncLocal(viagens, itens, nextG);
  }, [cloudReady, viagens, itens, gastos]);

  // 4. INTEGRAÇÃO REAL COM O GREENA: Criar Caixinha Automática (greena_metas)
  const criarCaixinhaNoGreena = useCallback(async (viagem) => {
    if (!userId || !viagem) return null;
    const valorAlvo = Math.max(500, Number(viagem.orcamento_estimado) || 5000);
    const { data, error } = await supabase
      .from('greena_metas')
      .insert([{
        user_id: userId,
        nome: `${viagem.emoji || '✈️'} ${viagem.titulo}`,
        tipo: 'viagem',
        valor_alvo: valorAlvo,
        valor_atual: 0,
        data_alvo: viagem.data_inicio || null,
        cor: '#EA580C',
        icone: viagem.emoji || '✈️',
        status: 'ativa',
      }])
      .select()
      .single();

    if (error || !data) return null;

    setGreenaMetas((prev) => [data, ...prev]);

    if (cloudReady) {
      await supabase.from('intergo_viagens').update({ greena_meta_id: data.id }).eq('id', viagem.id);
    }
    const nextV = viagens.map((v) => (v.id === viagem.id ? { ...v, greena_meta_id: data.id } : v));
    setViagens(nextV);
    syncLocal(nextV, itens, gastos);

    const meses = monthsUntil(viagem.data_inicio);
    return { meta: data, parcelaIdeal: Math.ceil(valorAlvo / meses), meses };
  }, [userId, cloudReady, viagens, itens, gastos]);

  // 5. Lançar minha parte de um gasto direto nas Contas do Mês do Greena
  const lancarContaNoGreena = useCallback(async (descricao, valor) => {
    if (!userId || !valor) return false;
    const now = new Date();
    const mesRef = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const { error } = await supabase.from('greena_contas_pagar').insert([{
      user_id: userId,
      mes_ref: mesRef,
      titulo: `InterGo · ${descricao}`,
      valor: Number(valor),
      pago: false,
    }]);
    return !error;
  }, [userId]);

  return {
    loading,
    cloudReady,
    viagens,
    itens,
    gastos,
    greenaMetas,
    recarregar: carregar,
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
  };
}
