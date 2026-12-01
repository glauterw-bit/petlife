# Receita e modelo de negócio (01/12/2026)

[E] = evidência com fonte. [H] = hipótese ou conta nossa. Números de volume vêm de `dados.md`. Não consegui ler o funil interno do banco, então não sei quantos estão em teste grátis hoje.

**Nota geral para "capacidade de gerar receita": 3 de 10.** O que está montado funciona (compra, restauração, texto de renovação, aviso de que não é plano de saúde). Falta quem chegue e falta uma razão clara para pagar.

## 1. O que é grátis e o que é pago

[E] Código em `backend/pricing.py` e `frontend/src/app/plans/page.tsx`.

- Grátis: 3 pets, 10 mensagens por mês com a Vyron, 3 análises de IA por mês. Carteirinha, PDF, lembretes, passeios e histórico são ilimitados em todos os planos.
- PetLife+: R$ 14,90 por mês ou R$ 149 por ano. 5 pets, 100 mensagens, 30 análises.
- PetLife Pro: R$ 29,90 por mês ou R$ 299 por ano. Tudo ilimitado. É o plano destacado ("mais completo").
- Teste de 7 dias só no mensal, e só na App Store. A tela abre com o anual marcado, que não tem teste. Quem quer ver o teste precisa trocar para o mensal.
- Cobrança: Apple no iPhone. Na web, Asaas com CPF. Android não tem compra (app não publicado).
- Onde aparece o convite: (a) `QuotaUpsellModal`, quando o limite estoura (erro 402: 4º pet, 11ª mensagem, 4ª análise); (b) `SoftUpsell`, convite leve depois de exportar a carteirinha, abrir a retrospectiva ou cadastrar o 3º pet, no máximo 1 por sessão e 1 a cada 3 dias; (c) a tela de planos. Não há tela de oferta no cadastro.
- Regras respeitadas: o limite de pets só impede cadastrar mais um, nada é apagado ou escondido. A tela diz que é assinatura do app, não plano de saúde, e mostra renovação e preço.

## 2. Conversão e teto com o volume atual

