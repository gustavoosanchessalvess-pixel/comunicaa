-- =====================================================================
-- CAA · MIGRAÇÃO 5 · CONTA INFANTIL ÚNICA
-- ---------------------------------------------------------------------
-- A interface não oferece mais perfis de responsável ou profissional.
-- Preservamos todas as contas e frases: apenas normalizamos o marcador
-- técnico "perfil" exigido pelo DER para o valor "autista".
-- =====================================================================

update public.usuario
set perfil = 'autista'
where perfil in ('responsavel', 'profissional');

alter table public.usuario
  drop constraint if exists usuario_perfil_check;

alter table public.usuario
  add constraint usuario_perfil_check
  check (perfil = 'autista');

comment on column public.usuario.perfil is
  'Marcador técnico fixo autista: o CAA usa uma única conta infantil acompanhada pelo responsável.';
