# Diagnóstico do nicho pet (01/12/2026)

[E] = evidência com fonte; [H] = hipótese. Sem acesso ao funil de produção: as notas olham o código, não o uso real.

## Nota geral de encaixe com o tutor brasileiro: 6 de 10

Acerta o centro (lembrar a vacina, mostrar a carteirinha), mas para antes da pergunta real do tutor: "posso deixar no hotel / viajar com ele?".

## 1. Os 5 maiores trabalhos do tutor e quanto o app atende

| Trabalho do tutor | Evidência | Nota | O que o código mostra |
|---|---|---|---|
| Não esquecer vacina e reforço | [E] 28% dos lares com cão ou gato não tinham todos os animais com antirrábica em 2019 (IBGE, PNS 2019, publ. 2020: [IBGE](https://anda.ibge.gov.br/media/com_mediaibge/arquivos/a09d971b8c3d3aebfe7e686cc221bc3d.pdf)). 46,1% dos lares têm cão e 19,3% têm gato (mesma fonte) | 8 | Foto da carteirinha, cadastro de memória, lembrete (`VaccineQuickStart.tsx`) |
| Apresentar a carteirinha a hotel, creche, tosa | [E] Hotéis pedem polivalente, antirrábica, gripe, giárdia, vermífugo e antipulgas em dia ([CNN Brasil](https://www.cnnbrasil.com.br/lifestyle/5-fatos-importantes-antes-de-deixar-seu-cachorro-no-hotelzinho-e-viajar/); [Correio Braziliense, dez/2024](https://www.correiobraziliense.com.br/revista-do-correio/2024/12/7012339-8-dicas-para-escolher-o-hotel-para-deixar-o-cachorro-nas-ferias.html)) | 6 | WhatsApp com texto pronto. **A carteirinha pública não mostra vermífugo nem antipulgas** (`public/carteirinha/[petId]/page.tsx`) nem diz se atende à lista do hotel |
| Vermífugo e antipulgas em dia | [E] Mesma lista dos hotéis acima | 7 | Existe com lembrete (`routers/protections.py`); fica fora do documento enviado |
| Viajar (avião, ônibus, outro estado) | [E] Viagem nacional pede atestado de saúde do veterinário e antirrábica aplicada há mais de 30 dias e menos de 1 ano ([Idec](https://idec.org.br/print/24439); [CRMV-RJ, dez/2024](https://crmvrj.org.br/wp-content/uploads/2024/12/atestado_de_saude_para_viagens_de_caes_e_gatos.pdf)). Prazo de 10 dias para o atestado aparece em imprensa de 2021 ([O Povo](https://www.opovo.com.br/noticias/brasil/2021/11/23/viagem-aerea-com-animais-o-que-pode-e-o-que-nao-pode-na-hora-de-viajar-com-o-pet.html)) [H: varia por companhia] | 3 | Só a frase `wallet.travelTip`. Sem regra dos 30 dias nem lembrete do atestado |
| Saber quando é urgente sem virar diagnóstico | [E] Teleorientação não pode dar diagnóstico; telemedicina só por veterinário com CRMV ativo (Resolução CFMV 1.465/2022: [LegisWeb](https://www.legisweb.com.br/legislacao/?id=433219)) | 5 | Triagem, dor e fezes mandam ao vet quando urgente. Mas a Vyron se diz "a veterinária virtual do PetLife" (`v.ai.welcome`) e a tela de dor dá "Dor severa" com nota |

## 2. O que o tutor espera e o que existe

- **Cio**: existe (`routers/heat_cycles.py`). Ok.
- **Castração**: só o campo "castrado(a)" e uma sugestão. Falta lembrete pós-cirurgia [H].
- **Pet idoso**: sugestões de check-up semestral (cão 7+, gato 10+, `health_protocols.py`), sem lembrete automático.
- **Viagem / CVI**: falta; CVI internacional nem aparece.
- **Hotel e creche**: falta a checagem "apto para hospedagem".
- **Gatos**: protocolo próprio (V3/V4/V5, FeLV, FIV/FeLV). [E] Tutores de gato adiam o veterinário: 43% dos que adotaram na pandemia nunca tinham levado (Royal Canin, pesquisa de agosto, sem ano exato, relatada pela [Petlove](https://www.petlove.com.br/dicas/pais-de-gatos-adiam-visitas-ao-medico-veterinario-aponta-estudo-da-royal-canin)).

## 3. Linguagem: 10 trocas

| Hoje (chave) | Troca |
|---|---|
| "SRD" na carteirinha (`h.card.mixedBreed`) | "Vira-lata (SRD)" |
| "Doméstico (SRD)" (`breeds_data.py`) | "Gato vira-lata (SRD)" |
| "a veterinária virtual do PetLife" (`v.ai.welcome`) | "a assistente do PetLife (não substitui o veterinário)" |
| "Check-in registrado!" (`h.checkin.done`) | "Anotado como ele está hoje!" |
| "Streak de {count} dias" / "Care Streak PetLife" | "{count} dias seguidos cuidando" |
| "Ver o que compõe o score" (`health.seeBreakdown`) | "Ver como chegamos nessa nota" |
| "Score fecal" / "Score: x/y" | "Nota das fezes" / "Nota: x de y" |
| "Body Condition Score (WSAVA)" (`g.tri.bcs`) | "Peso e forma do corpo (escala WSAVA)" |
| "Triagem por foto" (`g.tri.title`) | "Olhada rápida pela foto" |
| "Escaneie para verificar a autenticidade" (`h.card.scanHint`) | "Aponte a câmera para ver a carteirinha atualizada" |

## 4. Conteúdo de saúde (amostra)

- [E] Certo: série de filhote a cada 2 a 4 semanas até 16 semanas ou mais (`lib/care.ts`); FeLV essencial para gatos com menos de 1 ano em áreas endêmicas, como diz a WSAVA 2024 ([WSAVA 2024](https://wsava.org/wp-content/uploads/2024/05/2024-Guidelines-for-the-Vaccination-of-Dogs-and-Cats.pdf)).
- [E] Falta: a WSAVA 2024 recomenda revacinar com 26 semanas, em vez de esperar 12 a 16 meses ([Hemopet, resumo da diretriz](https://hemopet.org/dr-jean-dodds-reviews-the-2024-wsava-vaccination-guidelines/)). O app manda a próxima dose para 365 dias depois da 16ª semana (`vaccineNextDueDays`).
- [H] O reforço anual de V8/V10 se explica pela leptospirose (essencial onde é endêmica, segundo a WSAVA); vale dizer isso na tela.
- [E] Fonte não aparece ao tutor: "WSAVA" só está em comentários de código e no tour (`ac.tour.s3body`). As sugestões da ficha não citam fonte, o que fere a regra do `CLAUDE.md`.

## 3 maiores problemas

1. **A carteirinha não responde "posso levar?"**: sem vermífugo, antipulgas, lista de hotel ou regra de viagem.
2. **Saúde sem fonte visível e com tom de diagnóstico**: falta a dose de 26 semanas; Vyron se diz "veterinária".
3. **Palavras de app estrangeiro** (score, streak, check-in, SRD) onde o tutor diz nota, dias seguidos, vira-lata.

## 3 ações que mais mudariam o resultado

1. **"Pronto para hotel e viagem" na carteirinha**: mostrar vermífugo e antipulgas no link público e um selo por destino (hotel: polivalente, antirrábica, gripe, vermífugo; viagem: antirrábica entre 30 dias e 1 ano + lembrete do atestado). Número: envios de carteirinha por tutor ativo e aberturas do link público por semana. Sem versão nova na loja (tela web + backend).
2. **Acertar o conteúdo de saúde**: dose de 26 semanas, linha "Fonte: WSAVA 2024" sob cada sugestão, Vyron como "assistente", trocar "Dor severa" por "Procure o veterinário". Número: sugestões sem fonte = 0. Sem versão nova na loja; passar pelo `petlife-revisor`.
3. **Trocar as 10 palavras** e pôr "Vira-lata" no topo da busca de raça. Número: % de pets com raça preenchida e % de cadastros que chegam à 1ª vacina. Sem versão nova na loja.

## O que fiz, verifiquei e ficou pendente

Li telas, rotas, protocolos e textos pt-BR; pesquisei IBGE, CFMV, WSAVA e imprensa. Pendente: não li o PDF da WSAVA 2024 inteiro, não achei avaliações publicadas de Pet Diário, Petlove ou 11pets, e faltam prazos por companhia aérea e o funil de produção.
