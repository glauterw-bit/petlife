# Viralização e comportamento (01/12/2026)

**Nota geral para "crescer sozinho": 4 de 10.** O loop certo existe: a carteirinha sai do app por necessidade. Mas ele vaza em três pontos: no Android, no lugar do botão na página e no código de indicação que se perde.

Base: código de cada loop e páginas de produção abertas com `curl`, sem login. Não há números de envio nem de instalação por origem, porque o banco está bloqueado ([dados.md](dados.md)).

## Loops

| Loop | Nota | O que o visitante recebe | Onde vaza |
|---|---|---|---|
| Carteirinha enviada (hotel, tosa, vet) | 6 | [E] Prévia com nome e foto; documento; App Store com campanha (`ct`) | [E] Botão só no fim da página; página de erro sem botão; pela App Store o `?ref=` se perde e o código não aparece.[H] Quem recebe muitas vezes é empresa, não tutor |
| Pet perdido / QR da coleira | 5 | [E] "PROCURA-SE" com foto, botão no topo e no fim | [H] Evento raro; [E] sem `ref` |
| Convite de família | 4 | [E] Cadastro pelo navegador | [E] Sem e-mail automático; no iPhone não leva à App Store |
| Indicação paga (`/i/CÓDIGO`) | 3 | [E] Prévia genérica; no iPhone, código para copiar | [E] Escondida em `/plans`; código digitado à mão; Android vai ao navegador |
| Retrospectiva (wrapped) | 3 | [E] Título do ano, prévia sem foto | [E] Sem `ref`; uma vez por ano |
| Stories / resumo do mês (imagem) | 2 | [E] Imagem com "PetLife na App Store" escrito | [E] Sem link nem QR |
| Perfil público `/p/` | 2 | [E] Só se o tutor ligar | [H] Pouco usado |

**Vazamento comum aos loops:** [E] O Android (cerca de 78% dos celulares no Brasil, segundo o [dados.md](dados.md)) não tem loja para baixar. O código só mostra o Google Play quando `NEXT_PUBLIC_PLAY_LIVE=1` ([DownloadCta.tsx](../../frontend/src/components/public/DownloadCta.tsx)). Até lá, quem tem Android vê "usar no navegador".

**Potencial [H]:** carteirinha alto (pedida todo ano), pet perdido e família médio, os demais baixos. Instalações = envios × % que abrem × % que tocam × % que instalam; nenhum desses números existe hoje.

## Casos reais

- **Calendly**: cada link de agendamento mostra o produto a quem recebe, sem pedir conta. A empresa mede convites enviados, convites aceitos e contas novas ([blog de engenharia da Calendly](https://calendly.com/blog/engineering-calendlys-experimentation-evolution), [apresentação Calendly e Pendo](https://go.pendo.io/rs/185-LQW-370/images/4.%20Track%202_Calendly%20%2B%20Pendo_Going%20viral.pdf?version=0)). [H] É o modelo da carteirinha.
- **Spotify Wrapped**: [E] 21% mais downloads na 1ª semana de dezembro de 2020, com dado da Apptopia ([MoEngage](https://www.moengage.com/blog/spotify-wrapped-2020-app-downloads-engagement/)). Não achei a fonte original desse número. Lição: orgulho funciona com data marcada e caminho de volta ao app.
- **Life360**: [E] o convite usa um código que vence em 72 horas, e quem é convidado precisa baixar o app e criar conta ([suporte Life360](https://support.life360.com/hc/en-us/articles/23053409850647-Add-a-New-Member-to-My-Circle)). [E] Foram 2 milhões de famílias pagantes em 2024 ([Life360](https://www.life360.com/press/life360-continues-momentum-with-2-million-global-subscriber-circles)). Não há dado de quanto veio de convites.
- **Boop (Reino Unido)**: certificado de vacina do pet enviado por WhatsApp ([Vet Times](https://www.vettimes.com/news/vets/small-animal-vets/digital-vaccination-certificate-app-now-live)). Não publicaram números de uso.
- **Dropbox**: [E] recompensa para quem convida e para quem entra, e o serviço passou de 100 mil para 4 milhões de usuários em 15 meses ([SaaSquatch](https://www.referralsaasquatch.com/dropbox-customer-referral-program-by-the-numbers)).

Coeficiente viral (novos usuários por usuário): 0,15–0,25 já é bom ([Clarity.fm](https://clarity.fm/questions/1830/answers/25859/share)); [H] 0,1–0,3 é realista aqui.

## Gatilhos de comportamento

- **O que faz voltar** [E]: aviso antes do reforço, widget e Live Activity. [H] O motivo mais forte vem de fora: o hotel ou a creche pede a carteirinha.
- **O que faria mostrar o app** [H]: alguém pedir o documento (necessidade, o mais confiável), o pet sumir, ou ver outro tutor com a carteirinha no celular. Logo depois do envio (`onSent`) é a melhor hora para sugerir o convite; hoje o app não sugere nada.

## Os 3 maiores problemas

1. Quem tem Android, a maioria de quem recebe o link, não tem onde baixar.
2. A página da carteirinha deixa o botão para o fim, não tem botão quando dá erro e perde o código de indicação no caminho da App Store.
3. Não sabemos quantas carteirinhas são enviadas nem quantas viram instalação. Além disso, os loops de orgulho (retrospectiva, imagem, indicação) não levam link nem código, e a indicação fica escondida.

## As 3 ações que mais mudariam o resultado

1. **Página da carteirinha que converte.** Faixa no topo ("Faça a do seu pet, grátis"), código de indicação para copiar antes da App Store (como o `/i/`) e botão na página de erro. *Número a medir:* `public_cta_click` ÷ `public_view` da campanha `carteirinha_*`, e instalações por `ct` no App Analytics. *Versão nova na loja:* não, é só publicar o site.
2. **Ligar o Google Play assim que a Google aprovar** (pedido feito em 27/11). Basta `NEXT_PUBLIC_PLAY_LIVE=1` e publicar o frontend. *Número a medir:* % das visitas de Android que tocam em `google_play`. *Versão nova na loja:* não na Apple; depende da aprovação do Play.
3. **Pedir o convite na hora certa e pôr link nos loops de orgulho.** Após o envio da carteirinha, sugerir o convite; `ref` e foto na retrospectiva (é dezembro); QR na imagem dos Stories. *Número a medir:* convites enviados ÷ carteirinhas enviadas, e `referred_count`. *Versão nova na loja:* não.

Antes de tudo: contar `carteirinha_send_*`, `public_view` e `public_cta_click` dos últimos 30 dias.

## Pendente

O funil real (banco bloqueado) e abrir uma carteirinha real no WhatsApp. Pelo `curl`, só vi a prévia de reserva e o banner da App Store (`apple-itunes-app`); o botão de download é montado no navegador.
