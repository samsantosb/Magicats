# Magicats — Bosque do Sol

Arena de gatos magos para navegador desktop. Three.js, Vite e PeerJS.

## Desenvolvimento

Use Node 22, rode `npm ci` e `npm run dev`. Para validar, rode `npm test` e `npm run build`. A Vercel pode usar o preset Vite, com saída em dist.

## Partidas

Escolha o visual em **Gato deste mago**. O navegador guarda a escolha de cada mago para a próxima partida. Os nove visuais combinam com qualquer classe sem alterar atributos, colisões ou magias. A sala sincroniza os visuais antes do duelo e os preserva na revanche.

Escolha o mago e o modo. Treine com bots ou crie uma sala e compartilhe o código com os outros participantes. Na sala, escolha o mago e a aparência e clique em **Estou pronto**. Trocar a seleção cancela só o seu pronto. O anfitrião também confirma e inicia quando todas as vagas estão preenchidas e prontas. Antes da partida, sair libera a vaga. No 2v2, as posições 1 e 3 enfrentam 2 e 4. A partida acaba com uma equipe sobrevivente ou empate aos 90 segundos.

## Grimório

Tab alterna WASD e MOBA. Em MOBA, clique direito marca o destino, segurar segue o cursor. S para, Q lança na mira, C limpa a fila, Esc sai. Cada gato usa as teclas 1, 2, 3 e 4 para combinar até três ingredientes. Espaço rola 6,6 unidades a cada segundo na direção do teclado ou da mira. A esquiva com ar percorre 7,5 unidades. Z ativa a especial com recarga de 28 a 32 segundos. Os valores de atributos ficam em builds e as habilidades em ultimates e passives, em sim.js.

Treino livre mantém um espantalho imóvel com HP renovável e mede o dano entre o primeiro e o último acerto (mínimo de um segundo). Os cristais aparecem a cada 19 a 29 segundos após o primeiro e concedem 10 segundos de bônus. Corações restauram até 30 HP. Ambos têm aviso prévio no radar.

O áudio é sintetizado localmente após a primeira interação. O botão de música cria um player do YouTube só para quem informa o link. Reprodução e disponibilidade dependem do vídeo e do navegador.

- Clique esquerdo direciona. Água com gelo cria um leque de estilhaços, água com fogo produz vapor. Raio e feixes atingem em linha. Folha explode ao acertar. A ordem dos ingredientes da mistura não altera a receita.
- E emite uma onda ao redor do gato. Com luz, cura você e aliados. Com pedra, absorve dano e reduz a potência dos elementos incluídos. Pedra no esquerdo cria uma barreira para disparos e feixes.
- Em lançamentos separados, molhar antes de usar raio amplifica o dano. Gelo congela alvos molhados. Água apaga fogo, fogo remove frio. Sombra drena vida.
- O bosque tem raio jogável de 36 unidades. Três santuários dão 5% de dano cada após 2 s de ocupação exclusiva. Uma disputa suspende o bônus. Troncos internos bloqueiam movimento e ataques diretos. As copas ficam translúcidas perto dos gatos. Clique direito também funciona no minimapa. O minimapa mostra todos os jogadores.

## Arquitetura e limites

- art.js combina modelos 3D com terreno e vegetação ilustrados em public/.
- sim.js simula a 60 Hz. O histórico guarda 120 ticks. A previsão repete movimento e mira, sem repetir disparos. Um comando divergente restaura o snapshot anterior e reexecuta os ticks. Comandos recebidos entre dois quadros de vídeo são corrigidos em um único replay. A partida online pausa após 24 ticks de previsão sem confirmação contínua. O relógio mostra a latência de ida e volta até o anfitrião, ou a maior entre as conexões dele.
- main.js conecta a interface e a rede. O anfitrião retransmite os comandos em canais WebRTC confiáveis, em ordem. O serviço público do PeerJS sinaliza as salas. Sem servidor autoritativo, proteção contra trapaças, reconexão ou garantia de travessia de NAT. Use com amigos. Manter a aba em primeiro plano.
- sim.test.js compara estados com entradas imediatas e atrasadas nos quatro modos e verifica fogo amigo. Ainda falta testar latência real, perda de pacotes e navegadores diferentes.

## Magias de três teclas e revanche

| Mago | 1 | 2 | 3 | 4 | Exemplo com clique esquerdo |
|---|---|---|---|---|---|
| Blue | Gelo | Raio | Água | Pedra | 111 Nevasca |
| Red | Fogo | Raio | Água | Ar | 111 Cometas |
| White | Luz | Gelo | Água | Pedra | 111 Santuário |
| Dark | Sombra | Raio | Fogo | Gelo | 111 Vórtice |
| Wind | Folha | Luz | Água | Ar | 444 Ciclone |
| Terra | Folha | Fogo | Água | Pedra | 444 Terremoto |
| Forest | Folha | Luz | Pedra | Água | 111 Jardim |

Com Q, gelo duplo abre um leque, fogo duplo explode no impacto e raio duplo salta entre até três inimigos. Sombra inverte o movimento por 0,7 s com intervalo mínimo de 3 s. Triplicações e receitas 123 usam a geometria compartilhada em patterns.js para mira, animação e acerto. Cada alvo recebe no máximo um acerto por pulso. Duas diferentes formam uma reação. Por exemplo, 13 dá estilhaços no Blue e vapor no Red. Fogo e gelo se anulam. A mira de área usa as coordenadas do chão, limitada a 17,5 unidades do mago antes dos bônus. Os efeitos de combate são simulados em ticks e os detalhes visuais ficam em flourish.js e brush.js.

