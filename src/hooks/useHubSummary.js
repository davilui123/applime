import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';
import { computeRealStreak, todayIso, daysUntil, getLeagueInfo } from '../apps/intelme/lib/theme';

export function useHubSummary(user, refreshKey = 0) {
  const userId = user?.id || null;
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({
    intelme: {
      streak: 0,
      qHoje: 0,
      metaQ: 5,
      minHoje: 0,
      metaM: 5,
      metaBatida: false,
      xpTotal: 0,
      ligaNome: 'Rookie',
      escudos: 0,
      srsDue: 0,
      cursoNome: 'COREN',
      diasProva: null,
    },
    greena: {
      metasAtivas: 0,
      metasProgressoPct: 0,
      dividasAtivas: 0,
      score: null,
    },
    treinuu: {
      streak: 0,
      score: null,
    },
    dopa: {
      pendentes: 0,
      concluidasHoje: 0,
    },
  });

  const carregar = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    setLoading(true);

    const results = await Promise.allSettled([
      supabase.from('intelme_perfil').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('intelme_atividade_diaria').select('*').eq('user_id', userId).order('data', { ascending: false }).limit(30),
      supabase.from('intelme_srs_cards').select('id, proxima_revisao').eq('user_id', userId),
      supabase.from('intelme_concursos').select('id, nome, data_prova, categoria').eq('ativo', true).order('ordem'),
      supabase.from('greena_perfil').select('score_organizacao, patrimonio_liquido').eq('user_id', userId).maybeSingle(),
      supabase.from('greena_metas').select('valor_alvo, valor_atual, status').eq('user_id', userId),
      supabase.from('greena_dividas').select('status').eq('user_id', userId),
      supabase.from('treinuu_profiles').select('streak, aesthetic_score').eq('user_id', userId).maybeSingle(),
      supabase.from('dopa_tarefas').select('concluida, concluida_em').eq('user_id', userId),
    ]);

    const val = (i) => (results[i].status === 'fulfilled' ? results[i].value?.data : null);

    // IntelMe
    const iPerfil = val(0);
    const iDiarias = val(1) || [];
    const iSrs = val(2) || [];
    const iConcursos = val(3) || [];

    const hoje = todayIso();
    const ativHoje = iDiarias.find((a) => a.data === hoje);
    const cursoAtivo = iConcursos.find((c) => c.id === iPerfil?.concurso_ativo_id) || iConcursos[0];
    const nowMs = Date.now();
    const srsDue = iSrs.filter((c) => new Date(c.proxima_revisao).getTime() <= nowMs).length;

    // Greena
    const gPerfil = val(4);
    const gMetas = (val(5) || []).filter((m) => m.status === 'ativa');
    const gDividas = (val(6) || []).filter((d) => d.status === 'ativa');
    const totalAlvo = gMetas.reduce((s, m) => s + Number(m.valor_alvo || 0), 0);
    const totalAtual = gMetas.reduce((s, m) => s + Number(m.valor_atual || 0), 0);
    const metasPct = totalAlvo > 0 ? Math.min(100, Math.round((totalAtual / totalAlvo) * 100)) : 0;

    // Treinuu
    const tPerfil = val(7);

    // Dopa
    const dTarefas = val(8) || [];
    const startOfTodayMs = new Date().setHours(0, 0, 0, 0);
    const dopaPendentes = dTarefas.filter((t) => !t.concluida).length;
    const dopaConcluidasHoje = dTarefas.filter(
      (t) => t.concluida && t.concluida_em && new Date(t.concluida_em).getTime() >= startOfTodayMs,
    ).length;

    setSummary({
      intelme: {
        streak: computeRealStreak(iDiarias),
        qHoje: ativHoje?.questoes_respondidas || 0,
        metaQ: iPerfil?.meta_questoes_diaria || 5,
        minHoje: Math.floor((ativHoje?.segundos_estudo || 0) / 60),
        metaM: iPerfil?.meta_minutos_diaria || 5,
        metaBatida: Boolean(ativHoje?.meta_batida),
        xpTotal: iPerfil?.xp_total || 0,
        ligaNome: getLeagueInfo(iPerfil?.liga_nivel || 1).name,
        escudos: iPerfil?.escudos_ofensiva ?? 1,
        srsDue,
        cursoNome: cursoAtivo?.nome || 'COREN',
        diasProva: cursoAtivo?.categoria === 'concurso' ? daysUntil(cursoAtivo?.data_prova) : null,
      },
      greena: {
        metasAtivas: gMetas.length,
        metasProgressoPct: metasPct,
        dividasAtivas: gDividas.length,
        score: gPerfil?.score_organizacao ?? null,
      },
      treinuu: {
        streak: tPerfil?.streak || 0,
        score: tPerfil?.aesthetic_score ?? null,
      },
      dopa: {
        pendentes: dopaPendentes,
        concluidasHoje: dopaConcluidasHoje,
      },
    });
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    carregar();
  }, [carregar, refreshKey]);

  return { loading, summary, recarregar: carregar };
}
