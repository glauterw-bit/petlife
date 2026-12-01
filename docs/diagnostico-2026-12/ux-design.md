# Experiência e design: diagnóstico (01/12/2026)

[E] = visto no código (caminho e linha). [H] = hipótese, sem dado de uso. Não temos o funil interno do banco (ver `dados.md`), então onde a pessoa desiste é hipótese. Os caminhos de nota 0 a 10 são julgamento meu sobre o código, não medida.

**Nota geral de experiência e design: 6,5 de 10.** O app tem acabamento acima da média para o tamanho dele. O que pesa contra é o caminho até a 1ª vacina e a quantidade de coisas na casa do tutor.

## 1. Primeiro uso nota 6

Caminho no app iOS (`app/start/page.tsx`), contando toques:
1. Boas-vindas: 1 toque em "Começar" (linha 164).
2. Nome do pet: digitar e tocar "Continuar" (campo obrigatório, linhas 117 a 177).
3. Cão ou gato: 1 toque (linha 143).
4. Cadastro (`app/auth/register/page.tsx`, linhas 123 a 159): nome, e-mail e senha, os três obrigatórios, ou 1 toque com Apple. O pet é criado sozinho (`lib/petDraft.ts:63-82`).
5. Tela rápida de vacinas (`VaccineQuickStart.tsx`): duas datas (V10 e antirrábica, linha 226 exige ao menos uma resposta) ou foto da carteirinha.
6. Enviar: botão "Enviar carteirinha" (`carteirinha/[petId]/page.tsx`, barra fixa).

Total: cerca de 5 toques e 4 campos até criar a conta, mais 3 a 5 toques para a 1ª vacina. É bom: o pet vem antes da conta, e "não sei" é resposta válida.

Onde provavelmente desiste [H]:
- **Na tela de e-mail e senha**, antes de ver qualquer valor. O comentário do próprio código diz que 55% de quem baixava não criava conta (`start/page.tsx:20`); esse número não foi conferido por mim.
- **Entre o pet criado e a 1ª vacina.** O código cita 75% criam o pet e 12% registram vacina (`VaccineQuickStart.tsx:24`), também sem fonte aqui. Quem não está com a carteirinha de papel na mão não tem a data de cabeça. O botão "Vou ver na carteirinha" ajuda, mas vira só um lembrete.
- **Na web** (fora do app), o caminho é mais longo: landing, cadastro e depois o formulário de pet (`pets/new`), antes de chegar às vacinas. A landing tem todo o texto escrito direto no código, só em português (`app/page.tsx:16-59`), sem os 3 idiomas.
- O "enviar a carteirinha" só conta como feito neste aparelho (`dashboard/page.tsx:73,89`, marca local). Quem troca de celular volta a ver o guia como pendente [H].

## 2. Clareza nota 6

- **Menu:** 4 abas (Início, Pets, Passeios, Saúde) mais "Mais" com 11 itens: Lembretes, Desafios, Rotinas, Clínicas, Comportamento, Exames, Convites, Momentos, Suporte, Planos, Perfil (`BottomNav.tsx:44-56`). **A carteirinha, que é o centro do produto, não aparece no menu.** Fica dentro de Saúde ou num atalho da Início [E].
- **Início:** até 9 blocos empilhados: aviso do suporte, cartão do pet, "Precisa de atenção", "Esta semana", aviso de notificação, check-in diário, guia de primeiros passos, 4 atalhos e 2 faixas (Desafios e Convide) (`dashboard/page.tsx:222-292`). O guia de primeiros passos, que leva à 1ª vacina, fica quase no fim, depois do check-in [E]. Em tela pequena ele pode ficar abaixo da dobra [H].
- O cartão do pet no topo tem estado claro ("Em dia" ou o que vence). Isso é o ponto forte da tela.
- Passeios é aba fixa, no mesmo nível de Saúde. Para o funil da carteirinha, ela ocupa um lugar nobre [H].

## 3. Visual e confiança nota 7

