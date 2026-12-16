# ASO pt-BR para a versão 1.2.13 (proposta, 15/12/2026)

Nada foi alterado na App Store Connect. [E] = lido ou medido hoje. [H] = hipótese.

## Estado atual (versão 1.2.12, à venda) [E]
- Nome: "PetLife: Vacina e Saúde do Pet". Subtítulo: "Carteira de vacina cão e gato".
- Palavras-chave (98): carteirinha,vacinacao,lembrete,antirrabica,vermifugo,antipulgas,cachorro,caderneta,perdido,coleira
- Achado: o en-GB também carrega palavras em português (caderneta,castracao,banho,tosa,creche...). O en-US e o es-MX têm palavras próprias. Não há versão editável aberta agora; a 1.2.13 ainda precisa ser criada.

## Posição hoje (busca do iTunes, country=br, 15/12; a busca pública não é idêntica à do iPhone) [E]
| Termo | PetLife | Quem está acima |
|---|---|---|
| caderneta pet | 1º | - |
| caderneta de vacina cachorro | 1º | - |
| vacina antirrábica cachorro | 1º | - |
| vacina cachorro | 2º | Carteira Pet (10 aval.) |
| carteirinha vacina gato | 2º | Xodó (7) |
| vacina pet | 3º | Carteira Pet, Xodó |
| caderneta de saúde pet | 3º | Medika, Vaccy |
| carteirinha de vacinação cachorro | 5º | Vaccy, Xodó, Animoo, Petzcard |
| vacina gato | 4º | CatLife, PetCare, Dog Life |
| carteira pet | 4º | Carteira Pet, PetZillas (1.747), PETMOOBY (120) |
| carteirinha de vacina pet | 8º | Xodó, Dog Life, PetVax, Vaccy, Petzcard |
| lembrete vermífugo | 8º | Pet em Dia, TailCare, PETMOOBY, MatilIA |
| carteira de vacinação cachorro | 8º | Vaccy, PetCare, Animoo, Carteira Pet |
| carteirinha pet | 20º | Au-miau, Petzcard, Bichin, PetVax, Amigo de Patas |
| saúde pet | 24º | Carteira Pet, Petlove (197 mil), Pet Life (plano), Dog Life |
| caderneta de vacinação / carteirinha de vacina | fora | apps do SUS (6 mil a 31 mil avaliações) |
| carteirinha digital pet | fora | Carteirinha Digital Pet, Meu Pet, Vaccy |

Diferença em relação ao relatório de 01/12: "carteirinha de vacina pet" caiu de 2º para 8º, "vacina cachorro" subiu de 5º para 2º, "vacina gato" caiu de 1º para 4º. Concorrentes com o termo no nome (Petzcard, Au-miau, Kobe, Dogtorcito) aparecem logo acima. Isso sugere [H] que ter "carteirinha" no nome pesa mais do que só nas palavras-chave.

## Proposta (a aplicar na 1.2.13)
- Nome (30 de 30): `PetLife: Carteirinha de Vacina`
- Subtítulo (29 de 30): `Caderneta de saúde cão e gato`
- Palavras-chave (97 de 100): `pet,carteira,vacinacao,lembrete,antirrabica,vermifugo,antipulgas,cachorro,perdido,coleira,filhote`

Conferido por script: nenhuma palavra das palavras-chave repete nome ou subtítulo; sem espaço após vírgula; sem nome de concorrente.

## Por que, termo a termo
- carteirinha (nome): estava só nas palavras-chave. No nome, ataca "carteirinha pet" (20º) e "carteirinha de vacina pet" (8º). Concorrentes que ganham esses termos têm "Carteirinha" no nome.
- vacina (nome): mantida. Segura "vacina cachorro", "vacina gato", "vacina pet", "antirrábica".
- caderneta (subtítulo): sai das palavras-chave e vai para o subtítulo. Segura "caderneta pet" e "caderneta de vacina cachorro" (1º), e ajuda "caderneta de saúde pet".
- saúde (subtítulo): sai do nome e fica no subtítulo; segura "saúde pet" (24º, que já é fraco) e "caderneta de saúde".
- cão, gato (subtítulo): mantidas. A busca ignora acento [H].
- pet (palavra-chave nova): antes vinha do "do Pet" do nome. "PetLife" conta como uma palavra só [H], então "pet" precisa estar em outro campo.
- carteira (palavra-chave nova): o subtítulo atual tinha "Carteira". Sem ela cairia "carteira pet" (4º) e "carteira de vacinação cachorro" (8º).
- vacinacao, lembrete, antirrabica, vermifugo, antipulgas, cachorro, perdido, coleira: mantidas (lembrete vermífugo 8º, antirrábica 1º).
- filhote (nova): espaço livre; termo comum de quem acabou de ter o animal e vai vacinar [H].
- Fora de alcance, não perseguir: "caderneta de vacinação" e "carteirinha de vacina" sem a palavra pet (domínio dos apps do SUS), e "app pet" (varejistas).

## Risco de perder termo
- Baixo: caderneta pet, caderneta de vacina cachorro, vacina antirrábica cachorro, vacina cachorro, vacina gato, lembrete vermífugo. As palavras continuam em algum campo.
- Médio: "carteira de vacinação cachorro" e "carteira pet". "Carteira de vacina" como expressão seguida deixa de existir no subtítulo, e os dois termos dependem de "carteira" mais "pet"/"vacina" vindos de campos diferentes. [H] A Apple combina palavras de campos diferentes, mas o peso é menor que numa frase no nome.
- Médio: "saúde pet" pode oscilar; hoje já é o 24º.
- Risco que não é de busca: "Carteirinha" no nome pode parecer documento oficial. O código já retirou número que parecia registro oficial (commit a014a7d). O nome só descreve o recurso, mas o revisor deve olhar antes do envio.
- O app tem 8 avaliações (5,0) e cada posição vale poucos downloads; o teste é barato, mas não dá para atribuir efeito pequeno.

## en-US / es-MX / en-GB
Não mexer. O Brasil é a loja que importa (81% das impressões em 31/10 a 29/11, EUA 298 em 3.590; o "98%" antigo não vale). Mudar muita coisa ao mesmo tempo estraga a medição. Única nota: o en-GB guarda palavras em português; se a loja do Brasil indexar o en-US como segundo idioma [H, não confirmado], as palavras do en-US ficam em inglês e não ajudam em português. Teste isso depois, em outra versão, e não agora.

## Como medir
- Partida (diagnóstico de 01/12): impressões 105 a 120 por dia; downloads novos 10,4 a 12,2 por dia; posições da tabela acima (medidas em 15/12).
- Anotar a data em que a 1.2.13 entrar no ar (D). Comparar D+7 a D+13 contra a média dos 7 dias antes de D. Remedir as posições em D+1, D+7 e D+14.
- Para isolar o efeito, a 1.2.13 não deve trocar capturas nem texto promocional na mesma semana. Se "carteira de vacinação cachorro" ou "carteira pet" caírem mais de 3 posições e as impressões não subirem, voltar com "Carteira" no subtítulo.

## Texto pronto para aplicar
Nome: PetLife: Carteirinha de Vacina
Subtítulo: Caderneta de saúde cão e gato
Palavras-chave: pet,carteira,vacinacao,lembrete,antirrabica,vermifugo,antipulgas,cachorro,perdido,coleira,filhote
