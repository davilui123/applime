import { useState } from 'react';
import { X, FileText, Sparkles, Check } from 'lucide-react';
import { IG, CATEGORY_META, parseReservationText } from '../lib/theme';

export default function ImportReservationModal({ duracaoDias = 7, defaultDay = 1, onImport, onClose }) {
  const [rawText, setRawText] = useState('');
  const [parsed, setParsed] = useState(null);
  const [dia, setDia] = useState(defaultDay);

  function handleAnalyze() {
    const res = parseReservationText(rawText);
    if (res) setParsed(res);
  }

  async function handleConfirm(e) {
    e.preventDefault();
    if (!parsed?.titulo?.trim()) return;
    await onImport({ ...parsed, dia: Number(dia) || 1 });
    onClose();
  }

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 130,
        backgroundColor: 'rgba(15, 23, 42, 0.55)', backdropFilter: 'blur(4px)',
        display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 450, maxHeight: '88vh', overflowY: 'auto',
          backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24,
          padding: '18px 18px 26px', animation: 'igFadeUp 0.2s ease',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: IG.blueSoft, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FileText size={17} color={IG.blue} />
            </div>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 900, color: IG.text, margin: 0 }}>Importar Reserva</h3>
              <span style={{ fontSize: '0.68rem', color: IG.muted }}>Cole o texto do e-mail, Booking, Airbnb ou voo</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ width: 32, height: 32, borderRadius: 10, border: `1px solid ${IG.border}`, background: IG.surfaceSoft, color: IG.muted, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <X size={16} />
          </button>
        </div>

        {!parsed ? (
          <>
            <textarea
              rows={6}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={'Cole aqui a confirmação. Exemplo:\nHotel Novotel Bangkok Sukhumvit\nCheck-in 14:00 | Código: BK94821\nEndereço: Sukhumvit Soi 20, Bangkok\nValor: R$ 1.850,00'}
              style={{
                width: '100%', padding: '12px', borderRadius: 14,
                border: `1px solid ${IG.borderStrong}`, backgroundColor: IG.surfaceSoft,
                color: IG.text, fontSize: '0.82rem', lineHeight: 1.45, outline: 'none', boxSizing: 'border-box',
                marginBottom: 12,
              }}
            />

            <button
              type="button"
              disabled={!rawText.trim()}
              onClick={handleAnalyze}
              style={{
                width: '100%', padding: '13px', borderRadius: 14, border: 'none',
                background: !rawText.trim() ? IG.border : IG.headerBg,
                color: !rawText.trim() ? IG.muted : '#FFFFFF',
                fontSize: '0.86rem', fontWeight: 800, cursor: !rawText.trim() ? 'not-allowed' : 'pointer',
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              }}
            >
              <Sparkles size={16} /> Extrair dados da reserva
            </button>
          </>
        ) : (
          <form onSubmit={handleConfirm} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ padding: '8px 12px', borderRadius: 12, background: IG.emeraldSoft, color: '#047857', fontSize: '0.74rem', fontWeight: 800 }}>
              Dados extraídos! Revise e escolha o dia do roteiro:
            </div>

            <div>
              <label style={{ fontSize: '0.68rem', fontWeight: 800, color: IG.muted, display: 'block', marginBottom: 4 }}>Título</label>
              <input
                value={parsed.titulo}
                onChange={(e) => setParsed({ ...parsed, titulo: e.target.value })}
                style={{ width: '100%', padding: '10px 12px', borderRadius: 11, border: `1px solid ${IG.borderStrong}`, fontSize: '0.84rem', fontWeight: 700, boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
              <div>
                <label style={{ fontSize: '0.68rem', fontWeight: 800, color: IG.muted, display: 'block', marginBottom: 4 }}>Dia</label>
                <select
                  value={dia}
                  onChange={(e) => setDia(e.target.value)}
                  style={{ width: '100%', padding: '9px', borderRadius: 11, border: `1px solid ${IG.borderStrong}`, fontSize: '0.82rem', fontWeight: 700 }}
                >
                  {Array.from({ length: duracaoDias }).map((_, i) => (
                    <option key={i + 1} value={i + 1}>Dia {i + 1}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.68rem', fontWeight: 800, color: IG.muted, display: 'block', marginBottom: 4 }}>Horário</label>
                <input
                  value={parsed.horario}
                  onChange={(e) => setParsed({ ...parsed, horario: e.target.value })}
                  style={{ width: '100%', padding: '9px', borderRadius: 11, border: `1px solid ${IG.borderStrong}`, fontSize: '0.82rem', fontWeight: 700, boxSizing: 'border-box' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.68rem', fontWeight: 800, color: IG.muted, display: 'block', marginBottom: 4 }}>Valor (R$)</label>
                <input
                  type="number"
                  value={parsed.custo_estimado}
                  onChange={(e) => setParsed({ ...parsed, custo_estimado: Number(e.target.value) || 0 })}
                  style={{ width: '100%', padding: '9px', borderRadius: 11, border: `1px solid ${IG.borderStrong}`, fontSize: '0.82rem', fontWeight: 700, boxSizing: 'border-box' }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div>
                <label style={{ fontSize: '0.68rem', fontWeight: 800, color: IG.muted, display: 'block', marginBottom: 4 }}>Categoria</label>
                <select
                  value={parsed.categoria}
                  onChange={(e) => setParsed({ ...parsed, categoria: e.target.value })}
                  style={{ width: '100%', padding: '9px', borderRadius: 11, border: `1px solid ${IG.borderStrong}`, fontSize: '0.8rem', fontWeight: 700 }}
                >
                  {Object.entries(CATEGORY_META).map(([k, v]) => (
                    <option key={k} value={k}>{v.emoji} {v.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.68rem', fontWeight: 800, color: IG.muted, display: 'block', marginBottom: 4 }}>Código / Localizador</label>
                <input
                  value={parsed.codigo_reserva}
                  onChange={(e) => setParsed({ ...parsed, codigo_reserva: e.target.value })}
                  placeholder="Ex: ABC123"
                  style={{ width: '100%', padding: '9px', borderRadius: 11, border: `1px solid ${IG.borderStrong}`, fontSize: '0.82rem', fontWeight: 700, boxSizing: 'border-box' }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '0.8fr 1.2fr', gap: 8, marginTop: 4 }}>
              <button
                type="button"
                onClick={() => setParsed(null)}
                style={{ padding: '12px', borderRadius: 12, border: `1px solid ${IG.borderStrong}`, background: '#FFF', color: IG.textSecondary, fontWeight: 700, cursor: 'pointer' }}
              >
                Voltar
              </button>
              <button
                type="submit"
                style={{
                  padding: '12px', borderRadius: 12, border: 'none', background: IG.headerBg,
                  color: '#FFF', fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                }}
              >
                <Check size={16} /> Adicionar ao Dia {dia}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
