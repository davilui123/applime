import { ORANGE, formatBRL, formatMonthLabel, cardStyle } from '../lib/theme';

export default function ResumoView({ plan }) {
  const { mesRef, totaisMes, metas, dividas } = plan;

  const pctComprometido = totaisMes.totalEntradas > 0
    ? Math.min(100, Math.round((totaisMes.totalContas / totaisMes.totalEntradas) * 100))
    : 0;
  const pctExtras = totaisMes.totalEntradas > 0
    ? Math.round((totaisMes.totalExtras / totaisMes.totalEntradas) * 100)
    : 0;

  const totalCaixinhas = metas.reduce((s, m) => s + Number(m.valor_atual || 0), 0);
  const alvoCaixinhas = metas.reduce((s, m) => s + Number(m.valor_alvo || 0), 0);
  const pctCaixinhas = alvoCaixinhas > 0 ? Math.min(100, Math.round((totalCaixinhas / alvoCaixinhas) * 100)) : 0;

  const dividasQuitadas = dividas.filter((d) => d.status === 'quitada').length;
  const dividasRestantes = dividas.filter((d) => d.status !== 'quitada').reduce((s, d) => {
    const alvo = Number(d.valor_acordo || d.valor_total || 0);
    return s + Math.max(0, alvo - Number(d.valor_pago || 0));
  }, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={cardStyle}>
        <div style={{ fontSize: '0.7rem', fontWeight: 800, color: ORANGE.primaryDark, textTransform: 'uppercase', letterSpacing: '0.7px', marginBottom: 4 }}>
          Raio-X · {formatMonthLabel(mesRef)}
        </div>
        <div style={{ fontSize: '1.08rem', fontWeight: 900, color: ORANGE.text, marginBottom: 14 }}>
          Composição da Renda
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
          <div style={{ padding: 12, borderRadius: 14, background: ORANGE.soft }}>
            <div style={{ fontSize: '0.68rem', color: ORANGE.muted, fontWeight: 700 }}>Salário</div>
            <div style={{ fontSize: '1rem', fontWeight: 900, color: ORANGE.primaryDark, marginTop: 2 }}>
              {formatBRL(totaisMes.totalSalario)}
            </div>
          </div>
          <div style={{ padding: 12, borderRadius: 14, background: ORANGE.emeraldSoft }}>
            <div style={{ fontSize: '0.68rem', color: ORANGE.muted, fontWeight: 700 }}>Rendas Extras ({pctExtras}%)</div>
            <div style={{ fontSize: '1rem', fontWeight: 900, color: ORANGE.emerald, marginTop: 2 }}>
              {formatBRL(totaisMes.totalExtras)}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: ORANGE.muted, marginBottom: 5 }}>
          <span>Comprometimento com contas</span>
          <strong style={{ color: pctComprometido > 80 ? ORANGE.rose : ORANGE.text }}>{pctComprometido}%</strong>
        </div>
        <div style={{ height: 8, borderRadius: 99, background: '#F5F5F4', overflow: 'hidden' }}>
          <div style={{
            height: '100%', width: `${pctComprometido}%`, borderRadius: 99,
            background: pctComprometido > 80 ? ORANGE.rose : ORANGE.gradient,
          }} />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div style={cardStyle}>
          <div style={{ fontSize: '0.68rem', fontWeight: 800, color: ORANGE.primary, textTransform: 'uppercase' }}>Caixinhas</div>
          <div style={{ fontSize: '1.15rem', fontWeight: 900, color: ORANGE.text, marginTop: 4 }}>{formatBRL(totalCaixinhas)}</div>
          <div style={{ fontSize: '0.72rem', color: ORANGE.muted, marginTop: 2 }}>{pctCaixinhas}% da meta global</div>
        </div>

        <div style={cardStyle}>
          <div style={{ fontSize: '0.68rem', fontWeight: 800, color: ORANGE.muted, textTransform: 'uppercase' }}>Dívidas</div>
          <div style={{ fontSize: '1.15rem', fontWeight: 900, color: dividasRestantes === 0 ? ORANGE.emerald : ORANGE.text, marginTop: 4 }}>
            {formatBRL(dividasRestantes)}
          </div>
          <div style={{ fontSize: '0.72rem', color: ORANGE.muted, marginTop: 2 }}>
            {dividasQuitadas} quitada{dividasQuitadas !== 1 ? 's' : ''}
          </div>
        </div>
      </div>
    </div>
  );
}
