# Magicats — Bosque do Sol

Arena de gatos magos para navegador desktop. Three.js, Vite e PeerJS.

## Desenvolvimento

Use Node 22, rode `npm ci` e `npm run dev`. Para validar, rode `npm test` e `npm run build`. A Vercel pode usar o preset Vite, com saída em dist.

## Partidas

Cada classe tem um gato fixo. Maré (Siamês), Pavio (laranja), Clara (branca), Vésper (Sphynx), Zíper (Azul russo), Bento (Maine Coon), Amora (tricolor), Farrapo (gato de rua), Geada (Angorá polar) e Rebite (cinza) mantêm a aparência contra bots, na sala e na revanche.

Escolha o mago e o modo. Treine com bots ou crie uma sala e compartilhe o código com os outros participantes. Na sala, escolha o mago e a aparência e clique em **Estou pronto**. Trocar a seleção cancela só o seu pronto. O anfitrião também confirma e inicia quando todas as vagas estão preenchidas e prontas. Antes da partida, sair libera a vaga. No 2v2, as posições 1 e 3 enfrentam 2 e 4. No 3v3, a coluna A (1, 3, 5) enfrenta B (2, 4, 6). Ao sair alguém de uma sala por equipes, os lugares mudam e todos confirmam de novo. A partida acaba com uma equipe sobrevivente ou empate aos 90 segundos.

No placar online, **Revanche** reinicia com os mesmos gatos se todos votarem em até 12 segundos. **Voltar à sala** ou Esc devolve o grupo à seleção imediatamente. Se faltar algum voto, o retorno é automático. A sala mantém código e participantes. Todos precisam confirmar de novo. Se o anfitrião sair, a sala fecha.

## Funções e trios

Em todos os modos locais, cada bot sorteia seu próprio mago a cada partida. Aliados e rivais podem repetir magos e funções. Nas salas, os jogadores podem repetir magos e funções. Cada trio começa do seu lado do bosque, com o Tank na frente quando disponível. O placar mostra dano, cura efetiva em aliados e dano absorvido pelo próprio escudo.

- DPS · Red incendeia áreas, Dark concentra dano no vórtice, Wind separa a equipe adversária e Blood finaliza alvos marcados pelos básicos dos aliados.
- Support · Blue empurra e cura na mesma linha, White sustenta com raio e escudo e Forest controla o espaço e cura no bosque.
- Tank · Terra protege o time com a Couraça, Metal inicia lutas com Salto Heroico e Ice divide a arena com controle de terreno.

Rode `node trios.mjs` para comparar 36 composições em 1.260 partidas espelhando os lados. A simulação usa bots e não mede latência de rede.

## Controles e habilidades

Segure Tab para ver recargas dos outros gatos, estatísticas e detalhes das habilidades. A interface compacta reduz a opacidade dos painéis quando um gato passa atrás deles. Ande com WASD, mire com o mouse e role 10,5 m em 15 frames com Espaço, com recarga de 1,9 s. No x1, a autocura das habilidades de Água, Luz e Floresta recebe uma redução de 12% com arredondamento acumulado. Treino, equipes e itens mantêm a cura integral. Segure M1 para atacar enquanto usa M2, E e R. O básico volta assim que a recuperação permite. White pode manter o feixe durante outras habilidades. Golpes diretos causam uma breve interrupção, com proteção contra interrupções em cadeia. Depois de atacar, há um intervalo curto antes de poder rolar.

| Mago | M1 | M2 | E | R |
| --- | --- | --- | --- | --- |
| Blue | Tsunami | Bolha | Fonte | Chuva de monção |
| Red | Bola de fogo | Lanças de fogo | Barreira de fogo | Chuva de meteoros |
| White | Luz | Aurora | Santuário | Asas da aurora |
| Dark | Míssil sombrio | Luas negras | Vórtice | Asas do abismo |
| Wind | Lâmina de ar | Tornados | Ventania | Tempestade de raios |
| Terra | Bastão Matabi | Chuva de pedras | Couraça | Queda da Montanha |
| Forest | Broto | Laço | Bosque vivo | Tempestade de cerejeiras |
| Blood | Garra | Passo rubro | Caçada | Frenesi carmesim |
| Ice | Bola de gelo | Lanças de gelo | Barreira de gelo | Nevasca |
| Metal | Corte real | Whirlwind | Salto Heroico | Constelação Real |

