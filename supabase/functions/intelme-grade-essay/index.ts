import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function resolveProvider() {
  const groqKey = Deno.env.get('GROQ_API_KEY');
  if (groqKey) {
    return {
      name: 'groq',
      url: 'https://api.groq.com/openai/v1/chat/completions',
      model: 'llama-3.3-70b-versatile',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${groqKey}`,
      },
    };
  }

  const openrouterKey = Deno.env.get('OPENROUTER_API_KEY');
  if (openrouterKey) {
    return {
      name: 'openrouter',
      url: 'https://openrouter.ai/api/v1/chat/completions',
      model: 'meta-llama/llama-3.3-70b-instruct:free',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openrouterKey}`,
      },
    };
  }

  const openaiKey = Deno.env.get('OPENAI_API_KEY');
  if (openaiKey) {
    return {
      name: 'openai',
      url: 'https://api.openai.com/v1/chat/completions',
      model: 'gpt-4o-mini',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openaiKey}`,
      },
    };
  }

  return null;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Sem cabeçalho de autorização' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Não autenticado' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const provider = resolveProvider();
    if (!provider) {
      return new Response(
        JSON.stringify({
          configured: false,
          error: 'Configure GROQ_API_KEY (gratuita em console.groq.com) nas Edge Function Secrets do Supabase para ativar a correção por IA.',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { titulo, enunciado, comandos, padrao_resposta, texto, linhas_estimadas } = await req.json();
    if (!texto || String(texto).trim().length < 40) {
      return new Response(JSON.stringify({ error: 'Escreva um texto um pouco maior antes de enviar para correção.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const systemPrompt = `Você é um examinador experiente da banca Instituto Quadrix corrigindo uma Prova Discursiva (Estudo de Caso) do concurso COREN-SP (Assistente Administrativo).
Avalie rigorosamente em português do Brasil seguindo os 3 critérios oficiais do edital (cada um de 0 a 3 pontos, podendo usar 0, 1, 2 ou 3, ou decimais de 0.5):
- CAC (Conteúdo e Atendimento ao Comando, 0 a 3): peso 7 (70% da nota). Verifique se respondeu todos os comandos com base legal correta.
- OT (Organização Textual, 0 a 3): peso 1.5 (15%). Estrutura dissertativa em prosa (sem tópicos soltos), clareza, coesão e coerência.
- DLP (Domínio da Língua Portuguesa, 0 a 3): peso 1.5 (15%). Ortografia, pontuação, concordância, crase e formalidade.
Considere também a extensão oficial (20 a 30 linhas estimadas; abaixo de 20 linhas penalize CAC/OT e avise o candidato).
Responda EXCLUSIVAMENTE um JSON válido com esta estrutura exata:
{
  "nota_cac": 2.5,
  "nota_ot": 2.5,
  "nota_dlp": 2.5,
  "resumo": "Resumo direto em 2 frases sobre o desempenho geral.",
  "pontos_fortes": ["ponto 1", "ponto 2"],
  "lacunas_comando": ["o que faltou ou pode melhorar no conteúdo/lei"],
  "correcoes_portugues": ["ajuste pontual de gramática/coesão, se houver"],
  "dica_ouro": "Uma orientação prática para subir a nota na próxima versão."
}`;

    const userPrompt = `TEMA: ${titulo}
ENUNCIADO: ${enunciado}
COMANDOS EXIGIDOS:
${Array.isArray(comandos) ? comandos.map((c: string, i: number) => `${i + 1}. ${c}`).join('\n') : ''}

PADRÃO DE RESPOSTA REFERENCIAL:
${padrao_resposta}

LINHAS ESTIMADAS DO CANDIDATO: ${linhas_estimadas} (meta oficial: 20 a 30 linhas)

TEXTO DO CANDIDATO:
"""
${texto}
"""`;

    const aiRes = await fetch(provider.url, {
      method: 'POST',
      headers: provider.headers,
      body: JSON.stringify({
        model: provider.model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (!aiRes.ok) {
      const errBody = await aiRes.text();
      throw new Error(`Erro no provedor ${provider.name} (${aiRes.status}): ${errBody.slice(0, 180)}`);
    }

    const aiJson = await aiRes.json();
    const content = aiJson?.choices?.[0]?.message?.content || '{}';
    const parsed = JSON.parse(content);

    const clamp3 = (v: unknown) => Math.max(0, Math.min(3, Number(v) || 0));
    const cac = clamp3(parsed.nota_cac);
    const ot = clamp3(parsed.nota_ot);
    const dlp = clamp3(parsed.nota_dlp);
    const notaFinal = Math.round((((cac * 7) + (ot * 1.5) + (dlp * 1.5)) / 0.3) * 100) / 100;

    return new Response(
      JSON.stringify({
        configured: true,
        provider: provider.name,
        nota_cac: cac,
        nota_ot: ot,
        nota_dlp: dlp,
        nota_final: notaFinal,
        aprovado: notaFinal >= 50,
        feedback: {
          resumo: parsed.resumo || '',
          pontos_fortes: Array.isArray(parsed.pontos_fortes) ? parsed.pontos_fortes : [],
          lacunas_comando: Array.isArray(parsed.lacunas_comando) ? parsed.lacunas_comando : [],
          correcoes_portugues: Array.isArray(parsed.correcoes_portugues) ? parsed.correcoes_portugues : [],
          dica_ouro: parsed.dica_ouro || '',
        },
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Erro interno ao corrigir redação' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
