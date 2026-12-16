# Magicats — Bosque do Sol

Arena de gatos magos para navegador desktop. Three.js, Vite e PeerJS.

## Desenvolvimento

Use Node 22, rode `npm ci` e `npm run dev`. Para validar, rode `npm test` e `npm run build`. A Vercel pode usar o preset Vite, com saída em dist.

## Partidas

Escolha o visual em **Gato deste mago**. O navegador guarda a escolha de cada mago para a próxima partida. Os nove visuais combinam com qualquer classe sem alterar atributos, colisões ou magias. A sala sincroniza os visuais antes do duelo e os preserva na revanche.

Escolha o mago e o modo. Treine com bots ou crie uma sala e compartilhe o código com os outros participantes. Na sala, escolha o mago e a aparência e clique em **Estou pronto**. Trocar a seleção cancela só o seu pronto. O anfitrião também confirma e inicia quando todas as vagas estão preenchidas e prontas. Antes da partida, sair libera a vaga. No 2v2, as posições 1 e 3 enfrentam 2 e 4. A partida acaba com uma equipe sobrevivente ou empate aos 90 segundos.

No placar online, **Revanche** reinicia com os mesmos gatos se todos votarem em até 12 segundos. **Voltar à sala** ou Esc devolve o grupo à seleção imediatamente. Se faltar algum voto, o retorno é automático. A sala mantém código e participantes. Todos precisam confirmar de novo. Se o anfitrião sair, a sala fecha.

## Controles e habilidades

Use WASD para andar e o mouse para mirar. Segure M1, M2 ou R para repetir a habilidade assim que a recarga permitir. A última habilidade pressionada assume a repetição. Solte o botão, aperte C ou role para parar. Ao escolher um ícone, segure o clique na arena para repetir a habilidade escolhida.

Cada ataque básico acende uma pétala, mesmo quando erra. O terceiro acrescenta 0,75 s à recarga do básico e ocupa 0,5 s antes de poder usar outra habilidade. Para interromper a sequência antes disso, espere 0,35 s após M1 ficar disponível. A linha dourada sob o HP indica a recuperação. Você pode andar e rolar durante esse intervalo.

| Mago | M1 | M2 | E | R · Ultimate |
| --- | --- | --- | --- | --- |
| Blue | Tsunami 0.8s | Bolha 6s | Fonte 8s | Chuva de monção 31s |
| Red | Bola de fogo 0.7s | Lanças de fogo 5s | Barreira de fogo 8s | Chuva de meteoros 33s |
| White | Luz 0.7s | Aurora 7s | Santuário 8s | Asas da aurora 32s |
| Dark | Raio sombrio 0.8s | Luas negras 5s | Vórtice 7s | Asas do abismo 29s |
| Wind | Rajada 0.7s | Revoada 4.5s | Salto 5s | Dança das garças 30s |
| Terra | Bastão Matabi 0.7s | Rochedo 5.5s | Couraça 7s | Impacto Matabi 30s |
| Forest | Broto 0.75s | Laço 5s | Sarça 6s | Jardim celeste 31s |
| Blood | Garra 0.65s | Presa 4.5s | Caçada 4.5s | Lua da caçada 29s |
| Ice | Bola de gelo 0.7s | Lanças de gelo 5s | Barreira de gelo 7s | Nevasca 32s |

### E e movimento

Toque E para a técnica da tabela acima. Segure por 0,22 s para mirar uma área e solte para lançar. Aos 0,65 s o lançamento vira automático e se repete na posição atual do cursor a cada recarga. Para repetir a técnica curta, selecione o ícone de E e mantenha M1 pressionado na arena. C cancela. As duas opções dividem a recarga de E. A borda mostra onde o centro dos pés do rival precisa estar no primeiro impacto. As formas móveis continuam mudando a cada pulso.

| Mago | E segurado | Efeito | Técnica curta ou movimento |
| --- | --- | --- | --- |
| Blue | Chuva (7s) | Cura aliados e desacelera em arco | Fonte aos pés do mago |
| Red | Chuva de brasas (8s) | Cometas queimam em uma espiral | Barreira que absorve e repele |
| White | Santuário (8s) | Anjo concede defesa e fere rivais | Mesmo Santuário |
| Dark | Vórtice (7s) | Atrai rivais para o centro | Mesmo Vórtice |
| Wind | Ciclone (7s) | Rajadas giratórias empurram rivais | Salta e recupera a rolagem. Vire no ar com WASD |
| Terra | Abalo (7s) | Fissuras de pedra em linha | Avança com escudo e empurra o primeiro rival |
| Forest | Jardim (7s) | Pétalas curam e raízes prendem | Prende e recua. Segure a lateral para saltar de lado |
| Blood | Lua rubra (7s) | Gotas drenam vida em um anel que se fecha | Salta e freia perto da presa. Limpa lentidão e acelera por 1,25 s |
| Ice | Granizo (7s) | Cristais resfriam numa estrela de gelo | Barreira que bloqueia e desacelera |