Com Vento, aperte E, mire e confirme com M1. M2 ou C cancela. Em Terra, E concede 48 de escudo e +30% de velocidade por 3 s. Aliados a até 16 m recebem 18 de escudo por 2,5 s. Chuva de pedras prepara por 0,75 s e solta cinco pedras. O primeiro dano à vida atordoa por 2 s. Em Sangue, E ativa Caçada imediatamente por 6 s (+20% de movimento, +25% de velocidade de ataque e 45% de roubo de vida). Para Abalo, Lua rubra ou Ciclone use Shift+E e confirme com M1. Nos demais gatos, toque E para a técnica ou segure por 0,22 s e solte para a área.

As habilidades de área alternativas são as seguintes.

- Blue · Chuva — Cura aliados e desacelera em arco
- Red · Chuva de brasas — Cometas queimam em uma espiral
- Wind · Ciclone — Rajadas giratórias empurram rivais
- Terra · Abalo — Fissuras de pedra em linha
- Blood · Lua rubra — Gotas drenam vida em um anel que se fecha
- Ice · Granizo — Cristais resfriam numa estrela de gelo

### Combos de perto

Segure M1 e acompanhe o adversário com WASD. Os primeiros golpes que acertam à frente dão um passo curto. O arco luminoso se fecha durante a preparação do último golpe. A direção já está definida nesse ponto. É a hora de rolar para o lado ou interromper o atacante com controle de grupo.

| Mago | Sequência | Preparação final | Empurrão final em campo aberto |
| --- | --- | --- | --- |
| Terra | Avanço, retorno e pancada vertical | 0,20 s | 3,6 m |
| Metal | Dois cortes e um golpe ascendente | 0,23 s | 0 m |
| Sangue | Garras contínuas de 8 de dano base, 4 por segundo ou 5 com Caçada | Sem finalizador | — |

A 60 quadros por segundo, hitstun é a pausa curta que impede agir após um impacto. O treino mostra o valor do último impacto direto. Há 43 quadros de proteção contra novas interrupções comuns. Terra e Metal podem continuar a própria sequência e têm superarmadura nos últimos 4 quadros de preparo do terceiro ataque. Agarrões, suspensão e congelamento têm duração própria.

| M1 | Hitstun em quadros |
| --- | --- |
| Terra | 9, 11 e 18 |
| Metal | 8, 7 e 10, com suspensão no último |
| Água | 6, finalizador de 10 |
| Fogo | 8, finalizador de 12, só no impacto direto |
| Gelo | 5 no impacto direto, o finalizador congela |
| Sangue | 4 na abertura, respeita a proteção nas garras seguintes |
| Vento | Só o finalizador, 13 com empurrão |
| Luz, Trevas, Floresta, Bardo e Raio | Sem hitstun no M1 |

A recuperação do último golpe vale mesmo quando ele erra. Escudos que absorvem todo o dano do básico também evitam o empurrão. O espantalho fica parado para medir o dano.

### Técnicas e ultimates

