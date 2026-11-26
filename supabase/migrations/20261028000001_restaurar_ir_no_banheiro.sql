-- =====================================================================
-- CAA · MIGRAÇÃO 8 · TEXTO IGUAL AO DA BIBLIOTECA ("Ir no banheiro")
-- ---------------------------------------------------------------------
-- A migração 4 encurtou "Ir no banheiro" para "Banheiro". Na biblioteca PCS o cartão
-- se chama "Ir no banheiro" (uma ação: a criança diz que precisa ir). "Banheiro" é
-- outro cartão (o cômodo da casa). Regra da equipe: o texto do cartão deve ser
-- IDÊNTICO ao da biblioteca. Só o texto volta ao original: figura, id e ligações
-- continuam iguais. Parábola: é devolver a etiqueta certa à gaveta certa.
-- (Aplicada no banco real em 28/10/2026. catalogo.js ainda tem um corretor de segurança.)
-- =====================================================================
update public.palavras_pecs
set txt_palavra = 'Ir no banheiro'
where id_palavra = 37 and txt_palavra = 'Banheiro';
