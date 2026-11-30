// Briefings completos dos países-meta (Tailândia, China e Bolívia) + fallback inteligente

export const COUNTRY_BRIEFINGS = {
  tailandia: {
    key: 'tailandia',
    pais: 'Tailândia',
    bandeira: '🇹🇭',
    capital: 'Bangkok',
    pontoTuristico: 'Wat Arun (Templo do Amanhecer)',
    image: '/intergo-tailandia.png',
    resumo: 'Mistura vibrante de templos milenares, mercados noturnos, comida de rua incrível e praias paradisíacas no sudeste asiático.',
    idioma: 'Tailandês (Inglês bem falado nas áreas turísticas)',
    moeda: 'Baht Tailandês (THB) · 1 BRL ≈ 6,0 THB',
    visto: 'Brasileiros isentos de visto para turismo (até 90 dias)',
    fuso: '+10h em relação a Brasília',
    tomada: '220V · Tipos A, B, C e O (adaptador universal recomendado)',
    vacina: 'Febre Amarela OBRIGATÓRIA (Certificado Internacional CIVP)',
    melhorEpoca: 'Novembro a Fevereiro (clima seco e ameno)',
    appsEssenciais: ['Grab (Uber + delivery)', 'Google Translate', 'Bolt', '12Go Asia (barcos e trens)'],
    frases: [
      { local: 'Sawasdee krap / ka', significado: 'Olá / Tudo bem (krap = masc., ka = fem.)' },
      { local: 'Khop khun krap / ka', significado: 'Muito obrigado(a)' },
      { local: 'Tao rai?', significado: 'Quanto custa?' },
      { local: 'Mai phet', significado: 'Sem pimenta (salva-vidas na comida de rua!)' },
    ],
    dicas: [
      'Em templos, ombros e joelhos precisam estar cobertos (leve um lenço leve na mochila).',
      'Leve dólares novos ou cartão internacional (Wise/Nomad) e troque na SuperRich para melhor cotação.',
      'Negocie sempre o preço do tuk-tuk antes de subir, ou use o app Grab para preço fechado.',
    ],
  },
  china: {
    key: 'china',
    pais: 'China',
    bandeira: '🇨🇳',
    capital: 'Pequim',
    pontoTuristico: 'Grande Muralha da China (Mutianyu)',
    image: '/intergo-china.png',
    resumo: 'Civilização de 5 mil anos lado a lado com megacidades futuristas, trens-bala a 350 km/h e gastronomia regional fascinante.',
    idioma: 'Mandarim (你的中文 vai brilhar aqui! Pouco inglês fora de hotéis)',
    moeda: 'Yuan / Renminbi (CNY) · 1 BRL ≈ 1,35 CNY',
    visto: 'Isenção temporária p/ brasileiros até 30 dias (confirme antes de embarcar)',
    fuso: '+11h em relação a Brasília',
    tomada: '220V · Tipos A, C e I',
    vacina: 'Febre Amarela recomendada/exigida em conexões específicas (leve CIVP)',
    melhorEpoca: 'Abril–Maio (primavera) e Setembro–Outubro (outono)',
    appsEssenciais: ['Alipay (pagamentos + metrô)', 'WeChat', 'Amap / Apple Maps', 'Trip.com (trens-bala)'],
    frases: [
      { local: 'Nǐ hǎo (你好)', significado: 'Olá!' },
      { local: 'Xièxie (谢谢)', significado: 'Obrigado(a)' },
      { local: 'Duōshao qián? (多少钱?)', significado: 'Quanto custa?' },
      { local: 'Wǒ yào zhège (我要这个)', significado: 'Eu quero este aqui' },
    ],
    dicas: [
      'Configure o Alipay com seu cartão brasileiro ANTES de viajar — quase ninguém usa dinheiro em espécie.',
      'Google, WhatsApp e Instagram são bloqueados no Wi-Fi local: leve eSIM internacional (que já fura o bloqueio).',
      'Passaporte físico é exigido como ingresso em trens-bala e atrações como a Cidade Proibida.',
    ],
  },
  bolivia: {
    key: 'bolivia',
    pais: 'Bolívia',
    bandeira: '🇧🇴',
    capital: 'Sucre / La Paz (sede)',
    pontoTuristico: 'Salar de Uyuni (Espelho d\'Água)',
    image: '/intergo-bolivia.png',
    resumo: 'Paisagens andinas surreais, cultura indígena viva, teleféricos sobre nuvens e o maior deserto de sal do planeta — com ótimo custo-benefício.',
    idioma: 'Espanhol (e línguas andinas Quéchua / Aimará)',
    moeda: 'Boliviano (BOB) · 1 BRL ≈ 1,25 BOB',
    visto: 'Brasileiros entram só com RG (menos de 10 anos) ou Passaporte (até 90 dias)',
    fuso: '-1h em relação a Brasília',
    tomada: '220V · Tipos A e C',
    vacina: 'Febre Amarela OBRIGATÓRIA (CIVP — especialmente para áreas de selva)',
    melhorEpoca: 'Jan–Mar (efeito espelho no Salar) · Mai–Out (céu limpo e seco)',
    appsEssenciais: ['Maps.me (offline)', 'Yango / Uber (La Paz)', 'Google Translate', 'Rome2Rio'],
    frases: [
      { local: '¡Buenos días!', significado: 'Bom dia!' },
      { local: '¿Cuánto cuesta?', significado: 'Quanto custa?' },
      { local: 'Un mate de coca, por favor', significado: 'Um chá de coca (ajuda muito na altitude!)' },
      { local: 'Muchas gracias', significado: 'Muito obrigado(a)' },
    ],
    dicas: [
      'La Paz fica a 3.640m de altitude: no 1º dia ande devagar, beba muita água e evite refeições pesadas.',
      'Em Uyuni faz frio extremo à noite (mesmo no verão): leve segunda pele térmica, corta-vento e protetor labial.',
      'Tenha sempre dinheiro em espécie (Bolivianos) para passeios, mercados e banheiros no Salar.',
    ],
  },
};

export function getCountryBriefing(pais = '') {
  const norm = (pais || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (norm.includes('tailand') || norm.includes('thailand')) return COUNTRY_BRIEFINGS.tailandia;
  if (norm.includes('china')) return COUNTRY_BRIEFINGS.china;
  if (norm.includes('boliv')) return COUNTRY_BRIEFINGS.bolivia;
  return null;
}