- Conta [H]: 10,4 a 12,2 downloads por dia dá cerca de 310 a 370 por mês. 2 assinaturas em 30 dias dá cerca de 0,5% a 0,6%. As 2 podem ser testes grátis (sem receita registrada).
- [E] Referência: da instalação ao pagante em 35 dias, a mediana de saúde e fitness é 2,9%, e na América Latina 1,5% ([RevenueCat 2026](https://www.revenuecat.com/state-of-subscription-apps)). Estamos abaixo das duas, mas com 2 casos a margem de erro é enorme.
- [E] Teste grátis para pagante: 37,7% em saúde, 20 a 23% na América Latina (mesma fonte, citada em `crescimento-e-receita.md`).
- [E] Apps com paywall obrigatório convertem 10,7% em 35 dias contra 2,1% nos freemium ([RevenueCat](https://www.revenuecat.com/blog/growth/subscription-app-trends-benchmarks-2026)). O PetLife é freemium, e a regra fixa mantém assim.
- Teto [H, aritmética]: com 1,5% a 2,9% de 340 downloads, são 5 a 10 pagantes novos por mês. Se todos fossem Plus anual (R$ 149), entram R$ 745 a R$ 1.490 por mês, antes da taxa da Apple. Hoje o registrado é R$ 0. Mesmo no melhor cenário, não paga nem um salário mínimo. O gargalo de receita é o volume de downloads, não o preço, como o diagnóstico de agosto já dizia.

## 3. O valor pelo qual alguém pagaria

- O que o pago vende hoje é quantidade: mais mensagens e análises de IA, mais pets. O que a pessoa mais valoriza (carteirinha, PDF, envio) é grátis.
- [E] Comentário no código (`SoftUpsell.tsx`): os dois primeiros pagantes nunca usaram a IA; pagaram depois de exportar a carteirinha, abrir a retrospectiva e passar do limite de pets. Não consegui conferir isso no banco. Se for verdade, o plano vende o que quase ninguém compra.
- O Pro só difere do Plus por "sem limite". Não há recurso que o Plus não tenha. Co-tutores e documentos prontos, que a área considera valor pago, não estão limitados por plano hoje.
- Fora da assinatura:
  - Clínicas: [E] o portal existe (`vet_portal.py`, `crm.py`: agenda, caixa, comissões, convite ao tutor), mas a coluna `plan` da clínica é só rótulo e nada cobra. [E] Referência de preço de sistema veterinário: o GetApp mostra a partir de 299 por mês para o SimplesVet, sem moeda nem escopo confirmados ([GetApp](https://www.getapp.com/all-software/a/simplesvet/)). Prova que clínica paga por sistema. Não prova que pague pelo PetLife. [H]
  - Hotel e creche: [E] exigem carteirinha no check-in (`estrategia-2026-11.md`). Não achei evidência de que paguem. Nenhum código cobra.
  - Plano de saúde pet: [E] 92% dos brasileiros não têm plano para o pet ([Quaest via CNN Brasil](https://www.cnnbrasil.com.br/nacional/92-dos-pets-nao-tem-plano-de-saude-no-brasil-aponta-pesquisa-quaest/)), e o setor ainda não tem lei específica ([Band](https://www.band.com.br/noticias/planos-de-saude-para-pets-crescem-no-pais-mas-enfrentam-vacuo-legal-202607302326)). Indicar plano rende comissão em teoria [H], mas confunde com a promessa de "não somos plano de saúde". Deixar para depois.
  - Afiliado de ração: não há código nem dado. [H] sem evidência.

## 4. Regras que não mudam

Nunca cobrar para registrar nem apagar dado de quem deixa de pagar. Grátis até 3 pets. Todas as ações abaixo respeitam isso: só mexem em oferta, teste e quem paga.

## Os 3 maiores problemas

1. Volume: 340 downloads por mês e Android sem compra. Nenhum preço fecha a conta.
2. O pago não vende o que a pessoa valoriza (o documento e a família), e o Pro não tem recurso próprio.
3. O primeiro contato com a oferta é fraco: anual marcado sem teste, sem convite no cadastro, e não sabemos onde desistem (só `plans_view` e `paywall_shown`; sem evento de início de teste ou compra concluída no código que li).

## As 3 ações que mais mudariam a receita

1. **Dar teste de 7 dias também ao anual e abrir a tela de planos com o teste visível.** Configurar a oferta no App Store Connect e ajustar `has_trial` em `pricing.py`. Medir: de `plans_view` a teste iniciado, e de teste a pagante (comparar com 20 a 23%). Versão nova do app: não.
2. **Ligar o plano pago ao documento e à família:** Plus com co-tutores e envio com histórico de cada envio; a carteirinha básica segue grátis. Pro só se tiver motivo próprio ou sai da tela. [H] Medir: pagantes entre quem exportou a carteirinha (base: 2 em 30 dias). Versão nova: não.
3. **Piloto de clínicas pagantes:** ofertar o portal a 3 a 5 clínicas por indicação, com cobrança por link do Asaas e preço definido na conversa, sem inventar tabela. Medir: clínicas pagando e tutores novos por clínica. Versão nova: não. [H]

Antes de qualquer preço novo, preciso do funil do banco: quantos estão em teste, quantos pagaram e onde saem.

## O que fiz, verifiquei e ficou pendente

- Fiz: este diagnóstico.
- Verifiquei: li os arquivos de planos, assinatura, tela de planos, os dois convites e o portal da clínica. Pesquisei na web preço de sistema veterinário e cobertura de plano pet.
- Pendente: funil do banco (testes, pagantes, desistências); confirmar no App Store Connect se existe oferta de teste no anual; confirmar a afirmação do código sobre os 2 pagantes; achar preço oficial de sistema veterinário.
