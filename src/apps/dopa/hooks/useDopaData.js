import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../../../lib/supabaseClient';

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function startOfTodayUtcIso() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

function pickRandomUnusedNumber(usedSet) {
  const available = [];
  for (let n = 1; n <= 99; n += 1) {
    if (!usedSet.has(n)) available.push(n);
  }
  if (!available.length) return Math.floor(Math.random() * 99) + 1;
  return available[Math.floor(Math.random() * available.length)];
}

export function useDopaData(user) {
  const userId = user?.id || null;
  const [loading, setLoading] = useState(true);
  const [tarefas, setTarefas] = useState([]);
  const [pilares, setPilares] = useState({
    treinuu: { done: false, label: 'Treinuu', status: 'Sem treino hoje', streak: 0 },
    intelme: { done: false, label: 'IntelMe', status: '0 questões hoje', metaBatida: false, questoes: 0 },
    ibread:  { done: false, label: 'IBRead',  status: 'Sem leitura hoje', streak: 0, bookTitle: null },
  });

  const carregar = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const hoje = todayIso();
    const inicioHojeIso = startOfTodayUtcIso();

    const results = await Promise.allSettled([
      supabase.from('dopa_tarefas').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(150),
      supabase.from('intelme_atividade_diaria').select('*').eq('user_id', userId).eq('data', hoje).maybeSingle(),
      supabase.from('treinuu_strength_history').select('id, exercise_name').eq('user_id', userId).gte('created_at', inicioHojeIso),
      supabase.from('treinuu_cardio_history').select('id, distance').eq('user_id', userId).gte('created_at', inicioHojeIso),
      supabase.from('treinuu_profiles').select('streak').eq('user_id', userId).maybeSingle(),
      supabase.from('user_stats').select('streak_count, last_read_date, weekly_pages, weekly_goal, total_pages').eq('user_id', userId).maybeSingle(),
      supabase.from('books').select('title, current_page, total_pages, updated_at').eq('user_id', userId).order('updated_at', { ascending: false }).limit(1),
    ]);

    const val = (i) => (results[i].status === 'fulfilled' ? results[i].value?.data : null);

    setTarefas(val(0) || []);

    // 1. IntelMe (Aprendeu)
    const iHoje = val(1);
    const qHoje = iHoje?.questoes_respondidas || 0;
    const minHoje = Math.floor((iHoje?.segundos_estudo || 0) / 60);
    const aprendeuHoje = qHoje > 0 || (iHoje?.segundos_estudo || 0) >= 60;

    // 2. Treinuu (Treinou)
    const strHoje = val(2) || [];
    const carHoje = val(3) || [];
    const tProf = val(4);
    const treinouHoje = strHoje.length > 0 || carHoje.length > 0;

    // 3. IBRead (Leu)
    const ibStats = val(5);
    const recentBooks = val(6) || [];
    const latestBook = recentBooks[0] || null;
    const leuHoje =
      ibStats?.last_read_date === hoje ||
      (latestBook?.updated_at && latestBook.updated_at >= inicioHojeIso);

    setPilares({
      treinuu: {
        done: treinouHoje,
        label: 'Treinuu',
        status: treinouHoje
          ? `${strHoje.length + carHoje.length} sessão hoje`
          : tProf?.streak > 0
            ? `Sequência: ${tProf.streak}d`
            : 'Treine para ativar',
        streak: tProf?.streak || 0,
      },
      intelme: {
        done: aprendeuHoje,
        metaBatida: Boolean(iHoje?.meta_batida),
        label: 'IntelMe',
        status: iHoje?.meta_batida
          ? `Ofensiva batida (${qHoje}q)`
          : aprendeuHoje
            ? `${qHoje}q · ${minHoje} min`
            : 'Estude hoje',
        questoes: qHoje,
      },
      ibread: {
        done: Boolean(leuHoje),
        label: 'IBRead',
        status: leuHoje
          ? (ibStats?.streak_count > 0 ? `Leu hoje · ${ibStats.streak_count}d` : 'Leitura feita hoje')
          : latestBook?.title
            ? `Lendo: ${latestBook.title.slice(0, 18)}`
            : 'Leia no IBRead',
        streak: ibStats?.streak_count || 0,
        bookTitle: latestBook?.title || null,
        weeklyPages: ibStats?.weekly_pages || 0,
        weeklyGoal: ibStats?.weekly_goal || 0,
      },
    });

    setLoading(false);
  }, [userId]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const pendentes = useMemo(() => tarefas.filter((t) => !t.concluida), [tarefas]);

  const concluidasHoje = useMemo(() => {
    const startMs = new Date().setHours(0, 0, 0, 0);
    return tarefas.filter((t) => t.concluida && t.concluida_em && new Date(t.concluida_em).getTime() >= startMs);
  }, [tarefas]);

  const adicionarTarefa = useCallback(async ({ titulo, categoria = 'pessoal', minutos = 5 }) => {
    if (!userId || !titulo.trim()) return null;
    const used = new Set(pendentes.map((t) => t.numero));
    const numero = pickRandomUnusedNumber(used);

    const { data, error } = await supabase
      .from('dopa_tarefas')
      .insert([{
        user_id: userId,
        numero,
        titulo: titulo.trim(),
        categoria,
        minutos: Number(minutos) || 5,
        concluida: false,
      }])
      .select()
      .single();

    if (!error && data) {
      setTarefas((prev) => [data, ...prev]);
      return data;
    }
    return null;
  }, [userId, pendentes]);

  const adicionarLote = useCallback(async (items, categoria = 'pessoal') => {
    if (!userId || !items?.length) return 0;
    const used = new Set(pendentes.map((t) => t.numero));
    const existingTitles = new Set(pendentes.map((t) => t.titulo.toLowerCase()));

    const rows = [];
    for (const item of items) {
      if (existingTitles.has(item.titulo.toLowerCase())) continue;
      const numero = pickRandomUnusedNumber(used);
      used.add(numero);
      rows.push({
        user_id: userId,
        numero,
        titulo: item.titulo,
        categoria,
        minutos: item.minutos || 5,
        concluida: false,
      });
    }
    if (!rows.length) return 0;

    const { data, error } = await supabase.from('dopa_tarefas').insert(rows).select();
    if (!error && data) {
      setTarefas((prev) => [...data, ...prev]);
      return data.length;
    }
    return 0;
  }, [userId, pendentes]);

  const concluirTarefa = useCallback(async (id) => {
    const { data, error } = await supabase
      .from('dopa_tarefas')
      .update({ concluida: true, concluida_em: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    if (!error && data) {
      setTarefas((prev) => prev.map((t) => (t.id === id ? data : t)));
    }
    return data;
  }, []);

  const removerTarefa = useCallback(async (id) => {
    const { error } = await supabase.from('dopa_tarefas').delete().eq('id', id);
    if (!error) setTarefas((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Score de Dopamina do Dia (0 a 100%)
  // Treinuu (25%) + IntelMe (25%) + IBRead (25%) + Micro-vitórias Dopa (até 25%, 10% cada até 3 tarefas)
  const dopaScore = useMemo(() => {
    let score = 0;
    if (pilares.treinuu.done) score += 25;
    if (pilares.intelme.done) score += 25;
    if (pilares.ibread.done) score += 25;
    score += Math.min(25, concluidasHoje.length * 10);
    return Math.min(100, score);
  }, [pilares, concluidasHoje.length]);

  return {
    loading,
    tarefas,
    pendentes,
    concluidasHoje,
    pilares,
    dopaScore,
    recarregar: carregar,
    adicionarTarefa,
    adicionarLote,
    concluirTarefa,
    removerTarefa,
  };
}
