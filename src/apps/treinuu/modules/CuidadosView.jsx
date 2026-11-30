import { useState, useEffect } from 'react';
import {
  Droplets, Sun, Moon, CheckCircle2, Circle, Scissors,
  Settings, Minus, Plus, Check, Sparkles,
} from 'lucide-react';
import { supabase } from '../../../lib/supabaseClient';
import { TR, todayIso, playWaterDrop, playSetDone } from '../lib/theme';
import { SKINCARE_DEFAULT } from '../lib/exercisesData';

function daysRemaining(lastDateStr, freq) {
  if (!lastDateStr) return 0;
  const last = new Date(`${lastDateStr}T00:00:00`);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const diff = Math.floor((now - last) / (1000 * 60 * 60 * 24));
  return Math.max(0, freq - diff);
}

export default function CuidadosView({ user, onDataUpdated }) {
  const userId = user?.id;
  const hoje = todayIso();

  // Água
  const [waterMl, setWaterMl] = useState(0);
  const [waterGoal, setWaterGoal] = useState(2500);
  const [editingGoal, setEditingGoal] = useState(false);

  // Skincare Manhã & Noite
  const [doneIds, setDoneIds] = useState({});

  // Sono simples (1 toque, sem precisar de smartwatch)
  const [sleepHours, setSleepHours] = useState('7.5');
  const [sleepQuality, setSleepQuality] = useState('otimo');
  const [sleepSavedToday, setSleepSavedToday] = useState(false);
  const [savingSleep, setSavingSleep] = useState(false);

  // Agenda Cabelo & Barba
  const [showAgendaEdit, setShowAgendaEdit] = useState(false);
  const [agenda, setAgenda] = useState({
    hair: { lastDate: hoje, freq: 30 },
    beard: { lastDate: hoje, freq: 14 },
  });

  useEffect(() => {
    if (!userId) return;

    // 1. Água (localStorage diário + meta persistida)
    const savedGoal = Number(localStorage.getItem(`treinuu_water_goal_${userId}`)) || 2500;
    setWaterGoal(savedGoal);
    const savedDate = localStorage.getItem(`treinuu_water_date_${userId}`);
    if (savedDate === hoje) {
      setWaterMl(Number(localStorage.getItem(`treinuu_water_${userId}`)) || 0);
    } else {
      setWaterMl(0);
      localStorage.setItem(`treinuu_water_${userId}`, '0');
      localStorage.setItem(`treinuu_water_date_${userId}`, hoje);
    }

    // 2. Agenda Cabelo & Barba
    try {
      const savedAg = localStorage.getItem(`treinuu_agenda_${userId}`);
      if (savedAg) setAgenda(JSON.parse(savedAg));
    } catch { /* noop */ }

    // 3. Skincare + Água na nuvem (Supabase com fallback local)
    async function loadCare() {
      const [careRes, waterRes] = await Promise.allSettled([
        supabase.from('treinuu_glowup_checklist').select('habit_id, done, updated_at').eq('user_id', userId),
        supabase.from('treinuu_daily_care').select('water_ml, water_goal_ml').eq('user_id', userId).eq('data', hoje).maybeSingle(),
      ]);

      const data = careRes.status === 'fulfilled' ? careRes.value?.data : null;
      const todayStr = new Date().toDateString();
      const map = {};
      (data || []).forEach((row) => {
        if (row.done && new Date(row.updated_at).toDateString() === todayStr) {
          map[row.habit_id] = true;
        }
      });
      setDoneIds(map);

      const cloudWater = waterRes.status === 'fulfilled' ? waterRes.value?.data : null;
      if (cloudWater) {
        setWaterMl(cloudWater.water_ml || 0);
        setWaterGoal(cloudWater.water_goal_ml || 2500);
        localStorage.setItem(`treinuu_water_${userId}`, String(cloudWater.water_ml || 0));
        localStorage.setItem(`treinuu_water_goal_${userId}`, String(cloudWater.water_goal_ml || 2500));
        localStorage.setItem(`treinuu_water_date_${userId}`, hoje);
      }

      // Verifica se já registrou sono hoje
      const startToday = new Date();
      startToday.setHours(0, 0, 0, 0);
      const { data: sleepRows } = await supabase
        .from('treinuu_sleep_history')
        .select('id, sleep_hours')
        .eq('user_id', userId)
        .gte('created_at', startToday.toISOString())
        .limit(1);
      if (sleepRows && sleepRows.length > 0) {
        setSleepSavedToday(true);
        setSleepHours(String(sleepRows[0].sleep_hours));
      }
    }
    loadCare();
  }, [userId, hoje]);

  async function syncWaterCloud(ml, goal) {
    if (!userId) return;
    try {
      await supabase.from('treinuu_daily_care').upsert(
        { user_id: userId, data: hoje, water_ml: ml, water_goal_ml: goal, updated_at: new Date().toISOString() },
        { onConflict: 'user_id,data' },
      );
    } catch { /* fallback local já salvo */ }
  }

  function updateWater(delta) {
    if (!userId) return;
    const next = Math.max(0, Math.min(6000, waterMl + delta));
    setWaterMl(next);
    if (delta > 0) playWaterDrop();
    localStorage.setItem(`treinuu_water_${userId}`, String(next));
    localStorage.setItem(`treinuu_water_date_${userId}`, hoje);
    syncWaterCloud(next, waterGoal);
    onDataUpdated?.();
  }

  function changeGoal(goal) {
    setWaterGoal(goal);
    setEditingGoal(false);
    if (userId) localStorage.setItem(`treinuu_water_goal_${userId}`, String(goal));
    syncWaterCloud(waterMl, goal);
    onDataUpdated?.();
  }

  async function toggleHabit(habitId) {
    if (!userId) return;
    const next = !doneIds[habitId];
    setDoneIds((prev) => ({ ...prev, [habitId]: next }));
    if (next) playSetDone();

    await supabase.from('treinuu_glowup_checklist').upsert({
      user_id: userId,
      habit_id: habitId,
      done: next,
      updated_at: new Date().toISOString(),
    });
    onDataUpdated?.();
  }

  async function saveSleep() {
    if (!userId || savingSleep) return;
    const hoursNum = parseFloat(sleepHours);
    if (!hoursNum || hoursNum <= 0) return;

    setSavingSleep(true);
    const effMap = { otimo: 92, ok: 78, ruim: 58 };
    await supabase.from('treinuu_sleep_history').insert({
      user_id: userId,
      sleep_hours: hoursNum,
      deep_sleep_hours: Number((hoursNum * 0.25).toFixed(1)),
      efficiency_pct: effMap[sleepQuality] || 80,
    });

    const newSono = sleepQuality === 'otimo' ? 92 : sleepQuality === 'ok' ? 75 : 52;
    await supabase.from('treinuu_muscle_map').update({ sono: newSono }).eq('user_id', userId);
    playSetDone();
    setSavingSleep(false);
    setSleepSavedToday(true);
    onDataUpdated?.();
  }

  function markAgendaToday(key) {
    const next = { ...agenda, [key]: { ...agenda[key], lastDate: hoje } };
    setAgenda(next);
    if (userId) localStorage.setItem(`treinuu_agenda_${userId}`, JSON.stringify(next));
    playSetDone();
  }

  function saveAgenda(next) {
    setAgenda(next);
    if (userId) localStorage.setItem(`treinuu_agenda_${userId}`, JSON.stringify(next));
    setShowAgendaEdit(false);
  }

  const waterPct = Math.min(100, Math.round((waterMl / Math.max(1, waterGoal)) * 100));
  const morningItems = SKINCARE_DEFAULT.filter((i) => i.period === 'manha');
  const nightItems = SKINCARE_DEFAULT.filter((i) => i.period === 'noite');
  const totalDone = SKINCARE_DEFAULT.filter((i) => doneIds[i.id]).length;

  const hairLeft = daysRemaining(agenda.hair.lastDate, agenda.hair.freq);
  const beardLeft = daysRemaining(agenda.beard.lastDate, agenda.beard.freq);

  return (
    <div style={{ animation: 'trFadeUp 0.25s ease', display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* 1. HIDRATAÇÃO (PONTO ALTO DIÁRIO) */}
      <section style={{
        background: 'linear-gradient(155deg, rgba(56, 189, 248, 0.14) 0%, #121318 65%)',
        border: `1.5px solid ${waterPct >= 100 ? TR.emerald : 'rgba(56, 189, 248, 0.35)'}`,
        borderRadius: 22,
        padding: '16px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{
              width: 34, height: 34, borderRadius: 11, background: TR.waterSoft,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Droplets size={18} color={TR.water} />
            </div>
            <div>
              <div style={{ fontSize: '0.88rem', fontWeight: 900, color: TR.text }}>Hidratação de Hoje</div>
              <div style={{ fontSize: '0.68rem', color: TR.steel }}>
                Meta: {(waterGoal / 1000).toFixed(1)}L · {waterPct >= 100 ? 'Meta batida!' : `Faltam ${Math.max(0, waterGoal - waterMl)}ml`}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEditingGoal((e) => !e)}
            style={{
              padding: '5px 9px', borderRadius: 9, border: `1px solid ${TR.border}`,
              background: TR.elevated, color: TR.silver, fontSize: '0.68rem', fontWeight: 700, cursor: 'pointer',
            }}
          >
            Meta
          </button>
        </div>

        {editingGoal && (
          <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
            {[2000, 2500, 3000, 3500].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => changeGoal(g)}
                style={{
                  flex: 1, padding: '6px 4px', borderRadius: 9,
                  border: `1px solid ${waterGoal === g ? TR.water : TR.border}`,
                  background: waterGoal === g ? TR.waterSoft : '#0B0C10',
                  color: waterGoal === g ? '#BAE6FD' : TR.muted,
                  fontSize: '0.7rem', fontWeight: 800, cursor: 'pointer',
                }}
              >
                {(g / 1000).toFixed(1)}L
              </button>
            ))}
          </div>
        )}

        {/* Valor grande + Barra */}
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
          <div>
            <span style={{ fontSize: '2rem', fontWeight: 900, color: TR.text, fontVariantNumeric: 'tabular-nums' }}>
              {(waterMl / 1000).toFixed(2)}L
            </span>
            <span style={{ fontSize: '0.8rem', color: TR.muted, fontWeight: 700, marginLeft: 5 }}>
              / {(waterGoal / 1000).toFixed(1)}L
            </span>
          </div>
          <span style={{ fontSize: '0.88rem', fontWeight: 900, color: waterPct >= 100 ? TR.emerald : TR.water }}>
            {waterPct}%
          </span>
        </div>

        <div style={{ height: 9, borderRadius: 99, background: '#1E2430', overflow: 'hidden', marginBottom: 14 }}>
          <div style={{
            height: '100%', width: `${waterPct}%`, borderRadius: 99,
            background: waterPct >= 100
              ? 'linear-gradient(90deg, #10B981, #34D399)'
              : 'linear-gradient(90deg, #0284C7, #38BDF8)',
            transition: 'width 0.35s ease',
          }} />
        </div>

        {/* Botões rápidos de copo/garrafa */}
        <div style={{ display: 'grid', gridTemplateColumns: '0.65fr 1fr 1fr 1fr', gap: 7 }}>
          <button
            type="button"
            onClick={() => updateWater(-200)}
            aria-label="Remover 200ml"
            style={{
              padding: '10px 4px', borderRadius: 12, border: `1px solid ${TR.border}`,
              background: '#0B0C10', color: TR.muted, fontWeight: 800, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <Minus size={15} />
          </button>
          {[
            { ml: 200, label: '+200ml' },
            { ml: 300, label: '+300ml' },
            { ml: 500, label: '+500ml' },
          ].map((btn) => (
            <button
              key={btn.ml}
              type="button"
              onClick={() => updateWater(btn.ml)}
              style={{
                padding: '10px 6px', borderRadius: 12,
                border: '1px solid rgba(56, 189, 248, 0.38)',
                background: 'rgba(56, 189, 248, 0.14)',
                color: '#E0F2FE', fontSize: '0.78rem', fontWeight: 900, cursor: 'pointer',
              }}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </section>

      {/* 2. SKINCARE & ROTINA DIÁRIA (MANHÃ + NOITE) */}
      <section style={{
        background: TR.surfaceMetal,
        border: `1px solid ${TR.borderMetal}`,
        borderRadius: 22,
        padding: '16px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Sparkles size={17} color={TR.redBright} />
            <span style={{ fontSize: '0.88rem', fontWeight: 900, color: TR.text }}>Skincare &amp; Cuidados</span>
          </div>
          <span style={{
            fontSize: '0.72rem', fontWeight: 800, color: totalDone === SKINCARE_DEFAULT.length ? TR.emerald : '#FCA5A5',
            background: '#0B0C10', padding: '4px 10px', borderRadius: 99, border: `1px solid ${TR.border}`,
          }}>
            {totalDone}/{SKINCARE_DEFAULT.length} hoje
          </span>
        </div>

        {/* Manhã */}
        <div style={{ fontSize: '0.68rem', fontWeight: 800, color: TR.amber, textTransform: 'uppercase', letterSpacing: '0.6px', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 7 }}>
          <Sun size={12} /> Rotina da Manhã
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginBottom: 14 }}>
          {morningItems.map((item) => {
            const done = Boolean(doneIds[item.id]);
            return (
              <div
                key={item.id}
                onClick={() => toggleHabit(item.id)}
                style={{
                  padding: '11px 12px', borderRadius: 14, cursor: 'pointer',
                  background: done ? 'rgba(239, 68, 68, 0.1)' : '#0B0C10',
                  border: `1px solid ${done ? TR.redBright + '66' : TR.border}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
                }}
              >
                <div>
                  <div style={{
                    fontSize: '0.82rem', fontWeight: 800, color: done ? TR.silver : TR.text,
                    textDecoration: done ? 'line-through' : 'none',
                  }}>
                    {item.label}
                  </div>
                  <div style={{ fontSize: '0.68rem', color: TR.muted, marginTop: 1 }}>{item.sub}</div>
                </div>
                {done ? <CheckCircle2 size={20} color={TR.redBright} /> : <Circle size={20} color={TR.border} />}
              </div>
            );
          })}
        </div>

        {/* Noite */}
        <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#A78BFA', textTransform: 'uppercase', letterSpacing: '0.6px', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 7 }}>
          <Moon size={12} /> Rotina da Noite
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          {nightItems.map((item) => {
            const done = Boolean(doneIds[item.id]);
            return (
              <div
                key={item.id}
                onClick={() => toggleHabit(item.id)}
                style={{
                  padding: '11px 12px', borderRadius: 14, cursor: 'pointer',
                  background: done ? 'rgba(239, 68, 68, 0.1)' : '#0B0C10',
                  border: `1px solid ${done ? TR.redBright + '66' : TR.border}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
                }}
              >
                <div>
                  <div style={{
                    fontSize: '0.82rem', fontWeight: 800, color: done ? TR.silver : TR.text,
                    textDecoration: done ? 'line-through' : 'none',
                  }}>
                    {item.label}
                  </div>
                  <div style={{ fontSize: '0.68rem', color: TR.muted, marginTop: 1 }}>{item.sub}</div>
                </div>
                {done ? <CheckCircle2 size={20} color={TR.redBright} /> : <Circle size={20} color={TR.border} />}
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. SONO RÁPIDO (SEM OBRIGAR RELÓGIO) */}
      <section style={{
        background: TR.surface, border: `1px solid ${TR.border}`,
        borderRadius: 20, padding: '15px 16px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <span style={{ fontSize: '0.84rem', fontWeight: 900, color: TR.text, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Moon size={15} color="#A78BFA" /> Sono da última noite
          </span>
          {sleepSavedToday && (
            <span style={{ fontSize: '0.68rem', fontWeight: 800, color: TR.emerald }}>Registrado ✓</span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <input
            type="number"
            step="0.5"
            min="2"
            max="14"
            value={sleepHours}
            onChange={(e) => setSleepHours(e.target.value)}
            style={{
              width: 78, padding: '9px 10px', borderRadius: 11,
              background: '#0B0C10', border: `1px solid ${TR.border}`,
              color: TR.text, fontSize: '0.88rem', fontWeight: 800, textAlign: 'center', outline: 'none',
            }}
          />
          <span style={{ fontSize: '0.76rem', color: TR.steel, fontWeight: 700 }}>horas</span>

          <div style={{ display: 'flex', gap: 5, flex: 1 }}>
            {[
              { id: 'otimo', label: 'Ótimo' },
              { id: 'ok', label: 'Ok' },
              { id: 'ruim', label: 'Ruim' },
            ].map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => setSleepQuality(q.id)}
                style={{
                  flex: 1, padding: '8px 4px', borderRadius: 10,
                  border: `1px solid ${sleepQuality === q.id ? TR.redBright : TR.border}`,
                  background: sleepQuality === q.id ? TR.redSoft : '#0B0C10',
                  color: sleepQuality === q.id ? '#FFF' : TR.muted,
                  fontSize: '0.72rem', fontWeight: 800, cursor: 'pointer',
                }}
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          disabled={savingSleep}
          onClick={saveSleep}
          style={{
            width: '100%', padding: '10px', borderRadius: 12,
            border: `1px solid ${TR.borderMetal}`, background: TR.elevated,
            color: TR.text, fontSize: '0.78rem', fontWeight: 800, cursor: 'pointer',
          }}
        >
          {savingSleep ? 'Salvando...' : sleepSavedToday ? 'Atualizar sono de hoje' : 'Registrar sono'}
        </button>
      </section>

      {/* 4. AGENDA DE CABELO & BARBA */}
      <section style={{
        background: TR.surface, border: `1px solid ${TR.border}`,
        borderRadius: 20, padding: '15px 16px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <span style={{ fontSize: '0.84rem', fontWeight: 900, color: TR.text, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Scissors size={15} color={TR.silver} /> Cabelo &amp; Barba
          </span>
          <button
            type="button"
            onClick={() => setShowAgendaEdit((s) => !s)}
            style={{
              background: 'none', border: 'none', color: TR.steel, cursor: 'pointer',
              display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.7rem', fontWeight: 700,
            }}
          >
            <Settings size={13} /> Ajustar ciclos
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {[
            { key: 'hair', label: 'Corte de Cabelo', left: hairLeft, freq: agenda.hair.freq },
            { key: 'beard', label: 'Barba / Acabamento', left: beardLeft, freq: agenda.beard.freq },
          ].map((item) => (
            <div key={item.key} style={{
              background: '#0B0C10', borderRadius: 14, padding: '12px',
              border: `1px solid ${item.left <= 2 ? TR.redBright + '80' : TR.border}`,
            }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, color: TR.steel }}>{item.label}</div>
              <div style={{ fontSize: '1.18rem', fontWeight: 900, color: item.left === 0 ? TR.redBright : TR.text, margin: '4px 0 8px' }}>
                {item.left === 0 ? 'Hora de fazer!' : `em ${item.left}d`}
              </div>
              <button
                type="button"
                onClick={() => markAgendaToday(item.key)}
                style={{
                  width: '100%', padding: '7px', borderRadius: 9,
                  border: `1px solid ${TR.borderMetal}`, background: TR.elevated,
                  color: TR.silver, fontSize: '0.7rem', fontWeight: 800, cursor: 'pointer',
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4,
                }}
              >
                <Check size={12} /> Fiz hoje
              </button>
            </div>
          ))}
        </div>

        {showAgendaEdit && (
          <div style={{ marginTop: 12, paddingTop: 12, borderTop: `1px solid ${TR.border}`, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label style={{ fontSize: '0.68rem', color: TR.muted, display: 'block', marginBottom: 4 }}>Cabelo (a cada X dias)</label>
              <input
                type="number"
                value={agenda.hair.freq}
                onChange={(e) => saveAgenda({ ...agenda, hair: { ...agenda.hair, freq: Math.max(5, Number(e.target.value) || 30) } })}
                style={{ width: '100%', padding: '8px', borderRadius: 9, background: '#0B0C10', border: `1px solid ${TR.border}`, color: TR.text, fontWeight: 800 }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.68rem', color: TR.muted, display: 'block', marginBottom: 4 }}>Barba (a cada X dias)</label>
              <input
                type="number"
                value={agenda.beard.freq}
                onChange={(e) => saveAgenda({ ...agenda, beard: { ...agenda.beard, freq: Math.max(2, Number(e.target.value) || 14) } })}
                style={{ width: '100%', padding: '8px', borderRadius: 9, background: '#0B0C10', border: `1px solid ${TR.border}`, color: TR.text, fontWeight: 800 }}
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
