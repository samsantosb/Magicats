# Magicats — Bosque do Sol

Arena de gatos magos para navegador desktop. Three.js, Vite e PeerJS.

## Desenvolvimento

Use Node 22, rode `npm ci` e `npm run dev`. Para validar, rode `npm test` e `npm run build`. A Vercel pode usar o preset Vite, com saída em dist.

## Partidas

Escolha o visual em **Gato deste mago**. O navegador guarda a escolha de cada mago para a próxima partida. Os nove visuais combinam com qualquer classe sem alterar atributos, colisões ou magias. A sala sincroniza os visuais antes do duelo e os preserva na revanche.

Escolha o mago e o modo. Treine com bots ou crie uma sala e compartilhe o código com os outros participantes. Na sala, escolha o mago e a aparência e clique em **Estou pronto**. Trocar a seleção cancela só o seu pronto. O anfitrião também confirma e inicia quando todas as vagas estão preenchidas e prontas. Antes da partida, sair libera a vaga. No 2v2, as posições 1 e 3 enfrentam 2 e 4. A partida acaba com uma equipe sobrevivente ou empate aos 90 segundos.

No placar online, **Revanche** reinicia com os mesmos gatos se todos votarem em até 12 segundos. **Voltar à sala** ou Esc devolve o grupo à seleção imediatamente. Se faltar algum voto, o retorno é automático. A sala mantém código e participantes. Todos precisam confirmar de novo. Se o anfitrião sair, a sala fecha.

## Controles e habilidades

Movimente-se com WASD e mire com o mouse. Tab alterna para o modo MOBA, com Shift + clique direito para andar e S para parar. A preferência fica salva. Segure o clique esquerdo para repetir o ataque básico. Clique direito, Q e E lançam as outras habilidades na mira e interrompem o ataque contínuo. A tecla R ativa a ultimate. Para usar a barra, selecione um ícone e clique na arena. C cancela. Espaço rola.

| Mago | Clique esquerdo | Clique direito | Q | E | R · Ultimate |
| --- | --- | --- | --- | --- | --- |
| Blue | Maré 0.25s | Tsunami 4s | Mergulho 5s | Chuva 7s | Cortejo das carpas 31s |
| Red | Chama 0.25s | Bólido 2s | Impulso 5s | Cortina 6s | Festival das brasas 33s |
| White | Luz 0.2s | Sol 2.4s | Cura 6s | Santuário 8s | Asas da aurora 32s |
| Dark | Sombra 0.3s | Espectro 2.5s | Marca 5s | Vórtice 7s | Eclipse duplo 29s |
| Wind | Rajada 0.25s | Foice 2.5s | Salto 4s | Ciclone 7s | Dança das garças 30s |
| Terra | Malho 0.35s | Muro 4s | Égide 6s | Abalo 7s | Guardião de âmbar 30s |
| Forest | Broto 0.3s | Laço 4s | Raízes 5s | Jardim 7s | Jardim celeste 31s |
| Blood | Garra 0.2s | Presa 3.5s | Caçada 3.5s | Pulso 6s | Lua da caçada 29s |
| Ice | Orbe 0.25s | Leque 2.5s | Cristal 6s | Nevasca 7s | Inverno de vidro 32s |

### Técnicas

- **Blue · Surf** — Mergulhe pela crista do tsunami para ganhar 15 de escudo.
- **Red · Forja** — Atravesse a cortina com o bólido para dobrar seu dano.
- **White · Dueto** — Cura também irradia da esfera solar, mesmo à distância.
- **Dark · Eclipse** — Acerte o feixe até 2 s após a Marca para detoná-la.
- **Wind · Asa livre** — Salte pelo ciclone para recuperar o salto uma vez.
- **Terra · Fortaleza** — Cada malho que acerta sob a égide recompõe 4 de escudo.
- **Forest · Florada** — Ao atingir o jardim, o broto cria uma flor que cura aliados.
- **Blood · Faro** — A presa contra um rival abaixo de meia vida recupera a caçada.
- **Ice · Geada** — Dois orbes em 2 s preparam o leque para congelar o rival.

No FFA, dois rivais a menos de 12 unidades ativam Instinto. Red e Dark recebem 22 pontos de defesa. Terra e Blood recebem 42 e recuperam a habilidade Q em dobro enquanto estiverem cercados.

Marca, Laço e Presa priorizam o oponente sob o cursor e procuram um rival alcançável perto da mira. Cura, Pulso e os escudos partem do próprio gato. Terra e Blood precisam se aproximar para acertar com a básica. Blue e Ice são classes distintas de água e gelo. O bônus de afinidade é de 15%.

Treino livre mantém um espantalho imóvel com HP renovável e mede o dano entre o primeiro e o último acerto (mínimo de um segundo). Os cristais aparecem a cada 19 a 29 segundos após o primeiro e concedem 10 segundos de bônus. Corações restauram até 30 HP. Ambos têm aviso prévio no radar.

O áudio é sintetizado localmente após a primeira interação. O botão de música cria um player do YouTube só para quem informa o link. Reprodução e disponibilidade dependem do vídeo e do navegador.

- O bosque tem raio jogável de 36 unidades. Três santuários dão 5% de dano cada após 2 s de ocupação exclusiva. Uma disputa suspende o bônus. Troncos internos bloqueiam movimento e ataques diretos. As copas ficam translúcidas perto dos gatos. Shift + clique direito também funciona no minimapa. O minimapa mostra todos os jogadores.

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
