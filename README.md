# Magicats — Bosque do Sol

Arena de gatos magos para navegador desktop. Three.js, Vite e PeerJS.

## Desenvolvimento

Use Node 22, rode `npm ci` e `npm run dev`. Para validar, rode `npm test` e `npm run build`. A Vercel pode usar o preset Vite, com saída em dist.

## Partidas

Escolha o mago e o modo. Treine com bots ou crie uma sala e compartilhe o código com os outros participantes. O anfitrião inicia com o número exato de jogadores. No 2v2, as posições 1 e 3 enfrentam 2 e 4. A partida acaba com uma equipe sobrevivente ou empate aos 90 segundos.

## Grimório

WASD move, mouse mira, C limpa a fila, Esc sai. Cada gato tem seis teclas dentre 1 gelo, 2 raio, 3 luz, 4 pedra, 5 água, 6 fogo, 7 sombra, 8 folha e 9 ar. O espaço ativa a especial com recarga própria. Os valores de atributos ficam em builds e as habilidades em ultimates e passives, em sim.js.

Treino livre mantém um espantalho imóvel com HP renovável e mede o dano entre o primeiro e o último acerto (mínimo de um segundo). Os cristais aparecem a cada 19 a 29 segundos após o primeiro e concedem 10 segundos de bônus. Corações restauram até 30 HP. Ambos têm aviso prévio no radar.

O áudio é sintetizado localmente após a primeira interação. O botão de música cria um player do YouTube só para quem informa o link. Reprodução e disponibilidade dependem do vídeo e do navegador.

- Clique esquerdo direciona. Água com gelo cria um leque de estilhaços, água com fogo produz vapor. Raio e feixes atingem em linha. Folha explode ao acertar. A ordem dos ingredientes da mistura não altera a receita.
- Clique direito emite uma onda ao redor do gato. Com luz, cura você e aliados. Com pedra, absorve dano e reduz a potência dos elementos incluídos. Pedra no esquerdo cria uma barreira para disparos e feixes.
- Em lançamentos separados, molhar antes de usar raio amplifica o dano. Gelo congela alvos molhados. Água apaga fogo, fogo remove frio. Sombra drena vida.
- O bosque tem raio jogável de 22 unidades. A vegetação é decorativa e fica translúcida perto dos gatos. O minimapa mostra todos os jogadores.

## Arquitetura e limites

- art.js combina modelos 3D com terreno e vegetação ilustrados em public/.
- sim.js simula a 60 Hz. O histórico guarda 120 ticks. A previsão repete movimento e mira, sem repetir disparos. Um comando divergente restaura o snapshot anterior e reexecuta os ticks. Após 90 ticks sem confirmação o avanço pausa.
- main.js conecta a interface e a rede. O anfitrião retransmite os comandos em canais WebRTC confiáveis, em ordem. O serviço público do PeerJS sinaliza as salas. Sem servidor autoritativo, proteção contra trapaças, reconexão ou garantia de travessia de NAT. Use com amigos. Manter a aba em primeiro plano.
- sim.test.js compara estados com entradas imediatas e atrasadas nos quatro modos e verifica fogo amigo. Ainda falta testar latência real, perda de pacotes e navegadores diferentes.

## Magias de três teclas e revanche

Com clique esquerdo, 111 conjura nevasca, 666 cometas, 335 santuário, 777 vórtice e 888 jardim. 222 abre um leque, 333 envia uma esfera que pulsa em movimento e 555 faz chover. A mira de área usa as coordenadas do chão, limitada a 15 unidades do mago. Os efeitos de combate são simulados em ticks e os detalhes visuais ficam em flourish.js e brush.js.

No treino, jogar de novo reinicia a partida. Na sala, cada participante vota uma vez e a partida recomeça quando todos aceitam. Os comandos são separados por rodada. Sair encerra a sala. Todos precisam usar a mesma versão.
