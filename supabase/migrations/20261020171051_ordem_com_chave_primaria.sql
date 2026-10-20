-- A posição é a identidade do item dentro da frase.
-- A mesma figura pode ocorrer várias vezes, cada uma em uma posição diferente.
alter table public.contem add constraint contem_pkey primary key using index contem_frase_ordem_idx;
comment on constraint contem_pkey on public.contem is 'Uma posição por frase; a mesma figura pode aparecer em posições diferentes.';
