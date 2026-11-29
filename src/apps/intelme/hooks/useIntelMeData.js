import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../../../lib/supabaseClient';
import { todayIso, computeRealStreak, buildWeeklyLeaderboard } from '../lib/theme';

const SRS_DAYS = [0, 1, 3, 7, 15, 30];
export const SHIELD_COST_XP = 150;
export const MAX_SHIELDS = 3;

function shiftIsoDate(iso, deltaDays) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function getWeekStartIso() {
  const now = new Date();
  const day = now.getDay(); // 0 = domingo
  const diff = day === 0 ? -6 : 1 - day; // segunda-feira
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff);
  return `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`;
}

export function useIntelMeData(user) {
  const userId = user?.id || null;

  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);
  const [concursos, setConcursos] = useState([]);
  const [disciplinas, setDisciplinas] = useState([]);
  const [modulos, setModulos] = useState([]);
  const [atividades, setAtividades] = useState([]);
  const [perfil, setPerfil] = useState(null);
  const [progressoModulos, setProgressoModulos] = useState([]);
  const [atividadesDiarias, setAtividadesDiarias] = useState([]);
  const [srsCards, setSrsCards] = useState([]);
  const [simulados, setSimulados] = useState([]);
  const [discursivas, setDiscursivas] = useState([]);
  const [redacoes, setRedacoes] = useState([]);
  const [shieldSavedNotice, setShieldSavedNotice] = useState(false);

  const carregar = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErro(null);

    try {
      const [
        resConcursos,
        resDisc,
        resMod,
        resAtiv,
        resPerfil,
        resProg,
        resDiarias,
        resSrs,
        resSim,
        resDiscursivas,
        resRedacoes,
      ] = await Promise.all([
        supabase.from('intelme_concursos').select('*').eq('ativo', true).order('ordem'),
        supabase.from('intelme_disciplinas').select('*').order('ordem'),
        supabase.from('intelme_modulos').select('*').order('ordem'),
        supabase.from('intelme_atividades').select('*').order('ordem'),
        supabase.from('intelme_perfil').select('*').eq('user_id', userId).maybeSingle(),
        supabase.from('intelme_progresso_modulos').select('*').eq('user_id', userId),
        supabase.from('intelme_atividade_diaria').select('*').eq('user_id', userId).order('data', { ascending: false }).limit(60),
        supabase.from('intelme_srs_cards').select('*').eq('user_id', userId),
        supabase.from('intelme_simulados').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(15),
        supabase.from('intelme_discursivas').select('*').order('ordem'),
        supabase.from('intelme_redacoes').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(20),
      ]);

      if (resConcursos.error) throw resConcursos.error;

      const listaConcursos = resConcursos.data || [];
      setConcursos(listaConcursos);
      setDisciplinas(resDisc.data || []);
      setModulos(resMod.data || []);
      setAtividades(resAtiv.data || []);
      setProgressoModulos(resProg.data || []);
      setAtividadesDiarias(resDiarias.data || []);
      setSrsCards(resSrs.data || []);
      setSimulados(resSim.data || []);
      setDiscursivas(resDiscursivas.data || []);
      setRedacoes(resRedacoes.data || []);

      const semanaAtual = getWeekStartIso();
      let p = resPerfil.data;

      if (!p) {
        const defaultConcurso = listaConcursos[0]?.id || null;
        const { data: criado, error: errCria } = await supabase
          .from('intelme_perfil')
          .insert([{
            user_id: userId,
            concurso_ativo_id: defaultConcurso,
            meta_questoes_diaria: 5,
            meta_minutos_diaria: 5,
            liga_nivel: 1,
            semana_inicio: semanaAtual,
          }])
          .select()
          .single();
        if (errCria) throw errCria;
        p = criado;
      } else if (p.semana_inicio && p.semana_inicio < semanaAtual) {
        // Virada de semana: avalia promoção/rebaixamento na liga e zera xp_semana
        const board = buildWeeklyLeaderboard(p);
        const me = board.find((r) => r.isMe);
        let novoNivel = p.liga_nivel;
        if (me?.zone === 'promo' && novoNivel < 7) novoNivel += 1;
        else if (me?.zone === 'relegation' && novoNivel > 1) novoNivel -= 1;

        const { data: atualizado } = await supabase
          .from('intelme_perfil')
          .update({
            liga_nivel: novoNivel,
            xp_semana: 0,
            semana_inicio: semanaAtual,
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', userId)
          .select()
          .single();
        if (atualizado) p = atualizado;
      }

      // Proteção automática de Escudo de Ofensiva:
      // Se ontem não bateu meta, mas anteontem bateu, e há escudo disponível → protege a ofensiva!
      const diariasLista = resDiarias.data || [];
      const hoje = todayIso();
      const ontem = shiftIsoDate(hoje, -1);
      const anteontem = shiftIsoDate(hoje, -2);
      const ontemMet = diariasLista.some((d) => d.data === ontem && d.meta_batida);
      const anteontemMet = diariasLista.some((d) => d.data === anteontem && d.meta_batida);

      if (p && !ontemMet && anteontemMet && (p.escudos_ofensiva || 0) > 0) {
        const { data: diaProtegido } = await supabase
          .from('intelme_atividade_diaria')
          .upsert(
            [{
              user_id: userId,
              data: ontem,
              questoes_respondidas: 0,
              questoes_certas: 0,
              segundos_estudo: 0,
              xp_ganho: 0,
              meta_batida: true,
            }],
            { onConflict: 'user_id,data' }
          )
          .select()
          .single();

        const { data: pComEscudo } = await supabase
          .from('intelme_perfil')
          .update({
            escudos_ofensiva: Math.max(0, (p.escudos_ofensiva || 1) - 1),
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', userId)
          .select()
          .single();

        if (diaProtegido) {
          setAtividadesDiarias([diaProtegido, ...diariasLista.filter((d) => d.data !== ontem)]);
        }
        if (pComEscudo) p = pComEscudo;
        setShieldSavedNotice(true);
      }

      setPerfil(p);
    } catch (err) {
      setErro(err?.message || 'Erro ao carregar dados do IntelMe');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  // Registra questões, segundos de estudo e XP no dia atual + perfil
  const registrarAtividade = useCallback(async ({ questoes = 0, certas = 0, segundos = 0, xp = 0 }) => {
    if (!userId || !perfil) return;
    const hoje = todayIso();
    const existente = atividadesDiarias.find((a) => a.data === hoje);

    const nextQ = (existente?.questoes_respondidas || 0) + questoes;
    const nextC = (existente?.questoes_certas || 0) + certas;
    const nextS = (existente?.segundos_estudo || 0) + segundos;
    const nextXpDia = (existente?.xp_ganho || 0) + xp;
    const metaBatida =
      nextQ >= (perfil.meta_questoes_diaria || 5) &&
      nextS >= (perfil.meta_minutos_diaria || 5) * 60;

    const { data: diaAtualizado } = await supabase
      .from('intelme_atividade_diaria')
      .upsert(
        [{
          user_id: userId,
          data: hoje,
          questoes_respondidas: nextQ,
          questoes_certas: nextC,
          segundos_estudo: nextS,
          xp_ganho: nextXpDia,
          meta_batida: metaBatida,
        }],
        { onConflict: 'user_id,data' }
      )
      .select()
      .single();

    if (diaAtualizado) {
      setAtividadesDiarias((prev) => {
        const filtered = prev.filter((a) => a.data !== hoje);
        return [diaAtualizado, ...filtered];
      });
    }

    if (xp > 0) {
      const { data: perfAtualizado } = await supabase
        .from('intelme_perfil')
        .update({
          xp_total: (perfil.xp_total || 0) + xp,
          xp_semana: (perfil.xp_semana || 0) + xp,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
        .select()
        .single();
      if (perfAtualizado) setPerfil(perfAtualizado);
    }
  }, [userId, perfil, atividadesDiarias]);

  // Atualiza fila de repetição espaçada (SRS estilo Memrise)
  const registrarSRS = useCallback(async (atividadeId, concursoId, acertou) => {
    if (!userId || !atividadeId) return;
    const atual = srsCards.find((c) => c.atividade_id === atividadeId);
    const nivelAtual = atual?.nivel_dominio ?? 0;
    const proximoNivel = acertou ? Math.min(SRS_DAYS.length - 1, nivelAtual + 1) : 0;
    const dias = SRS_DAYS[proximoNivel];
    const proxima = new Date(Date.now() + dias * 24 * 60 * 60 * 1000).toISOString();

    const { data: salvo } = await supabase
      .from('intelme_srs_cards')
      .upsert(
        [{
          user_id: userId,
          atividade_id: atividadeId,
          concurso_id: concursoId,
          nivel_dominio: proximoNivel,
          erros: (atual?.erros || 0) + (acertou ? 0 : 1),
          acertos: (atual?.acertos || 0) + (acertou ? 1 : 0),
          proxima_revisao: proxima,
          updated_at: new Date().toISOString(),
        }],
        { onConflict: 'user_id,atividade_id' }
      )
      .select()
      .single();

    if (salvo) {
      setSrsCards((prev) => [...prev.filter((c) => c.atividade_id !== atividadeId), salvo]);
    }
  }, [userId, srsCards]);

  // Marca módulo como concluído
  const concluirModulo = useCallback(async (moduloId, concursoId, precisao) => {
    if (!userId || !moduloId) return;
    const atual = progressoModulos.find((p) => p.modulo_id === moduloId);
    const { data: salvo } = await supabase
      .from('intelme_progresso_modulos')
      .upsert(
        [{
          user_id: userId,
          modulo_id: moduloId,
          concurso_id: concursoId,
          concluido: true,
          melhor_precisao: Math.max(Number(atual?.melhor_precisao || 0), precisao),
          tentativas: (atual?.tentativas || 0) + 1,
          concluido_em: atual?.concluido_em || new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }],
        { onConflict: 'user_id,modulo_id' }
      )
      .select()
      .single();

    if (salvo) {
      setProgressoModulos((prev) => [...prev.filter((p) => p.modulo_id !== moduloId), salvo]);
    }
  }, [userId, progressoModulos]);

  const salvarSimulado = useCallback(async ({ concursoId, totalItens, acertos, erros, brancos, pontuacaoLiquida, segundosGastos, detalhes }) => {
    if (!userId) return;
    const { data: salvo } = await supabase
      .from('intelme_simulados')
      .insert([{
        user_id: userId,
        concurso_id: concursoId,
        total_itens: totalItens,
        acertos,
        erros,
        brancos,
        pontuacao_liquida: pontuacaoLiquida,
        segundos_gastos: segundosGastos,
        detalhes,
      }])
      .select()
      .single();
    if (salvo) setSimulados((prev) => [salvo, ...prev]);

    const xpGanho = Math.max(20, acertos * 12);
    await registrarAtividade({
      questoes: acertos + erros,
      certas: acertos,
      segundos: segundosGastos,
      xp: xpGanho,
    });
  }, [userId, registrarAtividade]);

  const atualizarMetas = useCallback(async ({ metaQuestoes, metaMinutos }) => {
    if (!userId) return;
    const { data: atualizado } = await supabase
      .from('intelme_perfil')
      .update({
        meta_questoes_diaria: metaQuestoes,
        meta_minutos_diaria: metaMinutos,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
      .select()
      .single();
    if (atualizado) setPerfil(atualizado);
  }, [userId]);

  const comprarEscudo = useCallback(async () => {
    if (!userId || !perfil) return { ok: false, reason: 'Perfil não carregado' };
    if ((perfil.escudos_ofensiva || 0) >= MAX_SHIELDS) {
      return { ok: false, reason: `Você já tem o máximo de ${MAX_SHIELDS} escudos.` };
    }
    if ((perfil.xp_total || 0) < SHIELD_COST_XP) {
      return { ok: false, reason: `Você precisa de ${SHIELD_COST_XP} XP para comprar um escudo.` };
    }

    const { data: atualizado, error } = await supabase
      .from('intelme_perfil')
      .update({
        xp_total: (perfil.xp_total || 0) - SHIELD_COST_XP,
        escudos_ofensiva: (perfil.escudos_ofensiva || 0) + 1,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
      .select()
      .single();

    if (error) return { ok: false, reason: error.message };
    if (atualizado) setPerfil(atualizado);
    return { ok: true };
  }, [userId, perfil]);

  const selecionarConcurso = useCallback(async (concursoId) => {
    if (!userId) return;
    const { data: atualizado } = await supabase
      .from('intelme_perfil')
      .update({ concurso_ativo_id: concursoId, updated_at: new Date().toISOString() })
      .eq('user_id', userId)
      .select()
      .single();
    if (atualizado) setPerfil(atualizado);
  }, [userId]);

  const salvarRedacao = useCallback(async ({
    discursivaId, concursoId, texto, linhasEstimadas, notaCac, notaOt, notaDlp, notaFinal, modoCorrecao, feedback, segundos = 120,
  }) => {
    if (!userId) return;
    const { data: salvo } = await supabase
      .from('intelme_redacoes')
      .insert([{
        user_id: userId,
        discursiva_id: discursivaId,
        concurso_id: concursoId,
        texto,
        linhas_estimadas: linhasEstimadas,
        nota_cac: notaCac,
        nota_ot: notaOt,
        nota_dlp: notaDlp,
        nota_final: notaFinal,
        modo_correcao: modoCorrecao,
        feedback,
      }])
      .select()
      .single();
    if (salvo) setRedacoes((prev) => [salvo, ...prev]);

    await registrarAtividade({
      questoes: 3,
      certas: notaFinal >= 50 ? 3 : 1,
      segundos,
      xp: notaFinal >= 50 ? 90 : 50,
    });
  }, [userId, registrarAtividade]);

  const atividadeHoje = useMemo(() => {
    const hoje = todayIso();
    return atividadesDiarias.find((a) => a.data === hoje) || {
      data: hoje,
      questoes_respondidas: 0,
      questoes_certas: 0,
      segundos_estudo: 0,
      xp_ganho: 0,
      meta_batida: false,
    };
  }, [atividadesDiarias]);

  const streak = useMemo(() => computeRealStreak(atividadesDiarias), [atividadesDiarias]);

  const srsVencidos = useMemo(() => {
    const now = Date.now();
    return srsCards.filter((c) => new Date(c.proxima_revisao).getTime() <= now);
  }, [srsCards]);

  return {
    loading,
    erro,
    concursos,
    disciplinas,
    modulos,
    atividades,
    perfil,
    progressoModulos,
    atividadesDiarias,
    atividadeHoje,
    streak,
    srsCards,
    srsVencidos,
    simulados,
    discursivas,
    redacoes,
    shieldSavedNotice,
    dismissShieldNotice: () => setShieldSavedNotice(false),
    recarregar: carregar,
    registrarAtividade,
    registrarSRS,
    concluirModulo,
    salvarSimulado,
    salvarRedacao,
    atualizarMetas,
    comprarEscudo,
    selecionarConcurso,
  };
}
