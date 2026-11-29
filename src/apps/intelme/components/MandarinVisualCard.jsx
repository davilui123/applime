// Ilustrações visuais vetoriais (SVG) para fixação visual no Mandarim — instantâneas e 100% offline

export const MANDARIN_VISUALS = {
  tones: {
    label: 'Curva dos 4 Tons',
    bg: 'linear-gradient(135deg, rgba(56,189,248,0.18), rgba(244,114,182,0.18))',
    render: () => (
      <svg viewBox="0 0 260 88" style={{ width: '100%', height: 84, display: 'block' }}>
        {/* 1º tom */}
        <text x="28" y="18" fill="#38BDF8" fontSize="11" fontWeight="800" textAnchor="middle">1º mā</text>
        <path d="M 10 34 L 46 34" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" fill="none" />
        <text x="28" y="76" fill="#94A3B8" fontSize="10" textAnchor="middle">mãe</text>

        {/* 2º tom */}
        <text x="95" y="18" fill="#34D399" fontSize="11" fontWeight="800" textAnchor="middle">2º má</text>
        <path d="M 77 56 L 113 30" stroke="#34D399" strokeWidth="4" strokeLinecap="round" fill="none" />
        <text x="95" y="76" fill="#94A3B8" fontSize="10" textAnchor="middle">cânhamo</text>

        {/* 3º tom */}
        <text x="162" y="18" fill="#FBBF24" fontSize="11" fontWeight="800" textAnchor="middle">3º mǎ</text>
        <path d="M 144 42 Q 162 66 180 38" stroke="#FBBF24" strokeWidth="4" strokeLinecap="round" fill="none" />
        <text x="162" y="76" fill="#94A3B8" fontSize="10" textAnchor="middle">cavalo</text>

        {/* 4º tom */}
        <text x="229" y="18" fill="#FB7185" fontSize="11" fontWeight="800" textAnchor="middle">4º mà</text>
        <path d="M 211 28 L 247 58" stroke="#FB7185" strokeWidth="4" strokeLinecap="round" fill="none" />
        <text x="229" y="76" fill="#94A3B8" fontSize="10" textAnchor="middle">xingar</text>
      </svg>
    ),
  },
  greeting: {
    label: 'Saudação · nǐ hǎo',
    bg: 'linear-gradient(135deg, rgba(244,114,182,0.2), rgba(129,140,248,0.18))',
    emoji: '👋',
    caption: 'nǐ hǎo → ní hǎo (2º + 3º tom)',
  },
  sorry: {
    label: 'Cortesia · duìbuqǐ',
    bg: 'linear-gradient(135deg, rgba(129,140,248,0.2), rgba(56,189,248,0.16))',
    emoji: '🙏',
    caption: 'duìbuqǐ → méi guānxi',
  },
  globe: {
    label: 'Países · guó / rén',
    bg: 'linear-gradient(135deg, rgba(56,189,248,0.2), rgba(52,211,153,0.18))',
    emoji: '🇧🇷 🇨🇳',
    caption: 'Bāxīrén · Zhōngguórén',
  },
  question: {
    label: 'Pergunta · ma / shénme',
    bg: 'linear-gradient(135deg, rgba(251,191,36,0.2), rgba(129,140,248,0.16))',
    emoji: '❓',
    caption: 'Frase + 吗 (ma) = Pergunta',
  },
  adjective: {
    label: 'Adjetivo · hěn (sem shì!)',
    bg: 'linear-gradient(135deg, rgba(52,211,153,0.2), rgba(56,189,248,0.16))',
    emoji: '✨',
    caption: 'Wǒ hěn hǎo · Wǒ hěn máng',
  },
  possession: {
    label: 'Posse · de (的) & Ter · yǒu (有)',
    bg: 'linear-gradient(135deg, rgba(192,132,252,0.2), rgba(244,114,182,0.16))',
    emoji: '🎒',
    caption: 'wǒ de (meu) · wǒ yǒu (eu tenho)',
  },
  numbers: {
    label: 'Números · 1 a 99',
    bg: 'linear-gradient(135deg, rgba(251,191,36,0.22), rgba(249,115,22,0.16))',
    emoji: '🔢',
    caption: 'èrshíwǔ = 2 × 10 + 5 = 25',
  },
  calendar: {
    label: 'Tempo · Ano → Mês → Dia',
    bg: 'linear-gradient(135deg, rgba(56,189,248,0.2), rgba(251,191,36,0.16))',
    emoji: '📅',
    caption: 'jīntiān (hoje) · míngtiān (amanhã)',
  },
  shopping: {
    label: 'Compras · duōshao qián?',
    bg: 'linear-gradient(135deg, rgba(251,191,36,0.2), rgba(52,211,153,0.18))',
    emoji: '🛍️',
    caption: 'tài guì le! · piányi yìdiǎr',
  },
  food: {
    label: 'Comida & Bebida · chī / hē',
    bg: 'linear-gradient(135deg, rgba(52,211,153,0.22), rgba(251,191,36,0.16))',
    emoji: '🍜 ☕',
    caption: 'mǐfàn · chá · kāfēi · shuǐ',
  },
  home: {
    label: 'Lugar ANTES da Ação · zài',
    bg: 'linear-gradient(135deg, rgba(129,140,248,0.2), rgba(52,211,153,0.18))',
    emoji: '🏠 📚',
    caption: 'Wǒ zài jiā xuéxí Hànyǔ',
  },
  family: {
    label: 'Família & Transporte',
    bg: 'linear-gradient(135deg, rgba(244,114,182,0.2), rgba(251,191,36,0.18))',
    emoji: '👨‍👩‍👧‍👦 🚇',
    caption: 'bàba · māma · péngyou · dìtiě',
  },
};

export default function MandarinVisualCard({ visualKey }) {
  const item = MANDARIN_VISUALS[visualKey];
  if (!item) return null;

  return (
    <div style={{
      borderRadius: 16,
      padding: item.render ? '10px 10px 6px' : '14px 16px',
      background: item.bg,
      border: '1px solid rgba(255,255,255,0.1)',
      marginBottom: 14,
      textAlign: 'center',
    }}>
      {item.render ? (
        item.render()
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
          <div style={{ fontSize: '2.1rem', lineHeight: 1 }}>{item.emoji}</div>
          <div style={{ textAlign: 'left' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#F8FAFC', letterSpacing: '0.3px' }}>
              {item.label}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#CBD5E1', marginTop: 2, fontWeight: 600 }}>
              {item.caption}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
