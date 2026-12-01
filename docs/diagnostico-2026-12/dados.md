# Dados de partida do diagnóstico (01/12/2026)

Números levantados pelo App Store Connect (salesReports, vendor 94306945, e relatório "App Store Discovery and Engagement Standard", linhas deduplicadas) e pelo Play Console em 27/11/2026.

## App Store (iOS)
- Versão no ar: 1.2.12 (à venda desde ~03/11). Palavra "caderneta" voltou às palavras-chave nela.
- Downloads novos por dia: 8,9 (18/10–02/11) → 12,2 (03/11–26/11) → 10,4 (20–26/11).
- Impressões por dia: 102 (26/10–02/11) → 120 (03/11–26/11) → 105 (20–26/11). Pico 195 em 18/11.
- Origem das impressões: ~97% busca da App Store; destaque/navegação quase zero.
- Assinaturas: 2 unidades de assinatura em 30 dias, sem receita registrada (provável teste grátis).
- Avaliações escritas: nenhuma pela API.
- Brasil: 81% das impressões de 31/10 a 29/11 (2.918 de 3.590; EUA 298), medido pelo agente de lojas. O "98%" antigo não vale mais.

## Google Play (Android, ~78% dos celulares no Brasil)
- App ainda não publicado. Teste fechado com 12+ testadores desde setembro.
- 1º pedido de produção recusado em 06/10 ("precisa de mais testes"; só 1 testador usava de verdade).
- 2º pedido enviado em 27/11/2026; resposta em até ~7 dias.

## Produto hoje (resumo)
- Centro: carteirinha de vacinação digital (lê a de papel por foto, avisa antes do reforço, envia por link/PDF a veterinário, hotel, creche, tosador, viagem).
- Também: vermífugo/antipulgas, peso, exames, passeios, momentos, QR de coleira e pet perdido, família (vários tutores), assistente de IA Vyron, portal de clínica.
- Grátis até 3 pets. Plus/Pro por assinatura da Apple; trial de 7 dias só no mensal.
- O app iOS carrega o site de produção: mudança de tela vai ao ar sem nova versão na loja.
- Páginas públicas: `/public/carteirinha/[petId]`, `/public/lost/[petId]`, `/public/wrapped/[petId]`, `/p/[slug]`, convite `/i/[code]`. Link da carteirinha leva `?d=` e `?ref=`.
- Indicação paga na 1ª vacina (POST /referrals/redeem).

## Diagnóstico anterior (ago/2026, resumo)
- O gargalo era distribuição, não produto: Android travado, páginas públicas sem botão de download (corrigido depois), limite de pets no grátis (subiu para 3).
- O valor percebido é o documento que sai (carteirinha enviada), não o registro que entra.
- Preço não é o gargalo com o volume atual; não perseguir hábito diário.

## O que NÃO temos agora
- Funil interno (cadastro → 1º pet → 1ª vacina → envio) do banco de produção: a leitura do banco está bloqueada nesta sessão. Quem precisar, diga qual número faltou em vez de inventar.
