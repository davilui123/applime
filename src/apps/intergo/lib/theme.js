// Paleta, categorias, parser de reservas e templates (Tailândia, China e Bolívia) do InterGo

export const IG = {
  bg: '#F3F7FA',
  surface: '#FFFFFF',
  surfaceSoft: '#F8FAFC',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',

  headerBg: 'linear-gradient(145deg, #0369A1 0%, #0284C7 55%, #0EA5E9 100%)',
  blue: '#0284C7',
  blueDark: '#0369A1',
  blueSoft: '#E0F2FE',
  blueBorder: '#BAE6FD',

  orange: '#EA580C', // cor do Greena para badges de integração
  orangeSoft: '#FFF7ED',
  emerald: '#10B981',
  emeraldSoft: '#ECFDF5',
  violet: '#7C3AED',
  rose: '#E11D48',
  amber: '#D97706',

  text: '#0F172A',
  textSecondary: '#334155',
  muted: '#64748B',
  hint: '#94A3B8',
};

export const CATEGORY_META = {
  ponto_turistico: { label: 'Ponto Turístico', color: '#0284C7', bg: '#E0F2FE', emoji: '🏛️' },
  atracao:         { label: 'Atração / Passeio', color: '#E11D48', bg: '#FFE4E6', emoji: '🎟️' },
  restaurante:     { label: 'Restaurante', color: '#EA580C', bg: '#FFEDD5', emoji: '🍜' },
  hotel:           { label: 'Hotel / Hospedagem', color: '#7C3AED', bg: '#EDE9FE', emoji: '🏨' },
  transporte:      { label: 'Voo / Transporte', color: '#059669', bg: '#D1FAE5', emoji: '✈️' },
};