No treino, jogar de novo reinicia a partida. Na sala, cada participante vota uma vez e a partida recomeça quando todos aceitam. Os comandos são separados por rodada. Sair encerra a sala. Todos precisam usar a mesma versão.

Cada um dos quatro elementos recarrega por 3 segundos após 6 usos em uma janela móvel de 4 segundos. Repetições contam por ingrediente lançado. A especial continua independente.

Os campos duram 1,6 s e liberam outra conjuração após 0,3 s. O jogo aceita o próximo comando nos últimos 13 ticks da recarga. Projéteis e esferas de equipes rivais se anulam ao se cruzar. Gelo contra fogo produz vapor visual. Feixes instantâneos e campos persistentes não entram nessa colisão.

## Afinidades e eventos

O símbolo ✦ indica a afinidade do gato. Blue domina gelo, Red fogo, White luz, Dark sombra, Wind ar, Terra pedra e Forest folha. O STAB multiplica o dano base do acerto por 1,15 antes de defesa e arredondamento, uma vez por acerto, mesmo com repetições. Cura e queimadura residual não ganham esse multiplicador.

Campos de luz restauram vida e dissipam confusão dos aliados. Chuva apaga queimaduras. Pedra estilhaça alvos congelados ou causa lama em molhados. Ar intensifica fogo. Jade acelera, ametista reduz o dano recebido e pérola regenera vida.

O ciclo visual dura 90 s. Aos 30 s há um aviso de Lua Cheia. A relíquia surge aos 35 s e expira aos 55 s. A primeira coleta restaura a especial, recarga comum e elementos. Aos 60 s o círculo seguro encolhe, com dano fora dele a cada meio segundo. O treino fica livre da disputa e do fechamento.

## Alcance, especiais e estações

Com 12 ou 21, mire sobre o adversário e pressione Q ou clique esquerdo para lançar uma magia que segue o alvo. Com 24 ou 42, o acerto também prende por 0,65 s. Troncos e paredes impedem a marcação. Disparos em linha podem percorrer as 72 unidades da arena se o caminho estiver livre.

Z ativa a especial. Blue invoca chuva que regenera sua vida e desacelera os demais. Red queima os outros gatos e reduz a defesa deles em 20%. Wind atrapalha o movimento e as recargas dos gatos de outras classes. Esses efeitos também podem atingir aliados. White e Dark aceleram as conjurações, com roubo de vida para White e 45% de dano extra, 80% de redução de recarga comum e 12 cargas de Sombra sem custo de vida durante 1,5 s para Dark. Terra ganha 65 de vida máxima até a armadura quebrar. Enquanto isso, o clique esquerdo golpeia de perto e Q ainda lança magias. Forest dispara um feixe solar que segue o cursor por 4 s, atravessa cobertura e rouba vida.

A estação muda a cada 22,5 s. Magias com pelo menos um elemento favorecido recebem 12% de dano extra. A primavera favorece folha e luz, o verão favorece fogo e raio, o outono favorece pedra, sombra e ar e o inverno favorece água e gelo.

### Ritmo da arena

Segure Q ou o botão esquerdo para repetir disparos direcionais até o elemento superaquecer. Ao colidir projéteis rivais, uma Fagulha pode aparecer após 0,4 s. Durante 4 s, o primeiro gato que a pegar recupera as recargas comuns e esfria os elementos. A ultimate continua recarregando. O intervalo mínimo entre Fagulhas é de 6 s.

A estação inicial varia entre partidas. O treino começa na primavera. Partidas locais guardam só o quadro anterior para interpolação. Salas online preservam o histórico de rollback.

Use `node balance.mjs` para simular 672 duelos de bots com sete classes, quatro estações iniciais, quatro ângulos de saída e troca de lados. A taxa de vitória mede também as decisões dos bots.

As muralhas de pedra se erguem em linha reta, perpendicular à mira, a 2,6 unidades do mago. Ao surgir empurram inimigos próximos. Barram todos os gatos, mesmo em esquiva. Absorvem disparos e feixes inimigos, mas permitem os aliados e não anulam clima, campos no chão ou o feixe solar do Forest. Têm 45, 60 ou 75 pontos de resistência conforme o número de ingredientes e duram até 134 ticks. É possível acertar por fora das pontas.

Para conferir outros ângulos e sementes, rode `node balance.mjs --validate` (mais 672 duelos). Use `node group-balance.mjs` para testar 420 trios, 560 partidas de quatro jogadores e 420 partidas de duplas, sempre com classes distintas. Em FFA os bots ajustam a distância para evitar fogo cruzado. Os atributos de cada classe são iguais em todos os modos.

Sem combinação, Q e o clique esquerdo usam a afinidade de cada mago. Wind lança Rajada, Forest dispara Semente e Terra arremessa Seixo lunar. Para Terra, 4 + Q continua formando a muralha, E dá Égide e 444 + Q abre Terremoto. O seixo e a muralha aquecem a mesma tecla.