- **Blue** · Alinhe o tsunami para curar um aliado e empurrar o rival com a mesma onda. Chuva de monção — Por 7 s cura o time em 4 HP/s, desacelera rivais e fortalece água, raio e gelo em 25%. Bolha suspende por 1,5 s.
- **Red** · A primeira bola de fogo que atravessa sua barreira ganha 50% de dano. Chuva de meteoros — Seis ondas de meteoros perseguem todos os rivais por 4 s. Impactos atordoam por 0,33 s.
- **White** · Atravesse um aliado com o feixe para curar e atingir o rival atrás dele. Asas da aurora — Forma angelical por 4 s. Renova habilidades, acelera recargas e adiciona cura ao feixe, escudo e santuário. Aliados aceleram M2 e E em 50% durante a transformação.
- **Dark** · Use o Vórtice para reunir inimigos e faça três luas caírem sobre eles. Asas do abismo — Por 4 s, mísseis a cada 10 frames, luas a cada 1 s, +10% de dano e recargas aceleradas.
- **Wind** · Atravesse o alvo durante a ventania e empurre-o contra os tornados. Tempestade de raios — Seis ondas de raios miram os rivais por 4 s. Cada impacto atordoa. Os tornados suspendem por 1,2 s.
- **Terra** · A Couraça recupera 4 de escudo por acerto. Queda da Montanha agarra um rival em até 5,64 m. Salta com superarmadura e causa 82 de dano base na aterrissagem. Terra e Metal têm 5,64 m de alcance no ataque básico.
- **Forest** · Broto marca o alvo dos guardiões e cria uma flor curativa ao cruzar o bosque. Tempestade de cerejeiras — Por 7 s as cerejeiras florescem no mapa. Pétalas ferem rivais e curam aliados a cada segundo.
- **Blood** · Passo rubro teleporta para as costas do rival a até 12 m e desacelera por 1,5 s. Frenesi carmesim busca em 360° até 13 m e drena vida em seis garradas. A rolagem quebra a perseguição.
- **Ice** · Cerque o rival com a barreira. Três pulsos da mesma Nevasca congelam por 1,5 s. Nevasca — Tempestade de 10 m de raio na mira por 5 s. Cada terceiro pulso acertado congela por 1,5 s.
- **Metal** · Os três cortes de M1 causam hitstun. O terceiro cura 5% do HP máximo uma vez ao causar dano. O último lança o rival por 0,5 s e permite encaixar o R durante a recuperação. Segure M2 para girar por até 3 s. Só a entrada causa hitstun. Cada volta que tira vida acumula sangramento até 4 vezes por atacante, por 2 s após o último corte. Solte para recarregar a barra. Mire com E e confirme com M1 para saltar até 15 m e aplicar lentidão por 1,8 s na aterrissagem. O R agarra em até 5,64 m com superarmadura e desfere cinco cortes aéreos. O atacante ainda pode morrer durante o golpe.

### Nona Vida

No 1v1, a primeira rolagem com até 35% de vida deixa uma lua por 4 s. Acertar um ataque básico novo que atravesse o escudo drena até 16 HP. Voltar ao círculo a partir de 0,65 s recupera E e remove queimadura, umidade, lentidão e confusão. Só vale a primeira escolha. O rival também vê a lua.

Treino livre mantém um espantalho imóvel com HP renovável e mede o dano entre o primeiro e o último acerto (mínimo de um segundo). Os cristais aparecem a cada 19 a 29 segundos após o primeiro e concedem 10 segundos de bônus. Corações restauram até 30 HP. Ambos têm aviso prévio no radar.

O áudio é sintetizado localmente após a primeira interação. O botão de música cria um player do YouTube só para quem informa o link. Reprodução e disponibilidade dependem do vídeo e do navegador.

- O bosque tem raio jogável de 36 unidades. Quatro santuários dão benefícios ao time após 2 s de ocupação exclusiva. Norte concede +10% de dano, oeste +8 de defesa, leste acelera a recarga de M2 e E em 20% e sul recupera 2 HP/s. Cada efeito fica ativo até a troca de dono. Uma disputa suspende o bônus. Troncos internos bloqueiam movimento e ataques diretos. As copas ficam translúcidas perto dos gatos. O minimapa mostra todos os jogadores.

## Arquitetura e limites

