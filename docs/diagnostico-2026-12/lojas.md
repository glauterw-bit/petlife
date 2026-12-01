# PetLife nas lojas: diagnóstico de 01/12/2026

[E] = medido ou lido agora. [H] = hipótese. Nada foi alterado na App Store.

**Nota geral para "ser encontrado e escolhido na loja": 5 de 10.** Quem vê a página converte bem, mas pouca gente vê, e quase não há nota para dar confiança.

## 1. Página da App Store hoje (pt-BR, versão 1.2.12)
Fonte: API do App Store Connect e busca do iTunes, 01/12.
- Nome: "PetLife: Vacina e Saúde do Pet". Subtítulo: "Carteira de vacina cão e gato". [E]
- Palavras-chave (98 de 100): carteirinha,vacinacao,lembrete,antirrabica,vermifugo,antipulgas,cachorro,caderneta,perdido,coleira. [E]
- Texto promocional: "Fotografe a carteirinha de papel e o PetLife organiza as vacinas do seu cão ou gato, com aviso antes de cada reforço. Grátis para até 3 pets." [E]
- Descrição: abre com "O jeito mais simples e bonito...", lista 13 recursos (os 3 primeiros são foto da carteirinha, envio por PDF/link e QR na coleira), preços e termos no fim. [E]
- Capturas: 6, só iPhone 6,7". Mostram: início do pet, carteirinha, foto da carteirinha de papel, avisos de reforço, envio ao veterinário por PDF/link, QR na coleira. Texto grande e claro, na ordem do valor do produto. Sem iPad e sem vídeo de prévia. [E]
- Nota: 5,0 com 6 avaliações no Brasil (todas na versão atual). [E] Nenhuma avaliação escrita pela API (dados.md).
- Observação: o nome usa "Vacina", o subtítulo usa "vacina" e "carteira". "Caderneta" e "carteirinha" só estão nas palavras-chave, o que é correto. [E]

## 2. Posição na busca brasileira (iTunes, 01/12, até 25 resultados)
Atenção: a busca pública do iTunes não é idêntica à da loja no iPhone. [H] que a ordem seja parecida.

| Termo | PetLife | Top 5 (nota, avaliações) |
|---|---|---|
| carteirinha de vacina pet | 2º | Xodó (5, 7); PetLife (5, 6); PetVax (5, 1); Petzcard (0, 0); Meu Pet (0, 0) |
| caderneta de vacinação | fora dos 25 | Meu SUS Digital (3,7; 30.790); e-SUS Vacinação (4; 14); MySUS (4,6; 6.233); Carteira de Vacinação (0, 0); Vaccy (5, 6) |
| vacina cachorro | 5º | Carteira Pet (4; 10); PETMOOBY (4,9; 120); Flockr (4,9; 1.092); Meu SUS Digital; PetLife |
| vacina gato | 1º | PetLife (5, 6); PetCare (0, 0); Carteira Pet (0, 0); Meu Pet (0, 0); PETMOOBY (4,9; 120) |
| saúde pet | 14º | Petlove (4,9; 195.807); Dog Life (4,8; 14); Plano de Saúde Pet Top (4,5; 4); Petbee (5, 2); Pawto (5, 6) |
| lembrete vermífugo | 4º | Pet em Dia (0, 0); TailCare (4, 1); PETMOOBY (4,9; 120); PetLife; Toffee (3, 1) |
| app pet | fora dos 25 | Petz (4,9; 393.744); Petlove (4,9; 195.807); Widgetable; Pet Rescue Saga; Cobasi (4,9; 223.266) |
| carteira de vacinação cachorro | 3º | Vaccy (5, 6); Animoo (0, 0); PetLife; Carteira Pet; Pawto |
| controle de vacinas pet | fora dos 25 | PetnotePlus (5, 2); Controle dos Meus Pets (0, 0); Pet Pass (0, 0); Petiveti (5, 1); Patinhas (5, 1) |
| pet | fora dos 25 | mesmos grandes de "app pet" |

Leitura [E]: o PetLife está entre os 5 primeiros em 5 de 10 termos, mas os concorrentes diretos também têm pouca avaliação. Só PETMOOBY (120) e Flockr (1.092) têm base real. Em "caderneta de vacinação" a disputa é com apps do SUS (milhares de avaliações), difícil de ganhar [H]. "Pet" e "app pet" são dos varejistas gigantes: não vale perseguir.

## 3. Conversão (30 dias, 31/10 a 29/11; relatórios Discovery and Engagement e App Downloads, linhas repetidas removidas)
Fonte: API de analytics do App Store Connect, todos os países. [E]
- Impressões: 3.590 (cerca de 120 por dia). Brasil: 2.918 (81%). Atenção: dados.md diz 98% do Brasil; neste período a conta dá 81% (EUA 298). Vale conferir a base do 98%.
- Toques no resultado da busca: 569 (15,8% das impressões).
- Visitas à página do produto: 332 (9,2% das impressões).
- Downloads novos (primeira vez): 294 (8,2% das impressões; 285 no Brasil). Origem: 282 da busca, 8 de outro app, 2 de site, 2 de navegação.
- Visitas a downloads: o número de downloads é quase igual ao de visitas (294 contra 332). Isso é possível porque se baixa direto pelo botão do resultado da busca, sem abrir a página. Então não dá para calcular "visita para download" de forma limpa. [H]