As curvas de velocidade das rolagens mudam entre gatos, com a mesma duração e alcance base. Para Red e Ice, as cinco lanças seguem o alvo após 0,75 s de canalização. Receber dano direto ou rolar durante o preparo interrompe a conjuração e mantém a recarga.

### Nona Vida

No 1v1, a primeira rolagem com até 35% de vida deixa uma lua por 4 s. Acertar um ataque básico novo que atravesse o escudo drena até 16 HP. Voltar ao círculo a partir de 0,65 s recupera E e remove queimadura, umidade, lentidão e confusão. Só vale a primeira escolha. O rival também vê a lua.

### Técnicas

- **Blue · Maré alta** — Alinhe o tsunami para curar um aliado e empurrar o rival com a mesma onda.
- **Red · Forja** — A primeira bola de fogo que atravessa sua barreira ganha 50% de dano.
- **White · Dueto** — Atravesse um aliado com o feixe para curar e atingir o rival atrás dele.
- **Dark · Eclipse** — Use o Vórtice para reunir inimigos e faça três luas caírem sobre eles.
- **Wind · Asa livre** — Salte pelo ciclone para recuperar o salto uma vez.
- **Terra · Fortaleza** — Cada golpe sob a couraça recompõe 4 de escudo até o máximo inicial.
- **Forest · Florada** — Ao atingir o jardim, o broto cria uma flor que cura aliados.
- **Blood · Faro** — A presa contra um rival abaixo de meia vida recupera a caçada.
- **Ice · Geada** — Cerque o rival com a barreira. Três pulsos da mesma Nevasca congelam por 1,2 s.

### Jogadas de posicionamento

| Gato | Como executar | Resultado |
| --- | --- | --- |
| Blue | Alinhe o Tsunami com seu aliado e o rival | A onda cura o aliado e empurra o rival. A Bolha pode prender quem cair no destino. |
| Red | E e M1 através da barreira | A primeira bola recebe 50% de dano extra. A cobertura protege a canalização das lanças. |
| White | Use R e lance o Santuário no meio da luta | O anjo fere os rivais e protege aliados por 3 s. Na forma angelical cada pulso também cura. |
| Dark | E e M2 na mesma posição | O Vórtice puxa para os três impactos lunares. Uma rolagem lateral permite sair. |
| Wind | M2 e M1 nas aves que estão voltando | Rebata as aves uma vez em outra direção. Elas causam 65% do dano normal. |
| Terra | Carregue R, aproxime-se com E e use M1 | O bastão atinge apenas um inimigo a até 6 m e o lança para longe. Errar consome a carga. |
| Forest | E curto e M1 atravessando a Sarça | O primeiro Broto planta uma segunda armadilha além do muro. Ela arma após 0,25 s. |
| Blood | M2 e M1 em até 2 s | A primeira Garra que fere o alvo marcado puxa até 2 m. Uma esquiva preserva a marca. |
| Ice | Feche uma saída com E e mire R junto à barreira | A lentidão dificulta a fuga. Três acertos da mesma Nevasca congelam por 1,2 s. |

O arco interno de Terra e Blood chega a 3,8 m. A ponta alcança 4,7 m e causa cerca de 60% do dano. As estrelas indicam o alcance do bote.

Terra e Blood dão um bote automático ao usar M1 mirando num inimigo fora do alcance corpo a corpo. O bote do Terra alcança 8,5 unidades e recarrega em 4 s. O do Blood alcança 9,5 e recarrega em 3 s. A direção fica fixa por 10 quadros de simulação. Esquivar para o lado, recuar ou interromper o avanço pode evitar o golpe.

No FFA, dois rivais a menos de 12 unidades ativam Instinto em Blue, Red, White, Dark, Terra, Blood e Ice. A defesa extra e a resistência à lentidão duram até 2 s após sair do cerco. Terra e Blood recuperam E em dobro.

Lanças, Laço e Presa priorizam o oponente sob o cursor e procuram um rival alcançável perto da mira. Aurora concede escudo e regeneração ao time inteiro. Terra e Blood precisam se aproximar para acertar com a básica. Blue e Ice são classes distintas de água e gelo. O bônus de afinidade é de 15%.

