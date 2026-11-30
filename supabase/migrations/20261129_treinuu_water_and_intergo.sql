-- Execute este script no SQL Editor do seu projeto Supabase (IBRead / Applime)
-- Ele ativa:
--   1. Sincronização de Água na nuvem no Treinuu (treinuu_daily_care)
--   2. Todas as tabelas do novo app InterGo (viagens, roteiros e divisão de gastos)

CREATE TABLE IF NOT EXISTS public.treinuu_daily_care (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  data date NOT NULL DEFAULT CURRENT_DATE,
  water_ml integer NOT NULL DEFAULT 0 CHECK (water_ml >= 0 AND water_ml <= 10000),
  water_goal_ml integer NOT NULL DEFAULT 2500 CHECK (water_goal_ml >= 500 AND water_goal_ml <= 8000),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, data)
);

CREATE INDEX IF NOT EXISTS idx_treinuu_daily_care_user_data ON public.treinuu_daily_care (user_id, data DESC);
ALTER TABLE public.treinuu_daily_care ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "treinuu_daily_care_all" ON public.treinuu_daily_care;
CREATE POLICY "treinuu_daily_care_all" ON public.treinuu_daily_care
  FOR ALL USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);

CREATE TABLE IF NOT EXISTS public.intergo_viagens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  titulo text NOT NULL,
  pais text NOT NULL,
  cidade_principal text,
  data_inicio date,
  duracao_dias integer NOT NULL DEFAULT 7 CHECK (duracao_dias >= 1 AND duracao_dias <= 90),
  orcamento_estimado numeric(12,2) NOT NULL DEFAULT 0,
  viajantes jsonb NOT NULL DEFAULT '["Eu"]'::jsonb,
  greena_meta_id uuid REFERENCES public.greena_metas(id) ON DELETE SET NULL,
  cor text NOT NULL DEFAULT '#0EA5E9',
  emoji text NOT NULL DEFAULT '✈️',
  lat double precision,
  lng double precision,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_intergo_viagens_user ON public.intergo_viagens (user_id, created_at DESC);
ALTER TABLE public.intergo_viagens ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "intergo_viagens_all" ON public.intergo_viagens;
CREATE POLICY "intergo_viagens_all" ON public.intergo_viagens
  FOR ALL USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);

CREATE TABLE IF NOT EXISTS public.intergo_roteiro_itens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  viagem_id uuid NOT NULL REFERENCES public.intergo_viagens(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  dia integer NOT NULL DEFAULT 1 CHECK (dia >= 1 AND dia <= 90),
  horario text DEFAULT '09:00',
  titulo text NOT NULL,
  categoria text NOT NULL DEFAULT 'ponto_turistico' CHECK (categoria IN ('atracao', 'restaurante', 'hotel', 'ponto_turistico', 'transporte')),
  endereco text,
  lat double precision,
  lng double precision,
  custo_estimado numeric(12,2) NOT NULL DEFAULT 0,
  codigo_reserva text,
  notas text,
  concluido boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_intergo_roteiro_viagem ON public.intergo_roteiro_itens (viagem_id, dia, horario);
ALTER TABLE public.intergo_roteiro_itens ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "intergo_roteiro_itens_all" ON public.intergo_roteiro_itens;
CREATE POLICY "intergo_roteiro_itens_all" ON public.intergo_roteiro_itens
  FOR ALL USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);

CREATE TABLE IF NOT EXISTS public.intergo_gastos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  viagem_id uuid NOT NULL REFERENCES public.intergo_viagens(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  descricao text NOT NULL,
  valor numeric(12,2) NOT NULL CHECK (valor > 0),
  pago_por text NOT NULL DEFAULT 'Eu',
  dividir_entre jsonb NOT NULL DEFAULT '["Eu"]'::jsonb,
  categoria text NOT NULL DEFAULT 'geral',
  data date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_intergo_gastos_viagem ON public.intergo_gastos (viagem_id, data DESC);
ALTER TABLE public.intergo_gastos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "intergo_gastos_all" ON public.intergo_gastos;
CREATE POLICY "intergo_gastos_all" ON public.intergo_gastos
  FOR ALL USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
