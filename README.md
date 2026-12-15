# Magicats — Bosque do Sol

Arena de gatos magos para navegador desktop. Three.js, Vite e PeerJS.

## Desenvolvimento

Use Node 22, rode `npm ci` e `npm run dev`. Para validar, rode `npm test` e `npm run build`. A Vercel pode usar o preset Vite, com saída em dist.

## Partidas

Escolha o mago e o modo. Treine com bots ou crie uma sala e compartilhe o código com os outros participantes. O anfitrião inicia com o número exato de jogadores. No 2v2, as posições 1 e 3 enfrentam 2 e 4. A partida acaba com uma equipe sobrevivente ou empate aos 90 segundos.

WASD move, mouse mira, 1/2/3 preparam até três elementos, clique lança, espaço limpa, Esc sai. Sem ingredientes o clique usa o primeiro elemento. As repetições de luz e fogo acumulam cura e dano. Os demais efeitos são aplicados uma vez. A ordem define a cor final. As combinações ainda usam o mesmo tipo de projétil.

## Arquitetura e limites

- art.js constrói modelos e arena proceduralmente.
- sim.js simula a 60 Hz. O histórico guarda 120 ticks. A previsão repete movimento e mira, sem repetir disparos. Um comando divergente restaura o snapshot anterior e reexecuta os ticks. Após 90 ticks sem confirmação o avanço pausa.
- main.js conecta a interface e a rede. O anfitrião retransmite os comandos em canais WebRTC confiáveis, em ordem. O serviço público do PeerJS sinaliza as salas. Sem servidor autoritativo, proteção contra trapaças, reconexão ou garantia de travessia de NAT. Use com amigos. Manter a aba em primeiro plano.
- sim.test.js compara estados com entradas imediatas e atrasadas nos quatro modos e verifica fogo amigo. Ainda falta testar latência real, perda de pacotes e navegadores diferentes.
