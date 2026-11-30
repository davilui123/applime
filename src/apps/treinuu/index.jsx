import { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft, Dumbbell, Wind, Droplets, LayoutGrid, Flame,
  ChevronRight, Sparkles, CheckCircle2, Plus, History,
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { TR, TREINUU_CSS, todayIso, playWaterDrop } from './lib/theme';
import { SKINCARE_DEFAULT } from './lib/exercisesData';
import CalisteniaView from './modules/CalisteniaView';
import AlongamentoView from './modules/AlongamentoView';
import CuidadosView from './modules/CuidadosView';

const NAV_TABS = [
  { id: 'home', label: 'Início', Icon: LayoutGrid },
  { id: 'calistenia', label: 'Calistenia', Icon: Dumbbell },
  { id: 'alongar', label: 'Alongar', Icon: Wind },
  { id: 'cuidados', label: 'Cuidados', Icon: Droplets },
];

const WEEK_LABELS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

function getPatente(forcaAvg) {
  if (forcaAvg >= 85) return 'Elite';
  if (forcaAvg >= 65) return 'Guerreiro';
  if (forcaAvg >= 45) return 'Atleta';
  if (forcaAvg >= 25) return 'Disciplinado';
  return 'Iniciante';
}

export default function Treinuu({ user: propUser, onBack }) {
  const { user: authUser } = useAuth();
  const user = propUser || authUser;
  const userId = user?.id;

  const [tab, setTab] = useState('home');
  const [refreshTick, setRefreshTick] = useState(0);

  // Dados do Dashboard
  const [streak, setStreak] = useState(0);
  const [forcaAvg, setForcaAvg] = useState(15);
  const [waterMl, setWaterMl] = useState(0);
  const [waterGoal, setWaterGoal] = useState(2500);
  const [skincareDone, setSkincareDone] = useState(0);
  const [recentHistory, setRecentHistory] = useState([]);
  const [activeWeekDays, setActiveWeekDays] = useState(new Set());

  const loadSummary = useCallback(async () => {
    if (!userId) return;
    const hoje = todayIso();

    // Água local do dia
    const goal = Number(localStorage.getItem(`treinuu_water_goal_${userId}`)) || 2500;
    setWaterGoal(goal);
    const wDate = localStorage.getItem(`treinuu_water_date_${userId}`);
    setWaterMl(wDate === hoje ? (Number(localStorage.getItem(`treinuu_water_${userId}`)) || 0) : 0);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const [profRes, mapRes, histRes, careRes, waterRes] = await Promise.allSettled([
      supabase.from('treinuu_profiles').select('streak').eq('user_id', userId).maybeSingle(),
      supabase.from('treinuu_muscle_map').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('treinuu_strength_history').select('id, exercise_name, sets_completed, duration_seconds, created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(12),
      supabase.from('treinuu_glowup_checklist').select('habit_id, done, updated_at').eq('user_id', userId),
      supabase.from('treinuu_daily_care').select('water_ml, water_goal_ml').eq('user_id', userId).eq('data', hoje).maybeSingle(),
    ]);

    const cloudWater = waterRes.status === 'fulfilled' ? waterRes.value?.data : null;
    if (cloudWater) {
      setWaterMl(cloudWater.water_ml || 0);
      setWaterGoal(cloudWater.water_goal_ml || 2500);
      localStorage.setItem(`treinuu_water_${userId}`, String(cloudWater.water_ml || 0));
      localStorage.setItem(`treinuu_water_goal_${userId}`, String(cloudWater.water_goal_ml || 2500));
      localStorage.setItem(`treinuu_water_date_${userId}`, hoje);
    }

    const prof = profRes.status === 'fulfilled' ? profRes.value?.data : null;
    setStreak(prof?.streak || 0);

    const mMap = mapRes.status === 'fulfilled' ? mapRes.value?.data : null;
    if (mMap) {
      const avg = Math.round(
        ((mMap.peito || 0) + (mMap.costas || 0) + (mMap.core || 0) + (mMap.ombros || 0) + (mMap.bracos || 0) + (mMap.pernas || 0)) / 6,
      );
      setForcaAvg(avg || 15);
    }

    const hist = (histRes.status === 'fulfilled' ? histRes.value?.data : null) || [];
    setRecentHistory(hist.slice(0, 4));
    const daysSet = new Set();
    hist.forEach((h) => {
      const d = new Date(h.created_at);
      if (d >= sevenDaysAgo) daysSet.add(d.getDay());
    });
    setActiveWeekDays(daysSet);

    const care = (careRes.status === 'fulfilled' ? careRes.value?.data : null) || [];
    const todayStr = new Date().toDateString();
    const countCare = care.filter((c) => c.done && new Date(c.updated_at).toDateString() === todayStr).length;
    setSkincareDone(countCare);
  }, [userId]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary, refreshTick]);

  function quickAddWater(amount) {
    if (!userId) return;
    const hoje = todayIso();
    const next = Math.min(6000, waterMl + amount);
    setWaterMl(next);
    playWaterDrop();
    localStorage.setItem(`treinuu_water_${userId}`, String(next));
    localStorage.setItem(`treinuu_water_date_${userId}`, hoje);
    supabase.from('treinuu_daily_care').upsert(
      { user_id: userId, data: hoje, water_ml: next, water_goal_ml: waterGoal, updated_at: new Date().toISOString() },
      { onConflict: 'user_id,data' },
    ).then(() => {}).catch(() => {});
  }

  const waterPct = Math.min(100, Math.round((waterMl / Math.max(1, waterGoal)) * 100));
  const todayDow = new Date().getDay();
  const patente = getPatente(forcaAvg);

  return (
    <div style={{
      minHeight: '100vh',
      background: TR.bgGradient,
      backgroundColor: TR.bg,
      color: TR.text,
      paddingBottom: 92,
    }}>
      <style>{TREINUU_CSS}</style>

      {/* TOPBAR METÁLICA */}
      <header style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        backdropFilter: 'blur(18px)',
        backgroundColor: 'rgba(9, 9, 12, 0.84)',
        borderBottom: `1px solid ${TR.border}`,
      }}>
        <div style={{
          maxWidth: 450,
          margin: '0 auto',
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              onClick={onBack}
              aria-label="Voltar ao Hub"
              style={{
                width: 34, height: 34, borderRadius: 11,
                border: `1px solid ${TR.borderMetal}`, background: TR.elevated,
                color: TR.text, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
              }}
            >
              <ArrowLeft size={16} />
            </button>

            <img
              src="/logo-treinuu.png"
              alt="Treinuu"
              style={{
                width: 34, height: 34, borderRadius: 10, objectFit: 'cover',
                border: `1px solid ${TR.redBright}66`,
              }}
            />

            <div>
              <h1 style={{ fontSize: '1.08rem', fontWeight: 900, letterSpacing: '-0.3px', lineHeight: 1.05, margin: 0 }}>
                Treinuu
              </h1>
              <span style={{ fontSize: '0.62rem', color: TR.steel, fontWeight: 700, letterSpacing: '0.4px' }}>
                {tab === 'home' ? 'CALISTENIA & CUIDADOS' : tab === 'calistenia' ? 'PROGRESSÃO DE FORÇA' : tab === 'alongar' ? 'ALONGAMENTO GUIADO' : 'ÁGUA, SKINCARE & SONO'}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{
              padding: '5px 10px', borderRadius: 99,
              background: TR.redSoft, border: `1px solid ${TR.redBright}55`,
              color: '#FCA5A5', fontSize: '0.72rem', fontWeight: 900,
              display: 'inline-flex', alignItems: 'center', gap: 4,
            }}>
              <Flame size={13} color={TR.redBright} /> {streak}d
            </span>
          </div>
        </div>
      </header>

      {/* CONTEÚDO */}
      <div style={{ maxWidth: 450, margin: '0 auto', padding: '16px 16px 0' }}>
        {tab === 'home' && (
          <div style={{ animation: 'trFadeUp 0.25s ease', display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* HERO METÁLICO — STATUS + SEMANA */}
            <section style={{
              background: TR.surfaceMetal,
              border: `1px solid ${TR.borderMetal}`,
              borderRadius: 22,
              padding: '16px',
              boxShadow: '0 14px 36px rgba(0, 0, 0, 0.45)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div>
                  <span style={{
                    fontSize: '0.64rem', fontWeight: 800, color: '#FCA5A5',
                    background: TR.redSoft, padding: '3px 9px', borderRadius: 99, letterSpacing: '0.6px', textTransform: 'uppercase',
                  }}>
                    Patente · {patente}
                  </span>
                  <div style={{ fontSize: '1.12rem', fontWeight: 900, color: TR.text, marginTop: 6 }}>
                    Força Geral: <span style={{ color: TR.redBright }}>{forcaAvg}%</span>
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.7rem', color: TR.steel, fontWeight: 700 }}>Skincare hoje</div>
                  <div style={{ fontSize: '1rem', fontWeight: 900, color: skincareDone === SKINCARE_DEFAULT.length ? TR.emerald : TR.silver }}>
                    {skincareDone}/{SKINCARE_DEFAULT.length}
                  </div>
                </div>
              </div>

              {/* 7 Dias da Semana */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
                {WEEK_LABELS.map((lbl, idx) => {
                  const active = activeWeekDays.has(idx);
                  const isToday = idx === todayDow;
                  return (
                    <div
                      key={idx}
                      style={{
                        padding: '8px 0',
                        borderRadius: 11,
                        textAlign: 'center',
                        background: active ? TR.redSoft : '#0B0C10',
                        border: `1px solid ${isToday ? TR.redBright : active ? TR.redBright + '55' : TR.border}`,
                      }}
                    >
                      <div style={{ fontSize: '0.64rem', fontWeight: 800, color: isToday ? '#FFF' : TR.muted }}>{lbl}</div>
                      <div style={{
                        width: 7, height: 7, borderRadius: '50%', margin: '5px auto 0',
                        backgroundColor: active ? TR.redBright : '#27272A',
                        boxShadow: active ? '0 0 8px #EF4444' : 'none',
                      }} />
                    </div>
                  );
                })}
              </div>
            </section>

            {/* WIDGET RÁPIDO DE ÁGUA (FUNCIONA TODO DIA, MESMO SEM TREINO) */}
            <section style={{
              background: 'linear-gradient(145deg, rgba(56,189,248,0.12) 0%, #121318 70%)',
              border: `1px solid ${waterPct >= 100 ? TR.emerald : 'rgba(56,189,248,0.32)'}`,
              borderRadius: 20,
              padding: '14px 16px',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <div onClick={() => setTab('cuidados')} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <Droplets size={18} color={TR.water} />
                  <div>
                    <div style={{ fontSize: '0.84rem', fontWeight: 900, color: TR.text }}>
                      Água de hoje · {(waterMl / 1000).toFixed(2)}L
                    </div>
                    <div style={{ fontSize: '0.68rem', color: TR.steel }}>
                      Meta {(waterGoal / 1000).toFixed(1)}L ({waterPct}%)
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    onClick={() => quickAddWater(250)}
                    style={{
                      padding: '7px 10px', borderRadius: 10, border: '1px solid rgba(56,189,248,0.4)',
                      background: 'rgba(56,189,248,0.16)', color: '#E0F2FE', fontSize: '0.72rem', fontWeight: 900, cursor: 'pointer',
                      display: 'inline-flex', alignItems: 'center', gap: 3,
                    }}
                  >
                    <Plus size={12} /> 250ml
                  </button>
                  <button
                    type="button"
                    onClick={() => quickAddWater(500)}
                    style={{
                      padding: '7px 10px', borderRadius: 10, border: '1px solid rgba(56,189,248,0.4)',
                      background: 'rgba(56,189,248,0.22)', color: '#FFF', fontSize: '0.72rem', fontWeight: 900, cursor: 'pointer',
                    }}
                  >
                    +500
                  </button>
                </div>
              </div>

              <div style={{ height: 6, borderRadius: 99, background: '#1E2430', overflow: 'hidden' }}>
                <div style={{
                  height: '100%', width: `${waterPct}%`, borderRadius: 99,
                  background: waterPct >= 100 ? TR.emerald : TR.water,
                  transition: 'width 0.35s ease',
                }} />
              </div>
            </section>

            {/* MÓDULOS PRINCIPAIS */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                {
                  id: 'calistenia',
                  title: 'Calistenia',
                  sub: 'Empurrar, Puxar, Core e Pernas · Veja o movimento antes de iniciar',
                  Icon: Dumbbell,
                  accent: TR.redBright,
                },
                {
                  id: 'alongar',
                  title: 'Alongamento Guiado',
                  sub: 'Rotinas de 3 a 5 min com timer e postura ilustrada',
                  Icon: Wind,
                  accent: TR.silver,
                },
                {
                  id: 'cuidados',
                  title: 'Cuidados Pessoais',
                  sub: `Skincare (${skincareDone}/${SKINCARE_DEFAULT.length}), Água, Sono e Cabelo/Barba`,
                  Icon: Sparkles,
                  accent: TR.water,
                },
              ].map(({ id, title, sub, Icon, accent }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  style={{
                    width: '100%', textAlign: 'left', cursor: 'pointer',
                    background: TR.surface, border: `1px solid ${TR.border}`,
                    borderRadius: 18, padding: '14px 15px',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{
                      width: 42, height: 42, borderRadius: 13, background: '#1C1E26',
                      border: `1px solid ${accent}44`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    }}>
                      <Icon size={20} color={accent} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.92rem', fontWeight: 900, color: TR.text }}>{title}</div>
                      <div style={{ fontSize: '0.72rem', color: TR.steel, marginTop: 2, lineHeight: 1.35 }}>{sub}</div>
                    </div>
                  </div>
                  <ChevronRight size={17} color={TR.muted} />
                </button>
              ))}
            </div>

            {/* HISTÓRICO RECENTE */}
            {recentHistory.length > 0 && (
              <section style={{
                background: TR.surface, border: `1px solid ${TR.border}`,
                borderRadius: 18, padding: '14px',
              }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 800, color: TR.steel, textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                  <History size={13} color={TR.redBright} /> Últimas atividades
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {recentHistory.map((h) => (
                    <div key={h.id} style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '8px 10px', borderRadius: 11, background: '#0B0C10', border: `1px solid ${TR.border}`,
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                        <CheckCircle2 size={14} color={TR.redBright} style={{ flexShrink: 0 }} />
                        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: TR.silver, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {h.exercise_name}
                        </span>
                      </div>
                      <span style={{ fontSize: '0.68rem', color: TR.muted, fontWeight: 700, flexShrink: 0 }}>
                        {new Date(h.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {tab === 'calistenia' && (
          <CalisteniaView user={user} onDataUpdated={() => setRefreshTick((t) => t + 1)} />
        )}

        {tab === 'alongar' && (
          <AlongamentoView user={user} onDataUpdated={() => setRefreshTick((t) => t + 1)} />
        )}

        {tab === 'cuidados' && (
          <CuidadosView user={user} onDataUpdated={() => setRefreshTick((t) => t + 1)} />
        )}
      </div>

      {/* BARRA INFERIOR METÁLICA (4 ABAS FOCADAS) */}
      <nav style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 60,
        backgroundColor: 'rgba(14, 15, 20, 0.94)',
        backdropFilter: 'blur(18px)',
        borderTop: `1px solid ${TR.border}`,
      }}>
        <div style={{
          maxWidth: 450,
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          padding: '8px 8px max(10px, env(safe-area-inset-bottom))',
        }}>
          {NAV_TABS.map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                  padding: '6px 4px', borderRadius: 12, border: 'none', cursor: 'pointer',
                  background: active ? TR.redSoft : 'transparent',
                  color: active ? TR.redBright : TR.muted,
                }}
              >
                <Icon size={20} strokeWidth={active ? 2.4 : 1.9} />
                <span style={{ fontSize: '0.68rem', fontWeight: active ? 900 : 700, color: active ? '#FFFFFF' : TR.muted }}>
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