Referências públicas (todas sem fonte primária clara, usar com cautela):
- Adapty (atualizado em 02/01/2026): impressão para instalação cerca de 3,8%; toque da busca para página 6 a 12%; página para instalação 25 a 27% (AppTweak, 1º semestre de 2024). https://adapty.io/blog/app-store-conversion-rate/
- Mesma página dá 30,8% de conversão para Saúde e Fitness, sem fonte citada.

Comparação [E+H]: o PetLife (toque 15,8%, instalação 8,2% das impressões) está acima das referências. Provável motivo [H]: o app aparece em buscas muito específicas, onde quem vê já procura isso. Conclusão: a página convence; o problema é pouca impressão (cerca de 120 por dia).

## 4. Pedido de avaliação no código
Arquivo: `frontend/src/lib/review.ts` (plugin `@capacitor-community/in-app-review`). Não há código de avaliação nos arquivos Swift próprios. [E]
- Só no app nativo, nunca na web.
- Conta "momentos felizes". Pede no 3º momento, ou no 2º se for momento forte (vacina cadastrada, foto da carteirinha, PDF exportado, carteirinha enviada ou impressa, proteção, co-tutor aceito). Intervalo mínimo de 21 dias entre pedidos, e a Apple limita a 3 por ano.
- Chamadas em 14 tipos de momento (vacina, PDF, carteirinha, passeio, check-in, momento compartilhado, recap, etc.), em 10 telas.
- Há botão manual em Ajustes que abre `action=write-review` (não gasta os 3 pedidos da Apple).
- O contador fica no aparelho (localStorage). [H] Se o app limpar o armazenamento, o contador zera.
- Ressalva [H]: o pedido vem 1,2 s após o evento, sem checar se deu certo. Com só 6 avaliações em um app com cerca de 10 downloads por dia, o pedido pode não estar aparecendo. Há eventos `review_prompt_called` no `track`; o número de pedidos disparados não está neste levantamento (banco bloqueado).
- Android: `requestNativeReview` retorna falso; o caminho de `trackHappyMoment` usa o plugin, que no Android deve usar a API do Google. Não testado, pois o app não está publicado. [H]

## 5. Google Play: o que precisa estar pronto na ficha
Regra de Google para conta pessoal nova: 12 testadores por 14 dias seguidos antes de pedir produção (https://support.google.com/googleplay/android-developer/answer/14151465). [E]
- Aprovação da produção: o 2º pedido (27/11) está em análise. Tenha testadores que usem de verdade (o 1º pedido caiu por só 1 usar). [E, dados.md]
- Nome (30 caracteres), descrição curta (80) e descrição longa com "carteirinha", "caderneta", "vacina cachorro/gato" no começo; o Play indexa o texto. [H]
- Ícone 512, gráfico de recurso 1024x500, ao menos 4 capturas de celular em português (reaproveitar as 6 do iPhone, no tamanho do Android), e vídeo opcional.
- Questionário de classificação, segurança dos dados (declarar câmera, localização, fotos), política de privacidade em link público, categoria, e-mail de contato.
- Assinaturas no Google Play Billing, com os mesmos preços e teste de 7 dias no mensal, senão o Android sai sem receita. [H]
- Página de avaliação: o código já usa `play.google.com/store/apps/details?id=app.petlife`.
- Links públicos da carteirinha e QR: botão de baixar deve detectar Android e levar ao Play, com `?ref=` rastreado.
- Lançamento: liberar só para o Brasil primeiro e juntar avaliações dos testadores reais nos primeiros dias [H].

## Os 3 maiores problemas
1. Pouca gente vê a página: cerca de 120 impressões por dia, 97% da busca, quase nada de destaque. [E]
2. Quase sem prova social: 6 avaliações, nenhuma escrita. Concorrentes diretos também são fracos, mas PETMOOBY (120) e Flockr (1.092) já têm. [E]
3. Android (cerca de 78% dos celulares no Brasil) fora da loja. [E, dados.md]

## As 3 ações que mais mudariam downloads
1. **Ampliar a cobertura de busca no nome e subtítulo** (hoje só "vacina", "saúde", "carteira"): por exemplo, subtítulo com "carteirinha" e "caderneta", tirando essas das palavras-chave para usar o espaço em outros termos (lembrete, vermífugo ficam). Medir: impressões por dia (partida: 105 a 120) e posição em "caderneta de vacinação" e "saúde pet"; 7 dias depois contra a média dos 7 anteriores. Precisa de versão nova (nome e subtítulo). Mudar uma coisa por vez, anotar a data.
2. **Fazer mais avaliações chegarem**: o botão manual em Ajustes já existe; adicionar um convite logo depois de a carteirinha ser enviada (momento de valor), com contagem de pedidos disparados. Medir: avaliações (partida: 6, nota 5,0) e `review_prompt_called` por semana; meta, passar de 20 em 60 dias [H]. Não precisa de versão nova (o app carrega o site).
3. **Publicar no Google Play** com a ficha do item 5 pronta. Medir: instalações por dia no Android (partida: zero) e % de impressões do Play que viram instalação. Precisa de build Android novo se a Google pedir ajuste; a ficha em si não.

Pendente: base dos 98% de Brasil, número de pedidos de avaliação disparados, e qualquer dado do Play Console.
