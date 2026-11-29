import { useState } from 'react';
import { Trophy, ArrowUp, ArrowDown, Flame, SlidersHorizontal, Check, Shield, ShoppingBag, Zap } from 'lucide-react';
import { THEME, LEAGUES, getLeagueInfo, buildWeeklyLeaderboard } from '../lib/theme';
import { SHIELD_COST_XP, MAX_SHIELDS } from '../hooks/useIntelMeData';
import { playCombo } from '../lib/sound';

export default function LeagueTab({ perfil, userName, streak, onUpdateGoals, onBuyShield }) {
  const currentLeague = getLeagueInfo(perfil?.liga_nivel || 1);
  const leaderboard = buildWeeklyLeaderboard(perfil, userName);
  const [editingGoals, setEditingGoals] = useState(false);
  const [metaQ, setMetaQ] = useState(perfil?.meta_questoes_diaria || 5);
  const [metaM, setMetaM] = useState(perfil?.meta_minutos_diaria || 5);
  const [saving, setSaving] = useState(false);
  const [buying, setBuying] = useState(false);
  const [shopMsg, setShopMsg] = useState('');

  async function handleBuyShield() {
    if (!onBuyShield || buying) return;
    setBuying(true);
    setShopMsg('');
    const res = await onBuyShield();
    setBuying(false);
    if (res?.ok) {
      playCombo();
      setShopMsg('Escudo de Ofensiva adicionado! Ele protege 1 dia de ausência automaticamente.');
    } else if (res?.reason) {
      setShopMsg(res.reason);
    }
  }

  async function handleSaveGoals() {
    setSaving(true);
    await onUpdateGoals({
      metaQuestoes: Math.max(1, Number(metaQ) || 5),
      metaMinutos: Math.max(1, Number(metaM) || 5),
    });
    setSaving(false);
    setEditingGoals(false);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, animation: 'intelmeFadeUp 0.25s ease' }}>
      {/* Card da Liga Atual */}
      <div style={{
        background: `linear-gradient(145deg, ${currentLeague.glow} 0%, rgba(17, 24, 39, 0.88) 70%)`,
        border: `1px solid ${currentLeague.color}44`,
        borderRadius: 22, padding: '20px 18px',
        boxShadow: `0 12px 32px rgba(0,0,0,0.3)`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div>
            <div style={{ fontSize: '0.68rem', fontWeight: 700, color: currentLeague.color, textTransform: 'uppercase', letterSpacing: '1px' }}>
              Divisão {currentLeague.level} de {LEAGUES.length}
            </div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 900, color: THEME.text, marginTop: 2 }}>
              {currentLeague.name}
            </h2>
          </div>
          <div style={{
            width: 48, height: 48, borderRadius: 16,
            background: `${currentLeague.color}22`, border: `1.5px solid ${currentLeague.color}55`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Trophy size={24} color={currentLeague.color} />
          </div>
        </div>

        {/* Trilha de Divisões Rookie → Ivy League */}
        <div style={{ display: 'flex', gap: 5, marginBottom: 10 }}>
          {LEAGUES.map((l) => {
            const passed = l.level <= currentLeague.level;
            const isCurrent = l.level === currentLeague.level;
            return (
              <div
                key={l.level}
                title={l.name}
                style={{
                  flex: 1, height: 6, borderRadius: 99,
                  background: passed ? l.color : 'rgba(255,255,255,0.08)',
                  boxShadow: isCurrent ? `0 0 12px ${l.color}` : 'none',
                }}
              />
            );
          })}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: THEME.muted, fontWeight: 600 }}>
          <span>Rookie</span>
          <span>Meta semanal: {currentLeague.targetXp} XP</span>
          <span style={{ color: THEME.pink }}>Ivy League</span>
        </div>
      </div>

      {/* Ranking Semanal */}
      <div style={{
        background: THEME.surface, backdropFilter: 'blur(14px)',
        border: `1px solid ${THEME.border}`, borderRadius: 22, padding: '16px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <span style={{ fontSize: '0.88rem', fontWeight: 800, color: THEME.text }}>Liga Semanal</span>
          <span style={{ fontSize: '0.7rem', color: THEME.emerald, fontWeight: 700 }}>Top 3 sobe no domingo</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          {leaderboard.map((row) => (
            <div
              key={row.id}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '10px 12px', borderRadius: 14,
                background: row.isMe ? `${currentLeague.color}22` : 'rgba(255,255,255,0.025)',
                border: `1px solid ${row.isMe ? `${currentLeague.color}55` : THEME.border}`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{
                  width: 24, height: 24, borderRadius: 8, fontSize: '0.74rem', fontWeight: 800,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: row.zone === 'promo' ? THEME.emeraldDim : row.zone === 'relegation' ? THEME.roseDim : 'rgba(255,255,255,0.06)',
                  color: row.zone === 'promo' ? THEME.emerald : row.zone === 'relegation' ? THEME.rose : THEME.muted,
                }}>
                  {row.rank}
                </span>
                <span style={{ fontSize: '0.84rem', fontWeight: row.isMe ? 800 : 600, color: row.isMe ? THEME.text : THEME.textSecondary }}>
                  {row.name} {row.isMe && '(Você)'}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 800, color: THEME.amber }}>{row.xp} XP</span>
                {row.zone === 'promo' && <ArrowUp size={13} color={THEME.emerald} />}
                {row.zone === 'relegation' && <ArrowDown size={13} color={THEME.rose} />}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Loja de XP — Escudo de Ofensiva */}
      <div style={{
        background: `linear-gradient(145deg, rgba(56, 189, 248, 0.14) 0%, rgba(17, 24, 39, 0.9) 75%)`,
        border: '1px solid rgba(56, 189, 248, 0.3)', borderRadius: 22, padding: '16px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShoppingBag size={17} color={THEME.sky} />
            <span style={{ fontSize: '0.88rem', fontWeight: 800, color: THEME.text }}>Loja de XP</span>
          </div>
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 4,
            fontSize: '0.72rem', fontWeight: 800, color: THEME.sky,
            background: THEME.skyDim, padding: '3px 9px', borderRadius: 99,
          }}>
            <Shield size={12} /> {perfil?.escudos_ofensiva || 0}/{MAX_SHIELDS} escudos
          </span>
        </div>

        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
          padding: '12px', borderRadius: 15, background: 'rgba(255,255,255,0.03)',
          border: `1px solid ${THEME.border}`,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
            <div style={{
              width: 42, height: 42, borderRadius: 13, background: THEME.skyDim,
              border: '1px solid rgba(56,189,248,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>
              <Shield size={21} color={THEME.sky} />
            </div>
            <div>
              <div style={{ fontSize: '0.86rem', fontWeight: 800, color: THEME.text }}>Escudo de Ofensiva</div>
              <div style={{ fontSize: '0.72rem', color: THEME.muted, lineHeight: 1.35, marginTop: 1 }}>
                Congela sua ofensiva por 1 dia se você não conseguir estudar.
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={buying || (perfil?.xp_total || 0) < SHIELD_COST_XP || (perfil?.escudos_ofensiva || 0) >= MAX_SHIELDS}
            onClick={handleBuyShield}
            style={{
              flexShrink: 0, padding: '9px 12px', borderRadius: 12, border: 'none',
              background:
                (perfil?.xp_total || 0) >= SHIELD_COST_XP && (perfil?.escudos_ofensiva || 0) < MAX_SHIELDS
                  ? `linear-gradient(135deg, ${THEME.sky}, ${THEME.indigoSolid})`
                  : 'rgba(255,255,255,0.06)',
              color:
                (perfil?.xp_total || 0) >= SHIELD_COST_XP && (perfil?.escudos_ofensiva || 0) < MAX_SHIELDS
                  ? '#fff'
                  : THEME.hint,
              fontSize: '0.76rem', fontWeight: 800,
              cursor:
                (perfil?.xp_total || 0) >= SHIELD_COST_XP && (perfil?.escudos_ofensiva || 0) < MAX_SHIELDS
                  ? 'pointer'
                  : 'not-allowed',
              display: 'inline-flex', alignItems: 'center', gap: 4,
            }}
          >
            <Zap size={12} /> {buying ? '...' : `${SHIELD_COST_XP} XP`}
          </button>
        </div>

        {shopMsg && (
          <div style={{ marginTop: 10, fontSize: '0.74rem', color: THEME.emerald, fontWeight: 700 }}>
            {shopMsg}
          </div>
        )}
      </div>

      {/* Configuração da Meta Diária da Ofensiva */}
      <div style={{
        background: THEME.surface, backdropFilter: 'blur(14px)',
        border: `1px solid ${THEME.border}`, borderRadius: 22, padding: '16px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Flame size={17} color={THEME.amber} />
            <span style={{ fontSize: '0.88rem', fontWeight: 800, color: THEME.text }}>Meta da Ofensiva</span>
          </div>
          <button
            type="button"
            onClick={() => setEditingGoals((v) => !v)}
            style={{
              background: 'rgba(255,255,255,0.05)', border: `1px solid ${THEME.border}`,
              color: THEME.muted, borderRadius: 10, padding: '5px 10px', fontSize: '0.72rem', fontWeight: 700,
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5,
            }}
          >
            <SlidersHorizontal size={12} /> {editingGoals ? 'Cancelar' : 'Ajustar'}
          </button>
        </div>

        {!editingGoals ? (
          <div style={{ fontSize: '0.8rem', color: THEME.textSecondary, lineHeight: 1.5 }}>
            Para garantir a ofensiva diária (atual: <strong style={{ color: THEME.amber }}>{streak} dias</strong>):{' '}
            <strong style={{ color: THEME.text }}>{perfil?.meta_questoes_diaria || 5} questões</strong> +{' '}
            <strong style={{ color: THEME.text }}>{perfil?.meta_minutos_diaria || 5} min</strong> de estudo ativo.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <label style={{ fontSize: '0.72rem', color: THEME.muted, fontWeight: 700 }}>
                Questões / dia
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={metaQ}
                  onChange={(e) => setMetaQ(e.target.value)}
                  style={{
                    width: '100%', marginTop: 4, padding: '9px 10px', borderRadius: 10,
                    border: `1px solid ${THEME.borderStrong}`, background: 'rgba(255,255,255,0.04)',
                    color: THEME.text, fontWeight: 700,
                  }}
                />
              </label>
              <label style={{ fontSize: '0.72rem', color: THEME.muted, fontWeight: 700 }}>
                Minutos / dia
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={metaM}
                  onChange={(e) => setMetaM(e.target.value)}
                  style={{
                    width: '100%', marginTop: 4, padding: '9px 10px', borderRadius: 10,
                    border: `1px solid ${THEME.borderStrong}`, background: 'rgba(255,255,255,0.04)',
                    color: THEME.text, fontWeight: 700,
                  }}
                />
              </label>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveGoals}
              style={{
                padding: '10px', borderRadius: 12, border: 'none',
                background: THEME.emeraldSolid, color: '#fff', fontWeight: 800, fontSize: '0.82rem',
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              }}
            >
              <Check size={15} /> {saving ? 'Salvando...' : 'Salvar meta diária'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