Treino livre mantém um espantalho imóvel com HP renovável e mede o dano entre o primeiro e o último acerto (mínimo de um segundo). Os cristais aparecem a cada 19 a 29 segundos após o primeiro e concedem 10 segundos de bônus. Corações restauram até 30 HP. Ambos têm aviso prévio no radar.

O áudio é sintetizado localmente após a primeira interação. O botão de música cria um player do YouTube só para quem informa o link. Reprodução e disponibilidade dependem do vídeo e do navegador.

- O bosque tem raio jogável de 36 unidades. Três santuários dão 5% de dano cada após 2 s de ocupação exclusiva. Uma disputa suspende o bônus. Troncos internos bloqueiam movimento e ataques diretos. As copas ficam translúcidas perto dos gatos. O minimapa mostra todos os jogadores.

## Arquitetura e limites

- art.js combina modelos 3D com terreno e vegetação ilustrados em public/.
- sim.js simula a 60 Hz. O histórico guarda 120 ticks. A previsão repete movimento e mira, sem repetir disparos. Um comando divergente restaura o snapshot anterior e reexecuta os ticks. Comandos recebidos entre dois quadros de vídeo são corrigidos em um único replay. A partida online pausa após 24 ticks de previsão sem confirmação contínua. O relógio mostra a latência de ida e volta até o anfitrião, ou a maior entre as conexões dele.
- main.js conecta a interface e a rede. O anfitrião retransmite os comandos em canais WebRTC confiáveis, em ordem. O serviço público do PeerJS sinaliza as salas. Sem servidor autoritativo, proteção contra trapaças, reconexão ou garantia de travessia de NAT. Use com amigos. Manter a aba em primeiro plano.
- sim.test.js compara estados com entradas imediatas e atrasadas nos quatro modos e verifica fogo amigo. Ainda falta testar latência real, perda de pacotes e navegadores diferentes.

## Eventos e testes

O ciclo visual dura 90 s. Aos 30 s há um aviso de Lua Cheia. A relíquia surge aos 35 s e expira aos 55 s. A primeira coleta restaura a ultimate e as quatro habilidades. Aos 60 s o círculo seguro encolhe, com dano fora dele a cada meio segundo. O treino fica livre da disputa e do fechamento.

A estação muda a cada 22,5 s. Magias com pelo menos um elemento favorecido recebem 12% de dano extra. A primavera favorece folha e luz, o verão favorece fogo e raio, o outono favorece pedra, sombra e ar e o inverno favorece água e gelo.

A estação inicial varia entre partidas. O treino começa na primavera. Partidas locais guardam só o quadro anterior para interpolação. Salas online preservam o histórico de rollback.

Rode `node balance.mjs` para 1.152 duelos de bots. A opção `--validate` repete com outros ângulos e sementes. Use `node group-balance.mjs` para trios, quatro jogadores e duplas. A taxa de vitória também depende das escolhas dos bots.

Use `node pacing.mjs` para medir duração e ataques por segundo. A opção `--dodge` acrescenta esquivas e atraso de 100 ms na mira manual em 1.152 duelos. Esse cenário favorece ataques instantâneos porque os bots reagem a projéteis em voo.

### Leitura dos acertos

Números dourados mostram seu dano no HP e os avermelhados mostram as outras fontes. Escudo aparece em azul. O placar mostra o dano acumulado e o DPS médio desde o primeiro dano no HP, com mínimo de um segundo. A absorção do escudo é contada à parte.

O ataque básico tem assistência curta de mira até 1,8 unidade do cursor, limitada a 10 graus e com visão livre. Segurar o botão atualiza a mira até o disparo. Os bots usam uma posição observada há 100 a 183 ms para mirar o básico após os primeiros quadros e têm um pequeno desvio angular. A colisão continua igual para todos.

Nos feixes básicos de White e Dark, o núcleo luminoso dura 8 quadros de simulação. A faixa de 0,65 m para cada lado soma o raio de 0,5 m do alvo. O anel verde indica cura, dourado indica contato previsto, azul indica escudo e cinza indica esquiva. Um disparo sem contato mostra “Errou” ao fim da janela. No treino, o espantalho avisa quando recupera a vida após um golpe fatal. Cada rival pode ser atingido uma vez por feixe. Uma esquiva no contato protege contra o resto daquele feixe. Projéteis mirados diretamente no gato antecipam até 1,65 unidade de movimento antes de sair. A trajetória permanece livre para esquiva.