- **Carteirinha:** tem número, data de emissão, trama, QR, frente e verso (`WalletPass.tsx`). A página pública mostra veterinário e lote por dose (`public/carteirinha/[petId]/page.tsx:366-374`), mas diz com honestidade que as vacinas foram "registradas pelo tutor" (`misc/pt-BR.ts:379,413`). Isso é correto e protege a marca, mas um hotel ou clínica exigente pode não aceitar sem carimbo [H]. Falta um jeito de a clínica confirmar a dose (existe portal de clínica, não verifiquei a ligação).
- **Sistema de design:** tokens consistentes (`primary`, `surface`), modo escuro em quase todo lugar, componentes reaproveitados (Card, Sheet, Button). Ponto fraco: **estados com nomes diferentes** (ver 4).
- **Acessibilidade:** alvos de 44 px declarados e usados (`BottomNav.tsx:115`, `start/page.tsx:86`), rótulos nos ícones, barra de progresso com aria, `prefers-reduced-motion` tratado (`globals.css:375,384`). Risco [H]: textos de 11 px em branco com 80% de opacidade sobre degradê na carteirinha (`WalletPass.tsx:167,222`), que talvez não passem AA, e texto fixo em px que não cresce com o tamanho do sistema. Não medi o contraste.
- **Movimento:** com função e com versão reduzida (`start/page.tsx:103-106`). Bom.
- Detalhe de limpeza: o e-mail do dono está escrito no menu para mostrar o item Admin (`BottomNav.tsx:64`) [E].

## 4. Textos nota 6,5 (10 trocas)

1. "Venceu" / "Vencida em" / "Válida" / "Protegido" (landing, `page.tsx:56`) / "Em dia": um termo só. Proposta: **Em dia, Vence em N dias, Atrasada**.
2. `home.sub.never` "Vamos registrar os cuidados" por "Falta registrar a 1ª vacina".
3. `h.scan.optPhotoDesc` "A IA lê e preenche tudo pra você" por "Tire a foto. Você só confere".
4. `home.sub.soon` "Um cuidado vence em breve" por "Algo vence nos próximos dias".
5. `ui.status.soon` "Vence em breve" por "Vence em N dias".
6. `h2.qs.poli.dog` "V10 (Polivalente)" por "V10 (vacina múltipla)".
7. `onb.step.petDone` "Feito! 🎉" por "Pronto".
8. `pub.card.vet` "Vet:" por "Veterinário:".
9. `h.vaccines.fApplied` "Data de aplicação *" por "Data em que tomou".
10. `onb.step.sendDesc` "Pro vet, hotel ou tosa, com um link sempre atualizado" por "Para o veterinário, o hotel ou o tosador. O link mostra sempre a versão mais nova."

Toda troca vai nos três idiomas em `src/lib/i18n/dict/modules/`.

## 3 maiores problemas

1. **Conta antes de valor.** E-mail e senha no meio do caminho, antes de o tutor ver a carteirinha dele [H].
2. **A 1ª vacina exige dado que a pessoa não tem na mão** e o guia que leva a ela fica no fim da Início [E/H].
3. **Muita coisa competindo** (9 blocos na Início, 15 destinos no menu) e **estados com nomes diferentes**, enquanto a carteirinha fica escondida [E].

## 3 ações

| # | O que fazer | Número a medir | Versão nova na loja? |
|---|---|---|---|
| 1 | Subir o guia "Carteirinha completa" para logo abaixo do cartão do pet e deixar uma única ação grande ("Registrar a 1ª vacina") enquanto não houver vacina. Esconder check-in, atalhos extras e Desafios até a 1ª vacina. | % de quem cria pet e registra vacina em 24 h (hoje não medido aqui; o código cita 12% sem fonte) | Não, só publicar o frontend |
| 2 | Deixar a 1ª vacina de um toque: após criar o pet, abrir direto a câmera ou a lista de vacinas com "Vou ver na carteirinha" em destaque, e pedir permissão de aviso depois do salvar. | % que conclui a tela rápida; % que aceita notificação | Não |
| 3 | Unificar os três estados (Em dia, Vence em N dias, Atrasada) em todas as telas e na landing, e pôr "Carteirinha" no menu no lugar de uma aba de menor uso, deixando o resto em "Mais". | Toques de "Carteirinha" por tutor; envios por tutor | Não |

Pendente: medir contraste real da carteirinha e testar a ordem do guia com o funil do banco, que esta sessão não conseguiu ler.