export function formatBRL(val) {
  return Number(val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function monthsUntil(dateStr) {
  if (!dateStr) return 12;
  const target = new Date(`${dateStr}T00:00:00`);
  const now = new Date();
  const months = (target.getFullYear() - now.getFullYear()) * 12 + (target.getMonth() - now.getMonth());
  return Math.max(1, months);
}

export function daysUntilDate(dateStr) {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T00:00:00`);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.ceil((target - now) / (1000 * 60 * 60 * 24));
}

// ─── PARSER INTELIGENTE DE RESERVAS (COPIAR E COLAR TEXTO) ───────────────────
export function parseReservationText(raw) {
  const text = (raw || '').trim();
  if (!text) return null;

  const lower = text.toLowerCase();
  let categoria = 'atracao';
  if (/voo|flight|latam|gol|azul|emirates|qatar|aeroporto|boarding|embarque|pnr|companhia/.test(lower)) {
    categoria = 'transporte';
  } else if (/hotel|hostel|resort|airbnb|booking|check-in|checkin|hospedagem|diária|quarto/.test(lower)) {
    categoria = 'hotel';
  } else if (/restaurante|jantar|almoço|café|bistrô|mesa|reserva gastron/.test(lower)) {
    categoria = 'restaurante';
  } else if (/museu|templo|mirante|parque|palácio|monumento/.test(lower)) {
    categoria = 'ponto_turistico';
  }

  // Código localizador / confirmação
  const codeMatch = text.match(/(?:c[óo]digo|localizador|pnr|reserva|confirma[çc][ãa]o|booking(?:\s*id)?|ref)[:#\s-]*([A-Z0-9-]{4,14})/i);
  const codigo_reserva = codeMatch ? codeMatch[1].toUpperCase() : '';

  // Horário HH:MM
  const timeMatch = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  const horario = timeMatch ? `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}` : '10:00';

  // Valor monetário (R$ ou USD)
  const moneyMatch = text.match(/(?:R\$|BRL)\s*([\d.,]+)/i) || text.match(/(?:USD|\$)\s*([\d.,]+)/i);
  let custo_estimado = 0;
  if (moneyMatch) {
    const cleaned = moneyMatch[1].replace(/\./g, '').replace(',', '.');
    const parsed = parseFloat(cleaned);
    if (!Number.isNaN(parsed)) custo_estimado = parsed;
  }

  // Título: primeira linha significativa
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length >= 3);
  const titulo = (lines[0] || 'Reserva importada').slice(0, 72);

  // Endereço se houver
  const addrMatch = text.match(/(?:endere[çc]o|address|local|rua|av\.|avenida)[:\s]+([^\n]{5,90})/i);
  const endereco = addrMatch ? addrMatch[1].trim() : '';

  return {
    titulo,
    categoria,
    horario,
    codigo_reserva,
    custo_estimado,
    endereco,
    notas: text.slice(0, 260),
  };
}

// ─── TEMPLATES PRONTOS: TAILÂNDIA, CHINA E BOLÍVIA ───────────────────────────
export const DESTINATION_TEMPLATES = [
  {
    id: 'tailandia',
    emoji: '🇹🇭',
    titulo: 'Tailândia 2027',
    pais: 'Tailândia',
    cidade_principal: 'Bangkok, Chiang Mai & Phi Phi',
    duracao_dias: 10,
    data_inicio: '2027-05-10',
    orcamento_estimado: 14500,
    cor: '#0284C7',
    lat: 13.7563,
    lng: 100.5018,
    destaque: 'Templos dourados, street food e praias cristalinas.',
    itens: [
      { dia: 1, horario: '14:00', titulo: 'Check-in Hotel em Sukhumvit', categoria: 'hotel', endereco: 'Sukhumvit Rd, Bangkok', lat: 13.7367, lng: 100.5608, custo_estimado: 1800 },
      { dia: 1, horario: '19:30', titulo: 'Jantar no Jodd Fairs Night Market', categoria: 'restaurante', endereco: 'Rama IX Rd, Bangkok', lat: 13.7567, lng: 100.5662, custo_estimado: 120 },
      { dia: 2, horario: '09:00', titulo: 'Grand Palace & Wat Phra Kaew', categoria: 'ponto_turistico', endereco: 'Phra Borom Maha Ratchawang, Bangkok', lat: 13.7500, lng: 100.4913, custo_estimado: 90 },
      { dia: 2, horario: '14:00', titulo: 'Wat Arun (Templo do Amanhecer)', categoria: 'ponto_turistico', endereco: 'Bangkok Yai, Bangkok', lat: 13.7437, lng: 100.4888, custo_estimado: 45 },
      { dia: 3, horario: '10:00', titulo: 'Mercado de Fim de Semana Chatuchak', categoria: 'atracao', endereco: 'Kamphaeng Phet 2 Rd, Bangkok', lat: 13.7999, lng: 100.5503, custo_estimado: 200 },
      { dia: 4, horario: '08:30', titulo: 'Voo Bangkok → Chiang Mai', categoria: 'transporte', endereco: 'Aeroporto Don Mueang / CNX', lat: 18.7717, lng: 98.9628, custo_estimado: 320 },
      { dia: 5, horario: '09:00', titulo: 'Templo Wat Phra That Doi Suthep', categoria: 'ponto_turistico', endereco: 'Doi Suthep, Chiang Mai', lat: 18.8049, lng: 98.9216, custo_estimado: 60 },
      { dia: 7, horario: '09:00', titulo: 'Passeio de Barco Maya Bay & Ilhas Phi Phi', categoria: 'atracao', endereco: 'Ko Phi Phi Don, Krabi', lat: 7.7407, lng: 98.7784, custo_estimado: 380 },
    ],
  },
  {
    id: 'china',
    emoji: '🇨🇳',
    titulo: 'China Imperdível',
    pais: 'China',
    cidade_principal: 'Pequim, Xi\'an & Xangai',
    duracao_dias: 12,
    data_inicio: '2027-09-15',
    orcamento_estimado: 18000,
    cor: '#DC2626',
    lat: 39.9042,
    lng: 116.4074,
    destaque: 'Muralha da China, Cidade Proibida, trem-bala e Xangai futurista.',
    itens: [
      { dia: 1, horario: '15:00', titulo: 'Check-in Hotel em Wangfujing', categoria: 'hotel', endereco: 'Dongcheng, Pequim', lat: 39.9139, lng: 116.4109, custo_estimado: 2400 },
      { dia: 2, horario: '08:30', titulo: 'Cidade Proibida & Praça Tiananmen', categoria: 'ponto_turistico', endereco: '4 Jingshan Front St, Pequim', lat: 39.9163, lng: 116.3972, custo_estimado: 70 },
      { dia: 2, horario: '19:00', titulo: 'Pato de Pequim Tradicional', categoria: 'restaurante', endereco: 'Qianmen Street, Pequim', lat: 39.8994, lng: 116.3978, custo_estimado: 190 },
      { dia: 3, horario: '07:30', titulo: 'Grande Muralha da China (Mutianyu)', categoria: 'atracao', endereco: 'Huairou District, Pequim', lat: 40.4319, lng: 116.5704, custo_estimado: 280 },
      { dia: 5, horario: '09:00', titulo: 'Trem-Bala Pequim → Xi\'an', categoria: 'transporte', endereco: 'Beijing West Railway Station', lat: 34.3416, lng: 108.9398, custo_estimado: 420 },
      { dia: 6, horario: '09:00', titulo: 'Exército de Terracota', categoria: 'ponto_turistico', endereco: 'Lintong District, Xi\'an', lat: 34.3841, lng: 109.2785, custo_estimado: 130 },
      { dia: 8, horario: '18:30', titulo: 'Caminhada no The Bund (Skyline)', categoria: 'ponto_turistico', endereco: 'Zhongshan East 1st Rd, Xangai', lat: 31.2400, lng: 121.4900, custo_estimado: 0 },
      { dia: 9, horario: '10:00', titulo: 'Jardim Yu & Cidade Antiga', categoria: 'atracao', endereco: 'Huangpu, Xangai', lat: 31.2272, lng: 121.4921, custo_estimado: 50 },
    ],
  },
  {
    id: 'bolivia',
    emoji: '🇧🇴',
    titulo: 'Bolívia & Salar de Uyuni',
    pais: 'Bolívia',
    cidade_principal: 'La Paz & Uyuni',
    duracao_dias: 7,
    data_inicio: '2027-07-05',
    orcamento_estimado: 6200,
    cor: '#059669',
    lat: -16.4897,
    lng: -68.1193,
    destaque: 'Teleféricos nas nuvens, cordilheira andina e o maior deserto de sal.',
    itens: [
      { dia: 1, horario: '14:00', titulo: 'Check-in Hotel em Sopocachi', categoria: 'hotel', endereco: 'Sopocachi, La Paz', lat: -16.5105, lng: -68.1282, custo_estimado: 900 },
      { dia: 2, horario: '09:30', titulo: 'Circuito Mi Teleférico & Mercado das Bruxas', categoria: 'ponto_turistico', endereco: 'Calle Linares, La Paz', lat: -16.4966, lng: -68.1384, custo_estimado: 40 },
      { dia: 2, horario: '15:00', titulo: 'Valle de la Luna', categoria: 'atracao', endereco: 'Mallasa, La Paz', lat: -16.5673, lng: -68.0942, custo_estimado: 65 },
      { dia: 3, horario: '20:00', titulo: 'Ônibus Leito / Voo La Paz → Uyuni', categoria: 'transporte', endereco: 'Terminal La Paz / Uyuni', lat: -20.4603, lng: -66.8260, custo_estimado: 280 },
      { dia: 4, horario: '10:30', titulo: 'Cemitério de Trens & Hotel de Sal', categoria: 'ponto_turistico', endereco: 'Uyuni, Potosí', lat: -20.4839, lng: -66.8358, custo_estimado: 150 },
      { dia: 4, horario: '15:00', titulo: 'Salar de Uyuni + Pôr do Sol Espelhado', categoria: 'atracao', endereco: 'Salar de Uyuni', lat: -20.1338, lng: -67.4891, custo_estimado: 850 },
      { dia: 5, horario: '09:00', titulo: 'Isla Incahuasi (Ilha dos Cactos)', categoria: 'ponto_turistico', endereco: 'Centro do Salar de Uyuni', lat: -20.2427, lng: -67.6248, custo_estimado: 50 },
    ],
  },
];

export const INTERGO_CSS = `
  @keyframes igFadeUp {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .leaflet-container {
    font-family: inherit;
    border-radius: 18px;
  }
`;