- art.js combina modelos 3D com terreno e vegetação ilustrados em public/.
- sim.js simula a 60 Hz. O histórico guarda 120 ticks. A previsão mantém movimento, mira e canalização de feixes sem repetir disparos pontuais. Um comando divergente restaura o snapshot anterior e reexecuta os ticks. Comandos recebidos entre duas atualizações da simulação são corrigidos em um único replay. A partida online pausa após 24 ticks de previsão sem confirmação contínua. O relógio mostra a latência de ida e volta até o anfitrião, ou a maior entre as conexões dele.
- main.js aguarda a primeira renderização de todos antes de iniciar a rodada. A simulação online também pode avançar entre quadros de vídeo. O relógio dos convidados acompanha o do anfitrião com ajustes graduais pelo quadro mais recente recebido, mesmo se um pacote anterior atrasar. Pequenas correções de posição são suavizadas apenas no desenho, sem deslocar hitboxes.
- netplay.js usa dois canais na mesma conexão WebRTC. O canal rápido transmite cada comando com até quatro ticks anteriores e cópias extras de comandos em 7 e 12 ticks, sem exigir ordem ou retransmissão. O pacote compacto reutiliza comandos iguais dentro do próprio pacote. Pequenas mudanças de mira sem ação são agrupadas em até seis ticks. Movimento, viradas bruscas, magias, rolagens e feixes continuam imediatos. O canal confiável transporta a sala e cópias dos inputs em lotes de seis ou após 85 ms. Se o canal rápido ficar indisponível ou congestionado, o envio confiável volta a ser imediato. O anfitrião retransmite as entradas dos convidados. O ping do HUD mede a conexão com o anfitrião, não o trajeto completo entre dois convidados.
- O serviço público do PeerJS sinaliza as salas. Se só a sinalização cair, a sala tenta se registrar novamente mantendo os canais diretos ativos. Ainda não há servidor autoritativo, proteção contra trapaças, reconexão de canais encerrados ou garantia de travessia de NAT. Use com amigos e mantenha a aba em primeiro plano. Atualize todos os clientes antes de criar uma sala.
- Rode `npm test` para validar o rollback, os modos locais e os casos de rede. `node net-audit.mjs` compara o p95 da primeira entrega de cada comando em duas filas simuladas, com atraso de retransmissão de um RTT. Uma segunda simulação compara o volume do canal rápido e a quantidade de quadros recalculados em 3v3, exigindo o mesmo estado final de uma execução sem atraso para cada sequência de comandos. O modelo usa perdas sintéticas e não mede o desempenho real da internet ou do navegador.

## Eventos e testes

O ciclo visual dura 90 s. Aos 30 s há um aviso de Lua Cheia. A relíquia surge aos 35 s e expira aos 55 s. A primeira coleta restaura a ultimate e as quatro habilidades. Aos 60 s o círculo seguro encolhe, com dano fora dele a cada meio segundo. O treino fica livre da disputa e do fechamento.

A estação muda a cada 22,5 s. Magias com pelo menos um elemento favorecido recebem 12% de dano extra. A primavera favorece folha e luz, o verão favorece fogo e raio, o outono favorece pedra, sombra e ar e o inverno favorece água e gelo.

A estação inicial varia entre partidas. O treino começa na primavera. Partidas locais guardam só o quadro anterior para interpolação. Salas online preservam o histórico de rollback.

Rode `node balance.mjs` para 1.440 duelos de bots. A opção `--validate` repete com outros ângulos e sementes. Use `node group-balance.mjs` para trios, quatro jogadores e duplas. A taxa de vitória também depende das escolhas dos bots.

Use `node pacing.mjs` para medir duração e ataques por segundo. A opção `--dodge` acrescenta esquivas e atraso de 100 ms na mira manual em 1.440 duelos. Esse cenário favorece ataques instantâneos porque os bots reagem a projéteis em voo.

Use `node pacing.mjs --matchups` para medir os 21 confrontos entre corpo a corpo e distância em quatro estações, quatro orientações e ambos os lados. Acrescente `--standard` para usar só as posições normais, `--extra-roll` para testar esquivas mais frequentes, `--aim-lag` para simular atraso na mira ou `--dodge` para combinar os dois.

### Leitura dos acertos

Números dourados mostram seu dano no HP e os vermelhos mostram o HP que você perdeu. O resumo lateral separa as trocas por adversário e agrupa acertos consecutivos em até meio segundo. Uma faixa clara na barra mostra a perda recente. As bordas indicam a direção e distância dos gatos e alertam sobre projéteis em rota de colisão. Escudo aparece em azul. O placar mostra o dano acumulado e o DPS médio desde o primeiro dano no HP, com mínimo de um segundo. A absorção do escudo é contada à parte.

O ataque básico tem assistência curta de mira até 1,8 unidade do cursor, limitada a 10 graus e com visão livre. Segurar o botão atualiza a mira até o disparo. Os bots usam uma posição observada há 100 a 183 ms para mirar o básico após os primeiros quadros e têm um pequeno desvio angular. A colisão continua igual para todos.

White canaliza o feixe enquanto M1 estiver pressionado. A barra cheia dura 3 s e há um pulso a cada 0,2 s. Ao esgotar, espere a barra recuperar 25% para retomar. Dark lança um míssil guiado a cada 24 frames contra um alvo visível. Segure para repetir. Esquivar quebra a perseguição e a cobertura bloqueia o disparo. No treino, o espantalho avisa quando recupera a vida após um golpe fatal.

## Leitura da arena e áudio

Aperte Espaço nos últimos 100 ms de uma restrição para guardar uma rolagem. A direção fica definida no momento do comando. C cancela a fila. Abaixo do HP dos outros jogadores, ↝ mostra a recarga da rolagem e ✓ indica que aquela recarga terminou. Outros efeitos, como congelamento, ainda podem impedir o uso.

O aviso vermelho destaca o impacto mais próximo de lanças, meteoros, raios da tempestade, bolha, salto e finalizadores que ameaçam a posição atual. O som de alerta tem prioridade sobre ataques básicos. Configure o volume dos efeitos em **Como jogar**. A música do YouTube tem controle independente. Alvorada no Bosque e Corrida dos Espinhos são faixas originais. A primeira interação libera o áudio. O painel Música permite ouvir cada faixa e regular o volume. A partitura e o renderizador estão em soundtrack/score.py. O banco de 23 efeitos usa camadas de ruído filtrado, ressonância e reverberação curta. Recrie public/combat.ogg com python soundtrack/foley.py (NumPy, SciPy e FFmpeg com libopus).

Lanças de Fogo leva 0,75 s para conjurar e tem recarga de 10 s. Dano e controle não interrompem as cinco lanças. A própria rolagem cancela a preparação. O alvo pode esquivar dos impactos ou usar uma barreira. Gelo e Raio têm a mesma proteção. As lanças escolhem o alvo visível mais próximo da mira. Durante a superarmadura, dano e golpes fatais continuam valendo.

### Auditoria reproduzível

Rode `node arena-audit.mjs` para simular 60 partidas por modo com as mesmas sementes e medir a mixagem da perspectiva do primeiro jogador. O teste conta fontes agendadas pelo Web Audio e o percentil 95 dos picos de simultaneidade por partida. Cada efeito pode ter várias fontes. A contagem exclui a música e os acordes de abertura e encerramento. O script aceita um módulo de áudio anterior como argumento para comparar as mesmas lutas.

```sh
git show c1010d6:audio.js > /tmp/magicats-audio-anterior.mjs
node arena-audit.mjs /tmp/magicats-audio-anterior.mjs
node arena-audit.mjs
```

| Modo | Fontes/s antes | Fontes/s agora | Pico P95 antes | Pico P95 agora |
| --- | --- | --- | --- | --- |
| 1v1 | 17,58 | 8,51 | 25 | 8 |
| FFA de 3 | 23,23 | 8,10 | 30 | 9 |
| FFA de 4 | 28,38 | 7,69 | 36 | 9 |
| 2v2 | 30,46 | 8,04 | 34 | 9 |

Essas medições descrevem a densidade dos sons. O conforto em fones e caixas de som precisa de avaliação com jogadores.

### Riposta e Bosque Vivo

Role nos últimos 0,15 s do aviso de perigo ou deixe um projétil atravessar a posição de onde rolou. Duas estrelas indicam a janela de Riposta. Acerte um novo M1 enquanto elas brilham para ganhar 6 de dano e recuperar 1 s de M2 e E. A janela dura 2,25 s e só abre uma vez a cada 4 s.

O E de Forest cria dois guardiões por 4 s. Após dois pulsos iniciais, a ameaça continua pelos espinhos. Cada disparo tem um aviso de 0,2 s, segue em linha reta e respeita cobertura. Broto prioriza o alvo por 2,5 s.

Para medir o combo de Dark, rode `node dark-burst.mjs`. Cada cenário combina nove oponentes, três distâncias e quatro estações. O teste compara um alvo parado e um alvo que corre e rola, com e sem acompanhamento da mira.
