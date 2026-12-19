import {
  wallOverlap,
  wallDepth,
  resolveWalls,
  wallShape,
  wallEntry,
  arenaRadius,
  coverFor,
  arenaSize,
  separate,
  steer as route,
  bodyRadius,
  delivery,
  clearDistance,
  directedHit,
  firstContact,
  fanAngles,
  shotTypes,
  shotRadius,
} from "./geometry.js";
import { hybrids, zones, contactZones } from "./patterns.js";
export const elements = [
  "Gelo",
  "Raio",
  "Luz",
  "Fogo",
  "Sombra",
  "Folha",
  "Pedra",
  "Água",
  "Ar",
  "Sangue",
  "Metal",
  "Som",
  "Alquimia",
  "Tempo",
  "Areia",
  "Chi",
];
export const colors = [
  "#70eaff",
  "#f7d458",
  "#fff5ce",
  "#ff784d",
  "#d399ff",
  "#87e686",
  "#c6b5ff",
  "#63baff",
  "#b5ffe5",
  "#ff486a",
  "#a9ddff",
  "#ffb6cf",
  "#9ee865",
  "#62d5ff",
  "#f4be66",
  "#66efcd",
];

export const affinity = [
  7, 3, 2, 4, 8, 6, 5, 9, 0, 10, 11, 1, 12, 13, 14, 15, 10, 15, 2, 2,
];
export const stab = (skin, ids) => (ids.includes(affinity[skin]) ? 1.15 : 1);
export const seasons = [
  ["✿ Primavera", [5, 2], "#ffd6df"],
  ["☀ Verão", [3, 1], "#ffdb7a"],
  ["❧ Outono", [6, 4, 8, 10], "#ffab70"],
  ["❄ Inverno", [0, 7], "#b1ecff"],
];
export const seasonTicks = 1350;
export const seasonAt = (t, opening = 0) =>
  (Math.floor(t / seasonTicks) + opening) % 4;
export const seasonBoost = (season, ids) =>
  seasons[season][1].some((id) => ids.includes(id)) ? 1.12 : 1;
// One source of truth for selection, team formation, bot priorities and combat.
export const builds = [
  {
    role: "Support",
    style: "Marés",
    difficulty: 2,
    plan: "Alinhe o tsunami para curar e empurrar com uma onda. A bolha exige prever o próximo passo do rival.",
    hp: 275,
    def: 12,
    speed: 99,
    power: 101,
    basic: 3,
    rite: 333,
  },
  {
    role: "DPS",
    style: "Incendiário",
    difficulty: 1,
    plan: "As lanças miram sozinhas e resistem a interrupções. Use a barreira para fechar a saída.",
    hp: 251,
    def: 6,
    speed: 102,
    power: 106,
    basic: 1,
    rite: 111,
  },
  {
    role: "Support",
    style: "Curandeiro",
    difficulty: 1,
    plan: "O escudo protege o time sem precisar mirar. Use o raio para curar um aliado e atingir quem está atrás.",
    hp: 269,
    def: 10,
    speed: 100,
    power: 100,
    basic: 1,
    rite: 111,
  },
  {
    role: "DPS",
    style: "Explosão",
    difficulty: 1,
    plan: "Os mísseis perseguem o alvo. Mantenha distância e use o vórtice quando alguém se aproximar.",
    hp: 238,
    def: 7,
    speed: 104,
    power: 80,
    basic: 1,
    rite: 111,
  },
  {
    role: "DPS",
    style: "Flanqueador",
    difficulty: 3,
    plan: "A rajada exige controle fino. Empurre o rival para o tornado e deixe uma rota de fuga.",
    hp: 262,
    def: 8,
    speed: 114,
    power: 110,
    basic: 4,
    rite: 444,
  },
  {
    role: "Tank",
    style: "Guardião",
    difficulty: 3,
    plan: "O bastão bate forte, mas o último golpe demora. Espere a esquiva do rival antes de agarrar.",
    hp: 281,
    def: 16,
    speed: 96,
    power: 88,
    basic: 4,
    rite: 444,
  },
  {
    role: "Support",
    style: "Domínio de área",
    difficulty: 3,
    plan: "Antecipe a luta e plante o bosque. Marque o alvo dos guardiões com M1 ou atravesse o bosque para curar.",
    hp: 267,
    def: 9,
    speed: 103,
    power: 100,
    basic: 1,
    rite: 111,
  },
  {
    role: "DPS",
    style: "Duelista",
    difficulty: 2,
    plan: "As garras curam de perto. Espere o rival rolar antes de teleportar para as costas dele.",
    hp: 267,
    def: 15,
    speed: 114,
    power: 104,
    basic: 1,
    rite: 111,
  },
  {
    role: "Tank",
    style: "Controle",
    difficulty: 1,
    plan: "A bola de gelo desacelera e facilita o próximo acerto. Avance atrás da bola de neve.",
    hp: 278,
    def: 12,
    speed: 96,
    power: 94,
    basic: 1,
    rite: 111,
  },
  {
    role: "Tank",
    style: "Iniciador",
    difficulty: 2,
    plan: "Em duelo, alinhe estocadas para se curar. Salte no grupo e mantenha os rivais no giro por três acertos.",
    hp: 310,
    def: 20,
    speed: 101,
    power: 103,
    basic: 1,
    rite: 111,
  },
  {
    role: "Support",
    style: "DPS musical",
    difficulty: 2,
    plan: "Marque o rival com uma rajada. Toque a giga quando ele estiver longe das árvores.",
    hp: 255,
    def: 9,
    speed: 105,
    power: 88,
    basic: 1,
    rite: 111,
  },
  {
    role: "DPS",
    style: "Artilharia elétrica",
    difficulty: 1,
    plan: "Force a esquiva com Relâmpago. Entre em Sobrecarga e persiga o alvo com o básico.",
    hp: 248,
    def: 7,
    speed: 103,
    power: 94,
    basic: 1,
    rite: 111,
  },
  {
    role: "DPS",
    style: "Químico de emboscada",
    difficulty: 3,
    plan: "Prepare a rajada amarela, desapareça e flanqueie antes de ligar o lança-chamas.",
    hp: 245,
    def: 8,
    speed: 104,
    power: 97,
    basic: 1,
    rite: 111,
  },
  {
    role: "DPS",
    style: "Duelista temporal",
    difficulty: 2,
    plan: "Prenda o rival e cruze três lasers sobre ele. Guarde o salto temporal para fugir.",
    hp: 239,
    def: 7,
    speed: 101,
    power: 94,
    basic: 1,
    rite: 111,
  },
  {
    role: "Tank",
    style: "Controle à distância",
    difficulty: 2,
    plan: "Cerque com a tempestade. Enquanto canaliza o meteoro, seus aliados precisam proteger você.",
    hp: 281,
    def: 14,
    speed: 91,
    power: 100,
    basic: 1,
    rite: 111,
  },
  {
    role: "DPS",
    style: "Monge duelista",
    difficulty: 3,
    plan: "Aproxime-se em esquiva, mantenha o rival no Yin-Yang e use o bastão. Espere o adversário rolar antes de avançar com R.",
    hp: 260,
    def: 12,
    speed: 107,
    power: 98,
    basic: 1,
    rite: 111,
  },
  {
    role: "DPS",
    style: "Ninja de emboscada",
    difficulty: 3,
    plan: "Desgaste com kunais e fogo. Carregue o E sob pressão e solte quando o alvo gastar a esquiva.",
    hp: 244,
    def: 8,
    speed: 108,
    power: 100,
    basic: 1,
    rite: 111,
  },
  {
    role: "DPS",
    style: "Ninja de controle",
    difficulty: 2,
    plan: "Prenda com M2. Use E para afastar ou R para perseguir. As sombras atacam no ar.",
    hp: 254,
    def: 10,
    speed: 106,
    power: 98,
    basic: 1,
    rite: 111,
  },
  {
    role: "DPS",
    style: "Artilheira de ki",
    difficulty: 2,
    plan: "Ative o E, force o desvio com o Big Bang e varra a rota de fuga com o R.",
    hp: 253,
    def: 10,
    speed: 100,
    power: 100,
    basic: 1,
    rite: 111,
  },
  {
    role: "DPS",
    style: "Guardião do sol",
    difficulty: 3,
    plan: "Encurte a carga do M2 com E. Peça cobertura para reunir energia durante 5 s.",
    hp: 260,
    def: 9,
    speed: 102,
    power: 100,
    basic: 1,
    rite: 111,
  },
];
export const allowed = (skin, code) =>
  !!builds[skin] && /^-?[1-4]{1,3}$/.test(code);
export const passives = [
  [
    "Correnteza",
    "Água reduz a velocidade dos rivais. A chuva de marés cura aliados.",
  ],
  ["Brasa viva", "Acertos em alvos em chamas causam +1 de dano."],
  ["Aurora", "O feixe restaura 2 HP por pulso nos aliados."],
  [
    "Pacto lunar",
    "Acertos reduzem a recarga de M2 e E em 0,35 s uma vez por segundo.",
  ],
  ["Patas leves", "Corre 25% mais rápido por 1 s após usar M2 ou E."],
  [
    "Basalto",
    "Cada golpe de bastão que acerta durante a Couraça recompõe 4 de escudo.",
  ],
  [
    "Fotossíntese",
    "Cura 3 HP ao acertar com folha, uma vez por segundo, exceto no feixe solar.",
  ],
  [
    "Sede rubra",
    "Rouba 25% de vida. Garras ganham +3 de dano por 1,5 s após o básico de um aliado de outra classe.",
  ],
  ["Pelagem polar", "Frio e congelamento duram metade do tempo em você."],
  [
    "Fio real",
    "Estocadas que causam dano curam 4 / 4 / 10 HP, uma vez por golpe. A terceira lança por 0,5 s e abre o R.",
  ],
  [
    "Ressonância",
    "Notas do básico reduzem a defesa em 20% por 3 s para todo o time. Novos acertos renovam o efeito.",
  ],
  [
    "Condutor",
    "Acertar o terceiro projétil da sequência reduz em 0,5 s a recarga de Sobrecarga.",
  ],
  [
    "Destilação",
    "O frasco sobre Piche indica a próxima rajada. Azul, vermelho e amarelo se alternam a cada ataque.",
  ],
  ["Ampulheta", "Reserva para 4,8 s de laser. Durante o R, a reserva dobra."],
  [
    "Âncora",
    "Superarmadura no caixão e no meteoro. Duna continua vulnerável a dano.",
  ],
  [
    "Ritmo de bambu",
    "Cada acerto de bastão interrompe brevemente. Os quatro primeiros passos acompanham o rival.",
  ],
  ["Fio rubro", "As kunais causam hitstun e renovam o sangramento."],
  [
    "Lâminas gêmeas",
    "As shurikens renovam o sangramento sem acumular por lâmina.",
  ],
  [
    "Pulso real",
    "A forma dourada acelera as recargas de M1 e M2, inclusive as que já começaram.",
  ],
  [
    "Espírito coletivo",
    "O R começa com 6 s de recarga. Durante a carga, Boku fica imóvel e só a derrota interrompe a esfera.",
  ],
];
export const ninjaRange = 22;
export const routes = [
  [
    "Ressaca",
    "M2 → M1",
    "Acerte o alvo suspenso pela sua bolha para criar uma onda de cura à sua volta.",
  ],
  [
    "Combustão",
    "M1 → M2",
    "Mire num rival em chamas. A quinta lança detona as brasas se três lanças acertarem.",
  ],
  [
    "Prisma",
    "M2 → M1",
    "Sob Aurora, o terceiro pulso que acerta recupera energia e encurta a recarga do Santuário.",
  ],
  [
    "Eclipse",
    "E → M2",
    "Mande as luas pelo vórtice. Elas convergem em um rival dentro dele e explodem mais forte.",
  ],
  [
    "Corrente de ar",
    "M2 → E",
    "Atravesse um dos seus tornados para prolongar a Ventania e recuperar parte da rolagem.",
  ],
  [
    "Quebra-rocha",
    "E → M2 → M1",
    "Agarrar com Couraça ativa deixa o bastão pronto assim que termina a puxada.",
  ],
  [
    "Rebento",
    "E → M1",
    "Marque um rival com Broto para antecipar o próximo disparo do bosque.",
  ],
  [
    "Emboscada",
    "M2 → M1",
    "A primeira garra no alvo do teleporte em até 1,5 s rouba mais vida.",
  ],
  [
    "Cristal",
    "E → M1",
    "O primeiro acerto direto da esfera no alvo fragilizado pela sua bola de neve forma um escudo.",
  ],
  [
    "Perseguição",
    "M1 ×3 → R",
    "Agarre o rival lançado pelo terceiro corte antes de ele tocar o chão.",
  ],
  ["Refrão", "E → R", "Toque enquanto os rivais estão desorientados."],
  ["Curto-circuito", "E → M1", "Dispare durante a sobrecarga."],
  [
    "Mistura explosiva",
    "M1 amarelo → M2",
    "Atordoe antes de arremessar a bomba.",
  ],
  ["Horizonte", "R → E → M1", "Concentre os três lasers no alvo preso."],
  ["Miragem", "E → R", "A tempestade dificulta a saída da área do meteoro."],
  [
    "Rio de jade",
    "M2 → E → M1 ×5",
    "Entre em esquiva e mantenha o alvo no círculo. Use R depois que ele rolar.",
  ],
  ["Emboscada", "R → M2 → E", "Avance com a chama negra já queimando o alvo."],
  [
    "Redemoinho",
    "M2 → E",
    "Carregue o golpe enquanto a lâmina mantém o rival preso.",
  ],
  [
    "Coroa solar",
    "E → M2 → R",
    "Abra espaço com a explosão e guie o raio com o cursor.",
  ],
  [
    "Maré celeste",
    "E → M2 → M1",
    "Segure M2 e acompanhe o adversário com a mira.",
  ],
];
export const techniques = [
  [
    "Maré alta",
    "Alinhe o tsunami para curar um aliado e empurrar o rival com a mesma onda.",
  ],
  [
    "Forja",
    "A primeira bola de fogo que atravessa sua barreira ganha 50% de dano.",
  ],
  [
    "Dueto",
    "Atravesse um aliado com o feixe para curar e atingir o rival atrás dele.",
  ],
  [
    "Eclipse",
    "Use o Vórtice para reunir inimigos e faça três luas caírem sobre eles.",
  ],
  [
    "Asa livre",
    "Atravesse o alvo durante a ventania e empurre-o contra os tornados.",
  ],
  [
    "Fortaleza",
    "Cada golpe sob a couraça recompõe 4 de escudo até o máximo inicial.",
  ],
  [
    "Florada",
    "Broto marca o alvo dos guardiões e cria uma flor curativa ao cruzar o bosque.",
  ],
  ["Faro", "Use M2 para atacar pelas costas, depois encadeie as garras."],
  [
    "Geada",
    "Quebre a defesa com a bola de neve. Três pulsos da mesma Nevasca congelam por 1,5 s.",
  ],
  [
    "Contra-ataque",
    "Entre com o Salto Heroico. Segure M2 para girar ou use três cortes e R para isolar um rival.",
  ],
  [
    "Contratempo",
    "Use a dança para desorientar perseguidores e corra tocando.",
  ],
  ["Trovoada", "Cegue com R e pressione com E e M1."],
  ["Pavio curto", "Use a poção amarela para garantir a bomba."],
  ["Ponteiros", "Use M2 para mudar o ângulo dos lasers."],
  [
    "Oásis",
    "M2 → E → M1. Cruze a tempestade com a onda para acelerar o próximo Caixão.",
  ],
  [
    "Passo do tigre",
    "Espere a rolagem do rival antes de usar o R. A investida segue em linha reta.",
  ],
  [
    "Raio veloz",
    "Solte E para perseguir um rival visível em até 22 m com superarmadura.",
  ],
  [
    "Expulsão",
    "Segure E e solte para disparar o combo. O último impacto arremessa.",
  ],
  ["Ascensão", "E aumenta o movimento em 25% e o dano em 18% por 7 s."],
  ["Ascensão", "E reduz a preparação do M2 de 0,7 para 0,35 s."],
];
export const charms = [
  ["Rubi", "Dano direto +30%", "#ff6959"],
  ["Safira", "Recarga −30%", "#56dbff"],
  ["Âmbar", "Alcance e área +25%", "#ffe46c"],
  ["Coração", "Cura 30 HP", "#ff6283"],
  ["Jade", "Movimento +25%", "#5affb0"],
  ["Ametista", "Dano recebido −30%", "#db93ff"],
  ["Pérola", "Regenera 4 HP/s", "#fff9d6"],
  ["Lua cheia", "Todas as habilidades prontas", "#fff4ab"],
  ["Fagulha", "Habilidades prontas", "#9bfff4"],
];
export function practice(skin) {
  const s = start(0, [skin, 0]);
  s.practice = true;
  s.shrines = [];
  Object.assign(s.cats[0], { x: -5, y: 0 });
  Object.assign(s.cats[1], {
    x: 2,
    y: 0,
    dummy: true,
    hp: 100,
    max: 100,
    def: 0,
  });
  return s;
}
// Scoring and the impact cue use actual HP lost, after shields and resistance.
// The simulation owns these counters so corrections cannot double count.
function impact(t, kind, amount, source, spell) {
  if (kind === "damage") {
    const heavy =
      !!spell &&
      (amount >= 18 ||
        spell.finisher ||
        spell.swing === chainSize(source.skin));
    // Copy on write: older rollback snapshots must keep the previous list.
    t.numbers = [
      ...(t.numbers || []).filter((n) => t.tick - n.tick < 90).slice(-23),
      {
        tick: t.tick,
        amount,
        seq: t.hits,
        source: source?.seat,
        periodic: !spell,
        micro: spell?.type === "thor",
        heavy: !!heavy,
      },
    ];
    // Bleed and weather ticks still score without restarting the contact pose.
    if (!spell) return;
    t.impactKind =
      spell.type === "thor"
        ? "shock"
        : spell.line
          ? "beam"
          : spell.type === "sword" || (source.skin === 9 && source.whirl)
            ? "slash"
            : spell.type === "claw"
              ? "claw"
              : source.skin === 5
                ? "stone"
                : "magic";
    t.impactSkin = source.skin;
    t.impactSource = source.seat;
    t.impactHeavy = !!heavy;
    t.impactSwing = spell.swing || 1;
    t.impactDamage = amount;
    t.impactAt = t.tick;
    t.impactX = t.x;
    t.impactY = t.y;
    t.impactAngle =
      spell.dx || spell.dy
        ? Math.atan2(spell.dx || 0, spell.dy || 0)
        : Math.atan2(t.x - source.x, t.y - source.y);
    t.impactColor = source ? colors[affinity[source.skin]] : "#ffc580";
  } else {
    t.blockAngle = Math.atan2(source.x - t.x, source.y - t.y);
    t.blockAt = t.tick;
    t.blockKind = kind;
    t.blockSource = source.seat;
    t.blockAmount = amount;
  }
}
function hurt(t, damage, source, spell) {
  if (t.buff === 5) damage = Math.max(1, Math.round(damage * 0.7));
  const dealt = t.dummy ? damage : Math.min(t.hp, damage);
  t.hp = Math.max(0, t.hp - dealt);
  if (dealt && !t.hp && !t.dummy) {
    if (t.spirit) t.spirit = 0;
    t.fellAt = t.tick;
    t.killer = source?.team !== t.team ? source?.seat : undefined;
    if (t.killer != null) {
      source.kills = (source.kills || 0) + 1;
      source.killAt = t.tick;
    }
  }
  if (t.armor) {
    t.armor = Math.max(0, t.armor - dealt);
    if (!t.armor) {
      t.max = builds[t.skin].hp;
      t.hp = Math.min(t.max, t.hp);
      t.shatter = 28;
    }
  }
  if (t.dummy && t.hp === 0) {
    t.hp = t.max;
    signal(t, "HP reiniciado");
  }
  t.taken += dealt;
  if (dealt) {
    impact(t, "damage", dealt, source, spell);
    if (source && source.team !== t.team) {
      source.dealt += dealt;
      source.damageSince ??= t.tick;
    }
  }
  t.lastDamage = dealt;
  t.hits++;
  t.hit = 8;
  return dealt;
}
export const closeAt = (s) => (s.mode === 4 ? 4500 : 3600);
export const endAtTick = (s) => (s.mode === 4 ? 7200 : 5400);
function steer(s, c, dx, dy, cats, effects, team) {
  return route(c, dx, dy, cats, effects, team, coverFor(s));
}
export function safeRadius(s) {
  const size = arenaSize(s);
  return s.practice
    ? size
    : Math.max(
        2,
        size -
          ((size - 2) * Math.max(0, s.t - closeAt(s))) /
            (endAtTick(s) - closeAt(s) - 60),
      );
}
function spawn(s) {
  if (!s.practice && s.t === 1800)
    s.items.push({ kind: 7, x: 0, y: 0, ready: 2100, expires: 3300 });
  if (!s.practice && s.t >= closeAt(s))
    s.items = s.items.filter((d) => Math.hypot(d.x, d.y) < safeRadius(s));

  s.items = s.items.filter((d) => d.expires > s.t);
  if (s.t === s.nextHeart) {
    const a = ((s.seed % 360) * Math.PI) / 180;
    s.items.push({
      x: (s.mode === 4 ? 23 : 8) * Math.cos(a),
      y: (s.mode === 4 ? 23 : 8) * Math.sin(a),
      kind: 3,
      ready: s.t + 90,
      expires: s.t + 690,
    });
    s.nextHeart += 1020 + (s.seed % 670);
  }
  if (s.t !== s.nextDrop) return;
  // The roll is part of the rollback snapshot, shared by every peer.
  const roll = () => (s.seed = (s.seed * 16807) % 2147483647) / 2147483647;
  const a = roll() * Math.PI * 2,
    d = s.mode === 4 ? 14 + roll() * 25 : 6 + roll() * 7;
  s.items.push({
    x: Math.cos(a) * d,
    y: Math.sin(a) * d,
    kind: [0, 1, 2, 4, 5, 6][Math.floor(roll() * 6)],
    ready: s.t + 120,
    expires: s.t + 660,
  });
  for (const tree of coverFor(s)) separate(s.items.at(-1), tree, 1.4);
  s.nextDrop += 1140 + Math.floor(roll() * 600);
}
function collect(s, c) {
  if (c.buff === 6 && c.buffTime % 60 === 0) restore(c, 4);
  if (c.buffTime && !--c.buffTime) c.buff = -1;
  for (const drop of [...s.items]) {
    if (s.t < drop.ready || Math.hypot(c.x - drop.x, c.y - drop.y) > 1.15)
      continue;
    if (drop.kind === 7 || drop.kind === 8) {
      if (drop.kind === 7) c.ultimate = 0;
      if (!c.fixed) c.cd = 0;
      else c.chain = 0;
      for (const slot of c.slots) {
        slot.uses = [];
        slot.lock = 0;
      }
      if (drop.kind === 7) c.moon = 120;
      else {
        c.reaction = "Fagulha";
        c.reactionTime = 40;
      }
    } else if (drop.kind === 3) {
      if (c.hp === c.max) continue;
      restore(c, 30);
    } else {
      c.buff = drop.kind;
      c.buffTime = 600;
    }
    c.pickups++;
    s.items.splice(s.items.indexOf(drop), 1);
    effect(s, c, { color: charms[drop.kind][2] }, "heal", 1.8, 24);
  }
}
export const classes = [
  ["Blue", "#398ac6", "#99cbea", [0, 1, 7, 6]],
  ["Red", "#bf4939", "#fc9953", [3, 1, 7, 8]],
  ["White", "#f6e7c8", "#fffbef", [2, 0, 7, 6]],
  ["Dark", "#654793", "#51456b", [4, 1, 3, 0]],
  ["Wind", "#398669", "#edb77c", [5, 2, 7, 8]],
  ["Terra", "#ac693e", "#dab983", [5, 3, 7, 6]],
  ["Forest", "#277462", "#ffd9b5", [5, 2, 6, 7]],
  ["Blood", "#a41e4b", "#46334b", [9, 1, 3, 8]],
  ["Ice", "#64bfd5", "#e4f6ff", [0, 1, 7, 6]],
  ["Metal", "#506b93", "#76899f", [10, 1, 7, 6]],
  ["Bard", "#237d79", "#f2d4b0", [11, 5, 7, 6]],
  ["Thunder", "#684ba8", "#efb658", [1, 3, 7, 8]],
  ["Alchemist", "#468454", "#45434d", [12, 3, 5, 7]],
  ["Chrono", "#32519a", "#bed4f6", [13, 2, 1, 8]],
  ["Sand", "#b96438", "#db994b", [14, 6, 3, 8]],
  ["Monge", "#126358", "#a57848", [15, 8, 6, 2]],
  ["Saruske", "#353451", "#201d2d", [10, 3, 1, 4]],
  ["Batuto", "#13758c", "#f5b461", [15, 8, 1, 7]],
  ["Benedita", "#304392", "#302d42", [2, 0, 7, 6]],
  ["Boku", "#d85629", "#cf8348", [2, 0, 7, 6]],
];
// Preserve stable kit IDs (especially Sand at 14) when retiring a fighter.
export const playable = Object.freeze(
  [...classes.keys()].filter((id) => id !== 13),
);
export const isPlayable = (id) => playable.includes(id);
export const validRoster = (ids) =>
  Array.isArray(ids) &&
  ids.length > 0 &&
  ids.length <= 6 &&
  Array.from(ids).every(isPlayable);
export const modes = ["1v1", "FFA · 3", "FFA · 4", "2v2", "3v3"];
export const count = (m) => [2, 3, 4, 4, 6][m];
export const teamMode = (m) => m === 3 || m === 4;
export const teamRoles = ["Tank", "DPS", "Support"];
// Draw once before the simulation starts. Replays only consume the resulting IDs.
export function botRoster(mode, skin, random = Math.random) {
  return Array.from({ length: count(mode) }, (_, i) =>
    i === 0 ? skin : playable[Math.floor(random() * playable.length)],
  );
}
// Alternating seats keep team identity stable across rematches.
function formation(skins, i) {
  const sign = i % 2 ? 1 : -1;
  const side = skins
    .map((skin, seat) => ({ seat, rank: teamRoles.indexOf(builds[skin].role) }))
    .filter((b) => b.seat % 2 === i % 2)
    .sort((a, b) => a.rank - b.rank);
  const rank = side.findIndex((b) => b.seat === i);
  return { x: sign * [23, 28, 30][rank], y: sign * [0, 6, -6][rank] };
}
export const idle = [0, 0, 0, 0, 0];
export const radius = arenaRadius;
export const captureTicks = 120,
  shrineRadius = 4.7;
const might = 1,
  bastion = 2,
  tempo = 4,
  spring = 8;
export const sanctuaries = [
  {
    x: 0,
    y: -25.25,
    bit: might,
    icon: "⚔",
    label: "+10% dano",
    color: "#ffb07b",
  },
  {
    x: -21.55,
    y: 7.3,
    bit: bastion,
    icon: "⬟",
    label: "+8 defesa",
    color: "#8edaff",
  },
  {
    x: 21.2,
    y: 7.3,
    bit: tempo,
    icon: "↻",
    label: "+20% recarga M2/E",
    color: "#d8b4ff",
  },
  { x: 0, y: 23, bit: spring, icon: "✚", label: "+2 HP/s", color: "#a4ffb5" },
];
const cityShrines = [
  [0, -39],
  [-31, 16],
  [31, 16],
  [0, 39],
].map(([x, y], i) => ({ ...sanctuaries[i], x, y }));
function capture(s) {
  for (const a of s.shrines) {
    const teams = new Set(
      s.cats
        .filter((c) => c.hp && Math.hypot(c.x - a.x, c.y - a.y) <= shrineRadius)
        .map((c) => c.team),
    );
    a.contested = teams.size > 1;
    if (a.contested) continue;
    const [team] = teams;
    if (team === undefined || team === a.owner) {
      a.progress = Math.max(0, a.progress - 2);
      continue;
    }
    if (a.challenger !== team) {
      a.challenger = team;
      a.progress = 0;
    }
    if (++a.progress >= captureTicks) {
      a.owner = team;
      a.progress = 0;
    }
  }
  for (const c of s.cats) {
    c.boons = 0;
    for (const a of s.shrines)
      if (!a.contested && a.owner === c.team) c.boons |= a.bit;
    if (c.boons & spring) {
      if (++c.springTicks === 60) {
        restore(c, 2);
        c.springTicks = 0;
      }
    } else c.springTicks = 0;
  }
}

const opposite = { 0: 3, 3: 0, 2: 4, 4: 2 };
export function combine(skin, queue, key) {
  if (!/^[1-4]$/.test(key) || !allowed(skin, key)) return queue;
  const ids = classes[skin][3];
  const cancel = [...queue].findLastIndex(
    (k) => ids[k - 1] === opposite[ids[key - 1]],
  );
  if (cancel >= 0) return queue.slice(0, cancel) + queue.slice(cancel + 1);
  return queue.length < 3 ? queue + key : queue;
}
export function start(mode, skins, opening = 0) {
  return {
    t: 0,
    mode,
    opening,
    items: [],
    shrines: (mode === 4 ? cityShrines : sanctuaries).map(({ x, y, bit }) => ({
      x,
      y,
      bit,
      owner: -1,
      challenger: -1,
      progress: 0,
      contested: false,
    })),
    nextHeart: 480,
    nextDrop: 720,
    seed: skins.reduce((a, b) => a * 7 + b + 1, mode + 17),
    shots: [],
    effects: [],
    cats: skins.map((skin, i) => {
      const a = (Math.PI * 2 * i) / skins.length + Math.PI;
      return {
        skin,
        seat: i,
        x: 13 * Math.cos(a),
        y: 13 * Math.sin(a),
        ...(mode === 4 ? formation(skins, i) : {}),
        team: teamMode(mode) ? i % 2 : i,
        allyHealing: 0,
        selfHealing: 0,
        blocked: 0,
        slots: Array.from({ length: 4 }, () => ({ uses: [], lock: 0 })),
        ultimate: 0,
        pickups: 0,
        form: 0,
        armor: 0,
        weather: 0,
        stormDrag: false,
        scorched: false,
        hp: builds[skin].hp,
        max: builds[skin].hp,
        def: builds[skin].def,
        haste: 0,
        dodge: 0,
        rollCD: 0,
        rolling: 0,
        taken: 0,
        dealt: 0,
        absorbed: 0,
        hits: 0,
        buff: -1,
        buffTime: 0,
        proc: 0,
        cd: 0,
        slow: 0,
        confuse: 0,
        clarity: 0,
        boons: 0,
        springTicks: 0,
        hit: 0,
        wet: 0,
        freeze: 0,
        burn: 0,
        ward: 0,
        guard: 0,
        resist: [],
        angle: Math.atan2(-Math.cos(a), -Math.sin(a)),
      };
    }),
  };
}
export const areas = [
  ...Object.values(hybrids).map(([type]) => type),
  "copse",
  "blizzard",
  "carmine",
  "storm",
  "sun",
  "meteor",
  "void",
  "garden",
  "crag",
  "rain",
  "cyclone",
  "sphere",
];
export function aim(x, y, ax, ay, scale = 1, s) {
  const angle = Math.atan2(ax, ay),
    d = Math.min(17.5 * scale, Math.hypot(ax, ay));
  x += Math.sin(angle) * d;
  y += Math.cos(angle) * d;
  const k = Math.max(1, Math.hypot(x, y) / arenaSize(s));
  return { x: x / k, y: y / k };
}
export const damagePercent = (skin) =>
  skin === 9
    ? 80
    : skin === 10
      ? 95
      : skin === 11
        ? 85 * 1.05
        : skin === 13
          ? 60
          : 100;
const meteorDamage = (skin) =>
  (slamDamage * 0.8 * builds[5].power) / builds[skin].power;
const slamDamage = 82 * 1.1,
  jigDamage = 82 * 0.8,
  jigNotes = 18;
export const thorStart = 36,
  thorGap = 5,
  thorHits = 16;
export const jigBeat = 10;
export const ultimates = [
  [
    "Chuva de monção",
    31,
    "Por 7 s cura o time em 4 HP/s, desacelera rivais e fortalece água, raio e gelo em 25%.",
    "#82ebff",
    420,
  ],
  [
    "Chuva de meteoros",
    33,
    "Seis ondas de meteoros perseguem todos os rivais por 4 s. Impactos atordoam por 0,33 s.",
    "#ff9948",
    240,
  ],
  [
    "Asas da aurora",
    32,
    "Forma angelical por 4 s. Renova as próprias habilidades, reduz suas recargas e reforça as curas. Aliados recarregam M2 e E 50% mais rápido.",
    "#ffea96",
    240,
  ],
  [
    "Asas do abismo",
    29,
    "Por 4 s, mísseis a cada 0,15 s, luas a cada 0,9 s, +10% de dano e recargas aceleradas.",
    "#eb83ff",
    240,
  ],
  [
    "Tempestade de raios",
    30,
    "Seis ondas de raios miram os rivais por 4 s. Cada impacto atordoa por 0,25 s.",
    "#aaffce",
    240,
  ],
  [
    "Queda da Montanha",
    30,
    "Agarra um rival em até 5,64 m, salta e o arremessa ao chão. Superarmadura durante o salto.",
    "#ffbe61",
    0,
  ],
  [
    "Tempestade de cerejeiras",
    31,
    "Por 7 s as cerejeiras florescem no mapa. Pétalas ferem rivais e curam aliados a cada segundo. M1 e plantas recarregam 33% mais rápido. Alcance das plantas sobe de 9 para 13 m.",
    "#ffabc9",
    420,
  ],
  [
    "Frenesi carmesim",
    29,
    "Persegue um rival em até 13 m em qualquer direção. Gruda nele e drena vida com sete garradas em 1,2 s. Esquiva ou cobertura quebra a perseguição.",
    "#ff5472",
    96,
  ],
  [
    "Nevasca",
    32,
    "Tempestade de 10 m de raio na mira por 5 s. Cada terceiro pulso acertado congela por 1,5 s.",
    "#bdf7ff",
    300,
  ],
  [
    "Constelação Real",
    32,
    "Agarra o rival mais perto da mira em até 5,64 m e desfere cinco cortes aéreos com superarmadura. Pode continuar o terceiro M1.",
    "#ffda91",
    0,
  ],
  [
    "Giga dos salgueiros",
    31,
    "18 notas perseguem um rival por 3 s, mesmo durante a esquiva. Árvores e barreiras absorvem as notas.",
    "#ffceaa",
    jigNotes * jigBeat,
  ],
  [
    "Ira de Thor",
    32,
    "Após 0,6 s, 16 descargas em 6 m renovam lentidão e cegueira. Role para fora da tempestade.",
    "#ffde67",
    thorStart + thorGap * thorHits,
  ],
  [
    "Fogo alquímico",
    32,
    "Por 3 s, mire um cone de chamas químicas. Queima e envenena. Atordoamento interrompe o jato. Role para cancelar.",
    "#bbff69",
    180,
  ],
  [
    "Três futuros",
    33,
    "Por 8 s, dois ecos disparam com você. Cada eco causa metade do dano do laser original. Só o original de auréola dourada recebe dano. Reabastece e dobra a reserva.",
    "#86ecff",
    480,
  ],
  [
    "Sol do deserto",
    34,
    "Arma em 0,55 s e aguarda até 2 s. Prende Duna e os inimigos na área por 1,63 s. Duna ganha superarmadura. A explosão atinge todos os inimigos em 4,5 m, inclusive quem entrar depois.",
    "#ffcd87",
    0,
  ],
  [
    "Dez voltas do céu",
    34,
    "Avance até 12 m rumo ao rival mais perto do cursor. Ao alcançar, erga-o e acerte dez golpes entre sombras no ar. Superarmadura, mas ambos recebem dano. Encerra a esquiva.",
    "#ffe39c",
    0,
  ],
  [
    "Amaterasu",
    32,
    "Chama negra teleguiada. O dano de um Sol do deserto em oito pulsos de meio segundo. Não pode ser purificada.",
    "#cc80ff",
    0,
  ],
  [
    "Rendan das sombras",
    32,
    "Avance até 12 m, lance o rival ao ar e ataque com quatro sombras. Finalize com um chute descendente.",
    "#66eaff",
    0,
  ],
  [
    "Final Flash",
    33,
    "Guie um raio de 44 m por 3 s com o cursor. Atravessa inimigos e obstáculos. Superarmadura durante o preparo e o disparo.",
    "#ffdc62",
    0,
  ],
  [
    "Genki Dama",
    36,
    "Mire uma área de 19 m de raio. Reúna energia por 5 s com superarmadura. A carga continua enquanto Boku estiver vivo. Impacto de 1,5× a queda do Bento.",
    "#56eaff",
    0,
  ],
];
// 1 point of special recovery removes one second from a 37 s baseline.
export const specialScore = (skin) => 37 - ultimates[skin][1];
export const specialTypes = [
  "monsoon",
  "solstice",
  "angel",
  "demon",
  "gale",
  "colossus",
  "bloom",
  "crimson",
  "winter",
  "constellation",
  "jig",
  "thor",
  "chemical",
  "timelord",
  "sandMeteor",
  "skyStaff",
  "blackSun",
  "shadowRush",
  "finalFlash",
  "genki",
];
export const rollCode = 30,
  rollDistance = 10.5,
  airDistance = 7.5,
  rollTicks = 15,
  rollCooldown = 126;
export const meleeCode = 20,
  meleeReach = 4.7,
  meleeHalfAngle = 1.1;
export const reachFor = (skin) =>
  skin === 5 || skin === 9 ? 5.64 : meleeReach;
export const coreFor = (skin) => (skin === 5 || skin === 9 ? 4.56 : 3.8);
export const transformed = (c) => !!c.form && (c.skin === 2 || c.skin === 3);
export const grabFrames = 51;
export const superArmor = (c) =>
  !!(
    c.hp &&
    (c.spirit ||
      c.ninjaCharge ||
      c.ninjaDash ||
      c.palmArmor ||
      c.kiBeam ||
      c.rushing ||
      c.sandCast ||
      c.hookAt ||
      c.grabbing != null ||
      (c.fixed &&
        (c.skin === 5 || c.skin === 9) &&
        c.windup > 0 &&
        c.windup <= 4) ||
      ((c.skin === 1 || c.skin === 8 || c.skin === 11) && c.channelEnd))
  );
export const castState = (c) =>
  superArmor(c)
    ? "Superarmadura"
    : c.sandHold
      ? "Soterrado"
      : c.captive != null
        ? "Agarrado"
        : c.channelEnd || c.windup
          ? "Interrompível"
          : "";
function resistControl(c) {
  c.stun = c.freeze = c.push = c.lift = c.snare = c.confuse = 0;
}
export const hookReach = 7,
  hookDamage = 24,
  hookDelay = 18,
  hookPull = 12,
  hookThrow = 17;
export const throwPhase = (age) =>
  Math.max(0, Math.min(1, (age - hookPull) / hookThrow));
export const grabbable = (t) =>
  !!t?.hp && !t.sandHold && !superArmor(t) && t.captive == null && !t.lift;

export function canPursue(c, t) {
  return (
    c.skin === 9 &&
    t.hp &&
    t.uppercut &&
    t.lift &&
    t.launchOwner === c.seat &&
    !superArmor(t) &&
    t.captive == null
  );
}
function startGrab(s, c, ax, ay, hook = false) {
  let target,
    best = Infinity;
  for (const t of s.cats) {
    if (
      ([15, 17].includes(c.skin) && t.seat !== c.staffTarget) ||
      !canMark(s, c, t, hook ? hookReach : reachFor(5)) ||
      !(canPursue(c, t) || (grabbable(t) && !(c.skin === 9 && c.cd))) ||
      (hook && t.seat !== c.hookTarget)
    )
      continue;
    const score = Math.hypot(t.x - c.x - ax, t.y - c.y - ay);
    if (score < best) {
      best = score;
      target = t;
    }
  }
  if (!target) return false;
  const t = target;
  const aerial = [9, 15, 17].includes(c.skin);
  const linked = canPursue(c, t);
  if (c.skin === 9 && c.cd && !linked) return false;
  if (linked) c.routeAt = s.t;
  const lift = linked ? liftHeight(t.lift, false, true) : 0;
  if (t.channelEnd) interruptLances(t);
  t.windup = t.casting = 0;
  if (t.skin === 7) t.hunt = t.form = t.frenzy = 0;
  c.angle = Math.atan2(t.x - c.x, t.y - c.y);
  c.grabbing = t.seat;
  t.captive = c.seat;
  for (const cat of [c, t]) {
    cat.tethered = hook;
    cat.aerial = aerial;
    cat.staffAir = c.skin === 15;
    cat.shadowAir = c.skin === 17;
    cat.launchLift = lift;
    cat.uppercut = false;
    if (cat.whirl) cat.whirl = 0;
    cat.grabStart = s.t;
    cat.glide = 0;
    cat.pouncing = false;
    resistControl(cat);
  }
  c.grabX = c.x;
  c.grabY = c.y;
  c.grabDX = t.x - c.x;
  c.grabDY = t.y - c.y;
  if (aerial) {
    c.airLink = 0;
    c.airHits = 0;
    signal(
      c,
      c.shadowAir
        ? "Rendan das sombras"
        : c.staffAir
          ? "Dez voltas do céu"
          : linked
            ? "Perseguição"
            : "Constelação Real",
    );
    return true;
  }
  if (hook) {
    // Keep the throw on the near side if the landing behind Bento is blocked.
    c.throwBack = clearDistance(s, c, c.angle + Math.PI, 2.6) >= 2.6;
    if (c.cuirassUntil >= s.t && c.guard) {
      c.slots[0].lock = 0;
      flourishHit(s, c, t);
    }
    return true;
  }
  effect(s, c, { color: "#ffd889", ids: [6] }, "crush", reachFor(5), 14);
  s.effects.at(-1).swing = 1;
  return true;
}
// Move the caster along the clear approach and carry the target vertically.
// Both seats are locked before any landing is resolved.
function grips(s) {
  for (const c of s.cats) {
    if (c.grabbing == null) continue;
    const t = s.cats[c.grabbing],
      age = s.t - c.grabStart;
    if (c.hp && t.hp) {
      const d = Math.hypot(c.grabDX, c.grabDY);
      if (c.tethered) {
        const phase = throwPhase(age);
        const length = Math.max(0.001, d);
        const close = Math.min(1.65, length);
        const dist =
          age < hookPull
            ? length +
              (close - length) * Math.sin(((age / hookPull) * Math.PI) / 2)
            : c.throwBack
              ? close + ((2 + close) * (Math.cos(phase * Math.PI) - 1)) / 2
              : close * Math.cos(phase * Math.PI) ** 2;
        t.x = c.grabX + (dist * c.grabDX) / length;
        t.y = c.grabY + (dist * c.grabDY) / length;
        for (const tree of coverFor(s)) separate(t, tree);
        resolveWalls(s, t);
        if (phase < 1) continue;
        const impact = {
          type: "crush",
          damage: hookDamage,
          ids: [6],
          color: "#ffce79",
        };
        hit(c, t, impact);
        stunTarget(t, 21);
        effect(s, t, impact, "tremorArt", 3.1, 22);
        c.slamAt = s.t;
        signal(t, "Tombo de Granito");
      } else {
        const k =
          Math.min(1, age / 10) * Math.max(0, 1 - 1.32 / Math.max(d, 0.01));
        c.x = c.grabX + k * c.grabDX;
        c.y = c.grabY + k * c.grabDY;
        t.x = c.grabX + c.grabDX;
        t.y = c.grabY + c.grabDY;
        for (const tree of coverFor(s)) separate(c, tree);
        resolveWalls(s, c);
        resolveWalls(s, t);
        if (c.aerial) {
          const cuts = c.shadowAir
            ? shadowCuts
            : c.staffAir
              ? staffCuts
              : skyCuts;
          const index = cuts.indexOf(age);
          if (index >= 0) {
            const damage = c.shadowAir
              ? [9, 9, 9, 9, 9, 22][index]
              : c.staffAir
                ? index === 9
                  ? 13
                  : 6
                : [10, 10, 11, 11, 20][index];
            hit(c, t, {
              type: c.shadowAir
                ? "shadowKick"
                : c.staffAir
                  ? "skyStaff"
                  : "sword",
              ids: [c.shadowAir || c.staffAir ? 15 : 10],
              damage,
              swing: (index % 2) + 1,
              finisher: index === cuts.length - 1,
            });
            c.airHits = index + 1;
            c.airCutAt = s.t;
          }
          if (age < cuts.at(-1) + 14 && t.hp) continue;
        } else {
          if (age < grabFrames) continue;
          const slam = {
            type: "crush",
            ids: [6],
            damage: slamDamage,
            slam: true,
            color: "#ffc461",
          };
          hit(c, t, slam);
          stunTarget(t, 36);
          effect(s, t, slam, "tremorArt", 5, 31);
          c.slamAt = s.t;
          signal(t, "Queda da Montanha");
        }
      }
    }
    c.grabbing = t.captive = null;
    if (c.shadowAir && t.hp && age >= shadowCuts.at(-1)) {
      stunTarget(t, 20);
      effect(s, t, { ids: [15], color: "#70faff" }, "tremorArt", 5, 22);
      c.slamAt = s.t;
    }
    c.shadowAir = t.shadowAir = false;
    c.staffAir = t.staffAir = false;
    c.aerial = t.aerial = false;
    c.cd = c.recovery = c.tethered ? 9 : 24;
    c.recoil = c.tethered ? 6 : 14;
    t.tethered = c.tethered = false;
  }
}
export function grabHeight(c, sub = 0) {
  if (c.sandHold) return sandHeight(c, sub);
  if (c.grabbing == null && c.captive == null) return 0;
  const age = c.tick + sub - c.grabStart;
  if (c.aerial) {
    const victim = c.captive != null;
    const rise = Math.min(
      1,
      Math.max(0, (age - (victim ? 0 : 6)) / (victim ? 14 : 12)),
    );
    const fall = Math.min(
      1,
      Math.max(
        0,
        (age -
          (c.shadowAir ? shadowCuts : c.staffAir ? staffCuts : skyCuts).at(
            -1,
          )) /
          14,
      ),
    );
    const h = c.shadowAir ? (victim ? 5.8 : 5.1) : victim ? 4.2 : 3.45;
    return (
      (victim ? c.launchLift * (1 - rise) : 0) +
      (h + 0.14 * Math.sin(age * 0.67)) *
        Math.sin((rise * Math.PI) / 2) *
        (1 - fall * fall)
    );
  }
  if (c.tethered)
    return c.captive != null
      ? age < hookPull
        ? 0.68 * Math.sin((Math.PI * age) / hookPull)
        : 2.85 * Math.sin(Math.PI * throwPhase(age))
      : 0;
  const f = Math.min(1, Math.max(0, (age - 10) / (grabFrames - 10)));
  return (
    // Mountain Drop: spring up, hang for the turn, then accelerate down.
    10.6 * (f < 0.57 ? 1 - (1 - f / 0.57) ** 2 : 1 - ((f - 0.57) / 0.43) ** 3) +
    (c.captive != null
      ? 1.65 * Math.min(1, age / 10, Math.max(0, (1 - f) * 5))
      : 0)
  );
}
export const energyMax = (c) => (c.skin === 13 ? (c.form ? 576 : 288) : 180);
export const potionColors = ["#4dbeff", "#ff5262", "#ffd352"];
export const potionLabels = ["Recarga", "Vulnerabilidade", "Atordoamento"];
export function echoPoint(s, c, side) {
  const a = c.angle + side * 1.94;
  return leapPoint(c, Math.sin(a) * 2.55, Math.cos(a) * 2.55, s);
}
function addMagic(s, c, p, type, at, size, life, more = {}) {
  effect(s, at, p, type, size, life);
  return Object.assign(s.effects.at(-1), {
    owner: c.seat,
    team: c.team,
    extra: true,
    sky: p.code === skyCode,
    damage: p.damage,
    ...more,
  });
}
function flask(s, c, e) {
  const speed = missileSpeed(c, { type: "flask" });
  s.shots.push({
    i: c.seat,
    x: c.x,
    y: c.y,
    dx: speed * Math.sin(e.angle),
    dy: speed * Math.cos(e.angle),
    remaining: 72,
    life: Math.ceil(72 / speed),
    ids: [12],
    damage: 5,
    type: "flask",
    basic: true,
    color: e.color,
    brew: e.brew,
    born: s.t,
    volley: e.volley,
    size: 0.55,
  });
}
function mixHit(s, c, t, p) {
  effect(s, t, p, "splash", 1.3, 15);
  const key = "mixture" + c.seat;
  if (t[key] === p.volley) return;
  t[key] = p.volley;
  if (!p.brew) {
    t.delay = 180;
    signal(t, "Recarga +25%");
  } else if (p.brew === 1) {
    t.exposed = 180;
    t.exposedBy = c.seat;
    signal(t, "Dano +20%");
  } else if (!superArmor(t)) {
    stunTarget(t, 36);
    signal(t, "Atordoado");
  }
}
function castExtra(s, c, p, ax, ay) {
  const at = aim(c.x, c.y, ax, ay, 1, s);
  switch (p.type) {
    case "flask": {
      const brew = c.potion || 0;
      c.potion = (brew + 1) % 3;
      const e = addMagic(s, c, p, "volley", c, 1, 14, {
        brew,
        color: potionColors[brew],
        volley: s.t,
      });
      flask(s, c, e);
      break;
    }
    case "bomb":
      addMagic(s, c, p, "bomb", at, 4, 49, { fromX: c.x, fromY: c.y });
      break;
    case "elixir":
      c.hidden = 180;
      addMagic(s, c, p, "elixir", c, 1.65, 19);
      break;
    case "warp": {
      const k = Math.max(1, Math.hypot(ax, ay) / 14);
      const dest = leapPoint(c, ax / k, ay / k, s);
      effect(s, c, p, "portal", 1.6, 21);
      c.x = dest.x;
      c.y = dest.y;
      c.glide = 0;
      c.blinkAt = s.t;
      effect(s, c, p, "portal", 1.6, 21);
      break;
    }
    case "cage":
      addMagic(s, c, p, "cage", at, 3.75, 25);
      break;
    case "coffin":
      c.sandCast = 65;
      addMagic(s, c, p, "coffin", at, 3.7, 66);
      break;
    case "sandstorm":
      addMagic(s, c, p, "sandstorm", at, 5.2, 241);
      break;
  }
}
function zoneTargets(s, e) {
  const d = (t) => Math.hypot(t.x - e.x, t.y - e.y);
  return s.cats
    .filter(
      (t) =>
        t.hp && !t.dodge && t.team !== e.team && d(t) <= e.size + bodyRadius,
    )
    .sort((a, b) => d(a) - d(b));
}
function captureSand(c, t, e) {
  t.sandOwner = c.seat;
  t.sandSpan = e.type === "coffin" ? 40 : 98;
  t.sandHold = t.sandSpan;
  t.push = t.glide = t.windup = 0;
  t.pouncing = false;
  e.victims = (e.victims || 0) | (1 << t.seat);
}
export const sandHeight = (c, sub = 0) =>
  c.sandHold
    ? Math.min(1, (c.sandSpan - c.sandHold + sub) / 15, c.sandHold / 6) * 2.3
    : 0;
function releaseSand(s, c, e, land) {
  const meteor = e.type === "sandMeteor";
  const held = s.cats.filter(
    (t) => e.victims & (1 << t.seat) && t.sandOwner === e.owner,
  );
  for (const t of held) {
    t.sandHold = 0;
    t.sandOwner = null;
  }
  if (land) {
    // Resolve the blast against the painted circle at impact, independently of the lock.
    const targets = meteor ? zoneTargets(s, e) : held.filter((t) => t.hp);
    for (const t of targets) {
      hit(c, t, {
        type: "sandBurst",
        ids: [14],
        slam: true,
        damage: meteor ? meteorDamage(14) : 23,
      });
      if (!meteor) effect(s, t, e, "sandBurst", 3.1, 29);
    }
    if (meteor) effect(s, e, e, "sandBurst", e.size, 29);
    if (meteor || targets.length) c.slamAt = s.t;
  }
  if (e.lockAt || e.type === "coffin") c.sandCast = 0;
  e.life = 1;
}
function extraTick(s, e) {
  const age = e.total - e.life,
    c = s.cats[e.owner];
  if (e.type === "cinderPath") {
    if (age % 3 === 0)
      for (const t of zoneTargets(s, e)) {
        if (t.burn || t.wet || t.freeze || t.guard || t.mistUntil > s.t)
          continue;
        const dx = t.x - e.x,
          dy = t.y - e.y,
          d = Math.hypot(dx, dy);
        if (clearDistance(s, e, Math.atan2(dx, dy), d) < d) continue;
        t.burn = 46;
        t.burnOwner = e.owner;
      }
    return;
  }
  if (e.type === "spiritFall") {
    if (e.life === 1) {
      for (const t of zoneTargets(s, e))
        hit(c, t, {
          ids: [6],
          type: "spiritBlast",
          slam: true,
          damage:
            (1.5 * slamDamage * builds[5].power * stab(5, [6])) /
            builds[19].power,
        });
      addMagic(s, c, e, "spiritBloom", e, e.size, 43);
      c.slamAt = s.t;
    }
    return;
  }
  if (e.type === "bladeVolley") {
    if (
      c.hp &&
      age % 5 === 0 &&
      !c.stun &&
      !c.freeze &&
      !c.rolling &&
      c.captive == null &&
      !c.sandHold
    )
      volleyShot(
        s,
        c,
        { ...arenaSpell(c.skin, 1), goldVolley: e.goldVolley },
        e.angle,
      );
    return;
  }
  if (e.type === "blackBurn") {
    const victim = s.cats[e.target];
    if (!victim.hp) {
      e.life = 1;
      return;
    }
    if (age % 30 === 0) {
      const beat = age / 30;
      hurt(
        victim,
        Math.round((e.damage * beat) / 8) -
          Math.round((e.damage * (beat - 1)) / 8),
        c,
      );
    }
    return;
  }
  if (e.type === "bladeSpin" || e.type === "palmSpin") {
    const victim = s.cats[e.target];
    if (!victim.hp) {
      if (e.type === "palmSpin") c.palmArmor = 0;
      e.life = 1;
      return;
    }
    e.x = victim.x;
    e.y = victim.y;
    if (age % 7 === 0) spinBeat(s, c, e, age / 7);
    return;
  }
  if (e.type === "volley") {
    if (
      c.hp &&
      !c.stun &&
      !c.freeze &&
      !c.lift &&
      !c.sandHold &&
      c.captive == null &&
      (age === 6 || age === 12)
    )
      flask(s, c, e);
    return;
  }
  if (e.type === "bomb" && age === 30) {
    for (const t of zoneTargets(s, e)) {
      const n = t.hits;
      hit(c, t, e);
      if (t.hits > n) {
        displace(e, t, 12, 3.65);
        if (
          !e.rebate &&
          t.exposed &&
          t.exposedBy === c.seat &&
          c.slots[2].lock
        ) {
          e.rebate = true;
          c.slots[2].lock = Math.max(0, c.slots[2].lock - 120);
          signal(c, "Elixir −2 s");
        }
      }
    }
    c.bombAt = s.t;
  }
  if (e.type === "cage" && age === 24) {
    const t = zoneTargets(s, e).find((t) => grabbable(t) && !t.sandHold);
    if (t) {
      t.cage = 132;
      c.cageAt = s.t;
      t.snare = Math.max(133, t.snare || 0);
      t.glide = 0;
      signal(t, "Prisão do Tempo");
    }
  }
  if (e.type === "sandstorm" && age % 6 === 0)
    for (const t of zoneTargets(s, e)) {
      if (age % 30 === 6) hit(c, t, e);
      if (!superArmor(t)) {
        t.slow = Math.max(t.slow, 36);
        t.blind = Math.max(t.blind || 0, 33);
      }
    }
  if (e.type !== "coffin" && e.type !== "sandMeteor") return;
  const big = e.type === "sandMeteor";
  if (!c.hp && (!big || !e.lockAt || s.t - e.lockAt < 76)) {
    releaseSand(s, c, e, false);
    return;
  }
  if (!e.lockAt) {
    if (big ? age < 33 : age !== 25) return;
    if (
      big &&
      (c.stun ||
        c.freeze ||
        c.lift ||
        c.captive != null ||
        c.dodge ||
        c.sandHold ||
        c.sandCast)
    )
      return;
    for (const t of zoneTargets(s, e)) {
      if (!grabbable(t)) continue;
      captureSand(c, t, e);
      e.lockAt = s.t;
    }
    if (big && e.lockAt) {
      c.sandCast = 98;
      c.glide = c.push = 0;
      c.pouncing = false;
      c.angle = Math.atan2(e.x - c.x, e.y - c.y);
      e.life = 100;
      e.total = age + 100;
      e.fromX = c.x;
      e.fromY = c.y;
    }
    if (!big && !e.lockAt) {
      c.sandCast = 0;
      e.life = 1;
    }
  }
  if (!e.lockAt) return;
  if (!big && !s.cats.some((t) => t.hp && e.victims & (1 << t.seat)))
    return releaseSand(s, c, e, false);
  if (s.t - e.lockAt >= (big ? 98 : 40)) releaseSand(s, c, e, true);
}
// Only explicit stuns break the chemical channel. Ordinary impact frames
// still limit movement and aiming, and forced holds temporarily stop output.
function stunTarget(t, frames) {
  t.stun = Math.max(frames, t.stun || 0);
  if (t.skin === 12 && t.form) {
    t.form = 0;
    signal(t, "Interrompido");
  }
}
export const spraying = (c) =>
  c.skin === 12 &&
  c.hp &&
  c.form &&
  !c.freeze &&
  !c.lift &&
  !c.sandHold &&
  c.captive == null &&
  !c.rolling;
function spray(s, c) {
  if (!c.form || c.skin !== 12) return;
  if (c.rolling) c.form = 0;
  if (!spraying(c) || c.form % 12) return;
  for (const t of s.cats) {
    const dx = t.x - c.x,
      dy = t.y - c.y,
      d = Math.hypot(dx, dy);
    if (
      !t.hp ||
      t.team === c.team ||
      d > 11 + bodyRadius ||
      dx * Math.sin(c.angle) + dy * Math.cos(c.angle) < d * 0.83 ||
      !canMarkArea(s, c, t, d)
    )
      continue;
    const n = t.hits;
    hit(c, t, { ids: [12], damage: 5, type: "chemical" });
    if (t.hits !== n) {
      if (!t.poison) t.venomTick = 30;
      t.poison = 120;
      t.poisoner = c.seat;
      if (!t.burn || t.burn < 60) {
        t.burn = 90;
        t.burnOwner = c.seat;
      }
    }
  }
}
function canMarkArea(s, c, t, d) {
  return clearDistance(s, c, Math.atan2(t.x - c.x, t.y - c.y), d) + 0.001 >= d;
}

export const yinRange = 4,
  staffRange = 12;
export const staffCuts = Array.from({ length: 10 }, (_, i) => 16 + i * 9);
// Visual feints around the opponent. Never move the vulnerable ground hitbox.
export function staffPass(c, target, age) {
  const phase = (age - staffCuts[0]) / 9;
  const strength = Math.min(
    1,
    Math.max(0, (age - 10) / 5),
    Math.max(0, (staffCuts.at(-1) + 7 - age) / 5),
  );
  const sweep = Math.tanh(2.25 * Math.sin(Math.PI * phase));
  const x = (target.x - c.x + 2.18 * sweep) * strength;
  const z = (target.y - c.y) * strength;
  const h =
    (0.68 + 1.32 * sweep * Math.cos((Math.PI * phase) / 2 - 0.8)) * strength;
  return { x, z, h, sweep };
}
function yinPulse(s, c) {
  let drained = 0;
  for (const t of s.cats) {
    if (!t.hp || c.team === t.team || t.dodge) continue;
    const d = Math.hypot(t.x - c.x, t.y - c.y);
    if (d > yinRange + bodyRadius || !canMarkArea(s, c, t, d)) continue;
    if (t.yinNext?.[c.seat] > s.t) continue;
    t.yinNext = { ...t.yinNext, [c.seat]: s.t + 60 };
    const before = t.taken;
    hit(c, t, { type: "yin", ids: [15], damage: 6 });
    if (t.taken === before) continue;
    drained += t.taken - before;
    if (!superArmor(t)) t.slow = Math.max(t.slow, 60);
  }
  if (drained) {
    const amount = drained + (c.yinCarry || 0);
    restore(c, Math.floor(amount / 2), c);
    c.yinCarry = amount % 2;
  }
}
function beginStaffRush(s, c, ax, ay) {
  if (c.snare || c.push || c.dodge) return false;
  let best = Infinity,
    target;
  for (const t of s.cats) {
    if (!grabbable(t) || !canMark(s, c, t, staffRange)) continue;
    const score = Math.hypot(t.x - c.x - ax, t.y - c.y - ay);
    if (score < best) {
      best = score;
      target = t;
    }
  }
  if (!target) return false;
  c.chain = 0;
  c.mistUntil = 0;
  c.glide = 0;
  c.pouncing = false;
  c.staffTarget = target.seat;
  c.staffLeft =
    c.skin === 17 ? staffRange : Math.hypot(target.x - c.x, target.y - c.y);
  c.angle = Math.atan2(target.x - c.x, target.y - c.y);
  c.rushing = true;
  return true;
}
function staffRush(s, c) {
  if (c.skin === 17) {
    const mark = s.cats[c.staffTarget];
    if (mark?.hp) c.angle = Math.atan2(mark.x - c.x, mark.y - c.y);
  }
  const step = Math.min(0.88, Math.max(0, c.staffLeft - 0.95));
  const path = clearDistance(s, c, c.angle, step);
  c.x += Math.sin(c.angle) * path;
  c.y += Math.cos(c.angle) * path;
  c.staffLeft -= step;
  const t = s.cats[c.staffTarget];
  if (
    canMark(s, c, t, 1.65) &&
    grabbable(t) &&
    startGrab(s, c, t.x - c.x, t.y - c.y)
  ) {
    c.rushing = false;
    return;
  }
  if (c.staffLeft <= 0.951 || path < step) {
    c.rushing = false;
    c.missAt = s.t;
    c.cd = c.recovery = 20;
    signal(c, "Errou");
  }
}
function special(s, c, i, ax, ay) {
  if (c.fixed) {
    const id = c.skin;
    if ([1, 4, 8].includes(id)) {
      const ice = id === 8,
        center = ice ? aim(c.x, c.y, ax, ay, 1, s) : c;
      effect(
        s,
        center,
        { color: colors[affinity[id]], ids: [affinity[id]] },
        ice ? "whiteout" : "starfall",
        ice ? 10 : arenaSize(s),
        ice ? 300 : 240,
      );
      const field = s.effects.at(-1);
      field.owner = i;
      field.angle = c.angle;
      if (!ice) meteorWave(s, field, 0);
    }
  }
  const [, seconds, , color, duration] = ultimates[c.skin];
  c.skill = 4;
  c.ultimate = seconds * 60;
  c.form = duration;
  if (c.fixed && c.skin === 18) startKiBeam(c, true);
  if (c.fixed && c.skin === 19) {
    const point = aim(c.x, c.y, ax, ay, 1, s);
    c.spirit = 300;
    c.spiritX = point.x;
    c.spiritY = point.y;
    c.glide = c.push = 0;
  }
  if (c.skin === 12) {
    c.hidden = 0;
    c.angle = Math.atan2(ax, ay);
  }
  if (c.skin === 13) {
    c.energy = energyMax(c);
    c.exhausted = false;
  }
  if (c.skin === 14)
    addMagic(
      s,
      c,
      { ids: [14], color },
      "sandMeteor",
      aim(c.x, c.y, ax, ay, 1, s),
      4.5,
      154,
    );

  if (c.fixed && (c.skin === 10 || c.skin === 11)) {
    const bard = c.skin === 10;
    effect(
      s,
      bard ? c : aim(c.x, c.y, ax, ay, 1, s),
      { ids: [affinity[c.skin]], color },
      specialTypes[c.skin],
      bard ? 1 : 6,
      duration,
    );
    Object.assign(s.effects.at(-1), {
      owner: i,
      target: bard
        ? snowballTarget(s, c, { x: c.x + ax, y: c.y + ay })?.seat
        : undefined,
    });
  }
  if (c.skin === 9) c.chain = 0;
  c.castTick = s.t;
  c.casting = 19;
  c.glow = color;
  c.action = specialTypes[c.skin];
  if (c.skin === 5 && c.fixed) {
    c.chain = 0;
    c.slots[0].lock = 0;
  } else if (c.skin === 5) {
    c.armor = 65;
    c.hp += 65;
    c.max += 65;
    c.cd = 0;
  }
  if (transformed(c)) {
    c.chain = 0;
    c.cd = 0;
    for (const slot of c.slots) {
      slot.lock = 0;
      slot.uses = [];
    }
  }
  if (c.skin === 7 && c.fixed) {
    c.hunt = 20;
    c.huntTarget = -1;
    let best = Infinity;
    for (const t of s.cats) {
      const dx = t.x - c.x,
        dy = t.y - c.y;
      if (!canMark(s, c, t, 13) || t.captive != null) continue;
      const score = Math.hypot(dx - ax, dy - ay);
      if (score < best) {
        best = score;
        c.huntTarget = t.seat;
      }
    }
    if (c.huntTarget >= 0) {
      const target = s.cats[c.huntTarget];
      c.angle = Math.atan2(target.x - c.x, target.y - c.y);
    }
    c.prey = -1;
    c.vx = (Math.sin(c.angle) * 11) / 16;
    c.vy = (Math.cos(c.angle) * 11) / 16;
  } else if (c.skin === 7) {
    c.haste = duration;
    c.slots[2].lock = 0;
  }
  if (!c.fixed && c.skin === 8) {
    c.guard = 30;
    c.ward = duration;
    c.resist = [0, 7];
    c.wardColor = color;
    frostPulse(s, c, true);
  }
  if (!c.fixed && c.skin === 6) c.beamAngle = c.angle;
}
function frostPulse(s, c, first) {
  const ice = { ids: [0], damage: first ? 14 : 5, color: colors[0] };
  effect(s, c, ice, "nova", 5, 30);
  for (const t of s.cats) {
    const dx = t.x - c.x,
      dy = t.y - c.y,
      d = Math.hypot(dx, dy);
    if (
      t.team === c.team ||
      !t.hp ||
      t.dodge ||
      d > 5 ||
      clearDistance(s, c, Math.atan2(dx, dy), d) < d
    )
      continue;
    hit(c, t, ice);
    if (first) t.freeze = t.skin === 8 ? 24 : 48;
  }
}
// FFA only. Protection against two nearby attackers persists for two seconds.
const instinctDefense = {
  1: { 0: 18, 1: 4, 2: 15, 3: 46, 5: 42, 7: 54, 8: 18 },
  2: { 0: 23, 1: 3, 2: 10, 3: 49, 5: 23, 7: 31, 8: 19 },
};
// Snapshot global modifiers once per tick. Multiple copies do not stack.
function climate(s) {
  let mask = 0;
  for (const c of s.cats) {
    if (c.form && !--c.form && c.skin === 3)
      c.slots[0].uses = c.slots[0].uses.slice(-(heatLimit - 1));
    if (!c.hp) c.form = 0;
    if (c.skin === 13 && !c.form && c.energy > 288) c.energy = 288;
    if (c.form && (!c.fixed || c.skin === 0) && [0, 1, 4].includes(c.skin))
      mask |= 1 << c.skin;
  }
  for (const c of s.cats) {
    c.blessed =
      c.fixed &&
      s.cats.some(
        (a) => a !== c && a.team === c.team && a.skin === 2 && a.form,
      );
    c.season = seasonAt(s.t, s.opening);
    // In teams, adverse weather only comes from opposing mages.
    const hostile = c.fixed
      ? s.cats.reduce(
          (m, r) =>
            r.team !== c.team && r.form && r.skin === 0 ? m | (1 << r.skin) : m,
          0,
        )
      : mask;
    c.weather = mask;
    c.stormDrag = !!(hostile & 16) && c.skin !== 4;
    c.scorched = !!(hostile & 2) && !(c.skin === 1 && c.form);
    c.drizzle = !!(hostile & 1) && (c.fixed || !(c.skin === 0 && c.form));
    // Frontliners can close a gap when two independent opponents surround them.
    if (
      c.fixed &&
      (s.mode === 1 || s.mode === 2) &&
      instinctDefense[s.mode][c.skin]
    ) {
      const crowded =
        s.cats.filter(
          (t) =>
            t.hp && t.team !== c.team && Math.hypot(t.x - c.x, t.y - c.y) < 12,
        ).length >= 2;
      c.instinctTicks = crowded ? 120 : Math.max(0, (c.instinctTicks || 0) - 1);
      c.instinct = c.instinctTicks ? instinctDefense[s.mode][c.skin] : 0;
      if (c.instinct && [5, 7].includes(c.skin) && c.slots[2].lock)
        c.slots[2].lock--;
    }
    if (!c.hp) continue;
    if (!c.fixed && c.skin === 8 && c.form && c.form % 60 === 0)
      frostPulse(s, c, false);
    if (c.drizzle) c.slow = Math.max(c.slow, 2);
    if (c.fixed && mask & 1) {
      const rain = s.cats.find(
        (a) => a.team === c.team && a.skin === 0 && a.form % 60 === 59,
      );
      if (rain) restore(c, 4, rain);
    } else if (c.skin === 0 && c.form && c.form % 60 === 59) restore(c, 6);
    if (c.scorched) {
      c.burn = Math.max(c.burn, 3);
      if (s.t % 30 === 0) {
        hurt(
          c,
          c.fixed ? 2 : 3,
          s.cats.find((b) => b.skin === 1 && b.form && b.team !== c.team),
        );
        c.tint = "#ff8041";
      }
    }
  }
}
function natureBeam(s, c, ax, ay) {
  const desired = ax || ay ? Math.atan2(ax, ay) : c.beamAngle;
  const delta = desired - c.beamAngle;
  c.beamAngle += Math.max(
    -0.09,
    Math.min(0.09, Math.atan2(Math.sin(delta), Math.cos(delta))),
  );
  c.angle = c.beamAngle;
  if (c.form > 216 || c.form % 16 !== 0) return;
  const dx = Math.sin(c.angle),
    dy = Math.cos(c.angle);
  for (const t of s.cats) {
    const x = t.x - c.x,
      y = t.y - c.y;
    if (x * dx + y * dy >= 0 && Math.abs(x * dy - y * dx) <= 1.35)
      hit(c, t, { ids: c.fixed ? [5] : [5, 2], damage: 4, beam: true });
  }
}
// A committed approach. Aim is sampled once and the strike checks contact
// only on landing, so a sidestep, roll or interruption can beat it.
export const pounceRange = [
  0, 0, 0, 0, 0, 9, 0, 11.5, 0, 10, 0, 0, 0, 0, 0, 8.5, 0, 0, 0, 0,
];
function findPounce(s, c, ax, ay) {
  const reach = pounceRange[c.skin];
  if (
    !reach ||
    c.pounceCD ||
    c.glide ||
    c.dodge ||
    c.snare ||
    c.push ||
    !(ax || ay)
  )
    return false;
  let best = Infinity,
    angle,
    distance;
  for (const t of s.cats) {
    if (!t.hp || t.team === c.team || t.dodge) continue;
    const x = t.x - c.x,
      y = t.y - c.y,
      d = Math.hypot(x, y);
    if (d > reach || x * ax + y * ay < 0.94 * d * Math.hypot(ax, ay)) continue;
    const score = Math.hypot(x - ax, y - ay);
    if (score >= best || !canMark(s, c, t, reach)) continue;
    if (
      s.effects.some(
        (w) => w.type === "wall" && wallEntry(w, c, x, y, bodyRadius) <= 1,
      )
    )
      continue;
    best = score;
    angle = Math.atan2(x, y);
    distance = d;
  }
  if (!distance || distance <= reachFor(c.skin)) return false;
  return { angle, distance };
}
export function canAutoClaw(s, c, ax, ay) {
  if (c.skin !== 7 || c.form || !(ax || ay)) return false;
  const facing = Math.cos(meleeHalfAngle) * Math.hypot(ax, ay);
  for (const t of s.cats) {
    const x = t.x - c.x,
      y = t.y - c.y,
      d = Math.hypot(x, y);
    if (d > meleeReach || x * ax + y * ay < d * facing) continue;
    if (canMark(s, c, t, meleeReach) && !intercept(s, c.team, c, x, y))
      return true;
  }
  return !!findPounce(s, c, ax, ay);
}
function pounce(s, c, i, ax, ay) {
  if ((c.skin === 9 || c.skin === 15) && c.chain === chainSize(c.skin) - 1)
    return false;
  const jump = findPounce(s, c, ax, ay);
  if (!jump) return false;
  const { angle, distance } = jump;
  c.angle = angle;
  c.pouncing = true;
  c.pounceCD = c.skin === 5 ? 240 : 180;
  c.glide = c.cd = c.recovery = 10;
  c.glideX = (Math.sin(angle) * (distance - 1.85)) / c.glide;
  c.glideY = (Math.cos(angle) * (distance - 1.85)) / c.glide;
  signal(c, "Bote");
  effect(
    s,
    c,
    { color: classes[c.skin][1], ids: [affinity[c.skin]] },
    "dash",
    2,
    12,
  );
  s.effects.at(-1).owner = i;
  return true;
}
function crush(s, c) {
  c.action = "crush";
  c.castTick = s.t;
  c.casting = 19;
  c.cd = 44;
  c.glow = "#ffae49";
  effect(s, c, { color: c.glow }, "crush", reachFor(c.skin), 24);
  const dx = Math.sin(c.angle),
    dy = Math.cos(c.angle);
  for (const t of s.cats) {
    const x = t.x - c.x,
      y = t.y - c.y,
      d = Math.hypot(x, y);
    if (
      d <= reachFor(c.skin) &&
      x * dx + y * dy >= Math.cos(meleeHalfAngle) * d &&
      clearDistance(s, c, Math.atan2(x, y), d) >= d
    )
      hit(c, t, {
        ids: [6],
        basic: !!c.fixed,
        damage: c.fixed ? (d > coreFor(c.skin) ? 16 : 26) : 50,
      });
  }
}

function restore(t, amount, source) {
  // Carry fractions between small healing pulses without floating-point drift.
  if (t.duelSupport && source === t && t.hp && t.hp < t.max && amount > 0) {
    const units = amount * 88 + (t.healRemainder ?? 50);
    t.healRemainder = units % 100;
    amount = Math.floor(units / 100);
  }
  const healed = Math.min(t.max - t.hp, amount);
  if (healed <= 0 || !t.hp) return;
  // Map pickups and innate drains have no separate caster.
  if (!source || source === t) t.selfHealing += healed;
  else if (source.team === t.team) source.allyHealing += healed;
  t.hp += healed;
  t.healAmount = healed;
  t.healTime = 24;
}

// Alternate two buds. Commit the direction before firing so a sidestep works.
export function budPosition(e, side) {
  return { x: e.x + side * e.size * 0.46, y: e.y };
}
function tendGrove(s, e, owner, age) {
  if (!owner.hp) {
    e.life = 1;
    return;
  }
  if (age % 60 === 18) {
    for (const ally of s.cats)
      if (
        ally !== owner &&
        ally.team === owner.team &&
        Math.hypot(ally.x - e.x, ally.y - e.y) <= e.size
      )
        restore(ally, 8, owner);
  }
  // Keep the 12-frame tell even when the storm starts mid-reload.
  // Three units per tick normally, four under cherry blossoms.
  if (age < 22) return;
  if (e.fireAge == null) {
    if (e.reload > 0) {
      e.reload -= owner.form ? 4 : 3;
      if (e.reload > 0) return;
    }
    e.aimAge = age;
    e.fireAge = age + 12;
    e.budRange = owner.form ? 13 : 9;
    e.side = e.side === -1 ? 1 : -1;
    const from = budPosition(e, e.side);
    let best = Infinity;
    e.aim = null;
    for (const t of s.cats) {
      if (!t.hp || t.team === owner.team || t.dodge) continue;
      const dx = t.x - from.x,
        dy = t.y - from.y,
        d = Math.hypot(dx, dy),
        a = Math.atan2(dx, dy);
      const score =
        d - (owner.markUntil > s.t && owner.budMark === t.seat ? 20 : 0);
      if (d > e.budRange || score >= best || clearDistance(s, from, a, d) < d)
        continue;
      best = score;
      e.aim = a;
      e.focus = t.seat;
    }
    return;
  }
  if (age < e.fireAge) return;
  e.fireAge = null;
  e.reload = e.quickBud ? 12 : 72;
  e.quickBud = false;
  if (e.aim == null) return;
  s.shots.push({
    ...budPosition(e, e.side),
    i: e.owner,
    born: s.t,
    ids: [5],
    type: "thorn",
    clashRank: clashRank.basic,
    color: "#a7ed68",
    petals: true,
    damage: 5,
    dx: 0.45 * Math.sin(e.aim),
    dy: 0.45 * Math.cos(e.aim),
    remaining: e.budRange,
    life: Math.ceil(e.budRange / 0.45),
  });
  e.aim = null;
}
function pulse(s, e) {
  const age = e.total - e.life,
    owner = s.cats[e.owner];
  if (e.type === "copse") {
    tendGrove(s, e, owner, age);
    if (age > 42 || !owner.hp) return;
  }
  if (e.type === "sphere" && !e.anchored) {
    e.x += e.dx;
    e.y += e.dy;
    if (stopMissile(s, owner, e) || Math.hypot(e.x, e.y) > arenaSize(s) + 1) {
      e.life = 1;
      return;
    }
  }
  if (e.anchorTick && age >= e.anchorTick) {
    if (!e.anchored) {
      e.anchored = true;
      e.dx = e.dy = 0;
      e.life = 61;
      e.total = age + e.life;
    }
    if ((age - e.anchorTick) % 30 !== 0) return;
  }
  if (e.type !== "sphere" && e.type !== "void" && age % 24 !== 18) return;
  const patches = contactZones(e, age);
  for (const t of s.cats) {
    if (!t.hp) continue;
    const dx = e.x - t.x,
      dy = e.y - t.y,
      d = Math.hypot(dx, dy);
    if (!patches.some((z) => Math.hypot(z.x - t.x, z.y - t.y) <= z.size))
      continue;
    if (t.team === owner.team) {
      if (
        e.type === "sphere" &&
        e.ids.includes(2) &&
        (e.anchored || e.life % 12 === 0)
      )
        restore(t, e.anchored ? 4 : 6, owner);

      if (e.type !== "sphere" && age % 24 === 18) {
        if (owner.fixed && e.type === "sun") {
          t.blessing = 181;
          if (owner.form) restore(t, 4, owner);
        } else if (e.ids.includes(2)) {
          restore(t, e.sky ? 4 : 5 + (owner.skin === 2 ? 4 : 0), owner);
          t.confuse = 0;
        }
        if (e.ids.includes(7)) {
          t.burn = 0;
          if (owner.fixed && owner.skin === 0) restore(t, 5, owner);
        }
        if (owner.fixed && owner.skin === 6 && e.type === "garden")
          restore(t, 3, owner);
      }
      continue;
    }
    if (
      !superArmor(t) &&
      !t.dummy &&
      !t.dodge &&
      e.type === "void" &&
      d > 0.25
    ) {
      t.x += (dx * 0.064) / d;
      t.y += (dy * 0.064) / d;
    }
    if (e.type === "sphere") {
      if (intercept(s, owner.team, e, -dx, -dy)) continue;
      if (!e.lastPulse) e.lastPulse = {};
      const id = s.cats.indexOf(t);
      if (e.lastPulse[id] === undefined || s.t - e.lastPulse[id] >= 12) {
        hit(owner, t, { ids: e.ids, damage: e.anchored ? 6 : 8 });
        e.lastPulse[id] = s.t;
      }
      continue;
    }
    if (age % 24 !== 18) continue;
    if (e.type === "cyclone" && !t.dummy && !t.dodge) {
      t.push = 8;
      t.vx = -dx * 0.12;
      t.vy = -dy * 0.12;
    }
    if (e.type === "crag" && !t.dodge) t.slow = 36;
    hit(owner, t, {
      ids: e.ids,
      damage:
        {
          carmine: 8,
          storm: 8,
          crag: 7,
          cyclone: 6,
          meteor: e.sky ? 7 : 10,
          sun: 5,
          garden: 7,
          copse: 5,
          void: owner.fixed ? 4 : 6,
          rain: 5,
          blizzard: 7,
        }[e.type] ?? 9,
    });
    if (e.type === "garden" && !t.dodge) t.freeze = 7;
  }
}

// The repeated ingredient determines delivery. Exact three-way recipes override it.
const doubles = [
  ["shards", "Leque de agulhas"],
  ["chain", "Arco em cadeia"],
  ["sphere", "Sol peregrino"],
  ["fireball", "Bola de fogo"],
  ["sphere", "Esfera espectral"],
  ["root", "Fruto espinhoso"],
  ["wall", "Bastião"],
  ["cone", "Onda de maré"],
  ["gust", "Vendaval"],
  ["sphere", "Lua rubra"],
  ["shards", "Estilhaços de prata"],
  ["shards", "Acorde"],
];

const fields = [
  ["blizzard", "Nevasca lunar"],
  ["storm", "Tempestade elétrica"],
  ["sun", "Santuário solar"],
  ["meteor", "Chuva de cometas"],
  ["void", "Buraco negro"],
  ["garden", "Jardim de espinhos"],
  ["crag", "Terremoto"],
  ["rain", "Chuva de marés"],
  ["cyclone", "Ciclone"],
  ["void", "Poço rubro"],
  ["crag", "Chuva de aço"],
  ["sun", "Roda encantada"],
];
const reactions = {
  "01": ["bolt", "Raio glacial"],
  "02": ["beam", "Aurora gelada"],
  "04": ["beam", "Frio espectral"],
  "06": ["wall", "Muralha de gelo"],
  "07": ["shards", "Estilhaços"],
  13: ["bolt", "Plasma"],
  14: ["bolt", "Raio sombrio"],
  16: ["wall", "Muralha elétrica"],
  17: ["bolt", "Descarga"],
  18: ["gust", "Vendaval elétrico"],
  25: ["root", "Brotos de luz"],
  26: ["wall", "Muralha solar"],
  27: ["beam", "Fonte de luz"],
  28: ["gust", "Brisa vital"],
  34: ["beam", "Fogo espectral"],
  35: ["root", "Sementes de brasa"],
  36: ["wall", "Muralha de magma"],
  37: ["steam", "Vapor"],
  38: ["gust", "Sopro de fogo"],
  46: ["wall", "Muralha sombria"],
  47: ["beam", "Maré sombria"],
  56: ["wall", "Muralha de raízes"],
  57: ["root", "Raízes da maré"],
  58: ["gust", "Rajada de folhas"],
  67: ["wall", "Muralha de lama"],
  78: ["gust", "Rajada de chuva"],
};
const marks = [
  "Agulha boreal",
  "Fagulha real",
  "Lança da aurora",
  "Corvo astral",
  "Andorinha",
  "Semente de lava",
  "Beija-flor",
  "Presa",
  "Geada",
  "Estrela de aço",
  "Trinado",
  "Relâmpago",
];
export function canMark(s, c, t, range) {
  if (!t?.hp || t.hidden || t.team === c.team || t.dodge) return false;
  const x = t.x - c.x,
    y = t.y - c.y,
    d = Math.hypot(x, y);
  return (
    d <= range * (c.buff === 2 ? 1.25 : 1) &&
    clearDistance(s, c, Math.atan2(x, y), d) >= d
  );
}
// An unqueued stone attack and an explicit 4 share the same heat slot.
// The wire code preserves the distinction during rollback.
const stoneCode = 40;
export const primaryCode = (skin) =>
  skin === 5 ? stoneCode : builds[skin].basic;
// Each row is a fixed loadout. Codes select existing spell physics and art,
// never a sequence of keys. The network only accepts the equipped moves.
export const kits = [
  [
    [
      3,
      "Tsunami",
      0.8,
      7,
      "Onda longa que empurra, molha e cura aliados em 4 HP.",
    ],
    [
      23,
      "Bolha",
      6,
      7,
      "Suspende rivais por 1,5 s após um aviso de 0,6 s. Raio de 4,5 m.",
    ],
    [
      -3,
      "Fonte",
      8,
      7,
      "Cria uma fonte aos seus pés por 4 s. Cura o time em 4 HP por pulso.",
    ],
  ],
  [
    [
      1,
      "Bola de fogo",
      0.7,
      3,
      "Explode em 3,2 m e queima por 1,5 s. Alvos secundários recebem 70% do dano base.",
    ],
    [
      11,
      "Lanças de fogo",
      7,
      3,
      "Cinco lanças após 0,75 s. Dano e controle não interrompem a conjuração. Role para cancelar.",
    ],
    [
      111,
      "Barreira de fogo",
      8.5,
      3,
      "Repele, queima e absorve 45 de dano mágico por até 3 s.",
    ],
  ],
  [
    [
      1,
      "Luz",
      0.2,
      2,
      "Segure para curar aliados e ferir inimigos. Solte para recuperar energia.",
    ],
    [
      11,
      "Aurora",
      7.5,
      2,
      "Por 4 s, concede 16 de escudo e 3 HP/s a você, 7 de escudo e 2 HP/s aos aliados.",
    ],
    [
      -1,
      "Santuário",
      8,
      2,
      "O anjo fere inimigos e dá +15 de defesa aos aliados por 3 s.",
    ],
  ],
  [
    [
      1,
      "Míssil sombrio",
      0.35,
      4,
      "Dispara no rival visível mais próximo da mira. Segure para repetir. Esquivas quebram a perseguição.",
    ],
    [
      11,
      "Luas negras",
      5.5,
      4,
      "Dispara três luas em linha. Rivais na explosão recebem 70% do dano base se não forem o alvo direto.",
    ],
    [12, "Vórtice", 7, 4, "Atrai rivais e causa dano em quatro pulsos."],
  ],
  [
    [
      4,
      "Lâmina de ar",
      0.75,
      8,
      "Lança uma lâmina de vento que persegue um rival visível. Rolagem desfaz o disparo.",
    ],
    [
      14,
      "Tornados",
      5,
      8,
      "Três tornados avançam em leque. Ao causar dano, levantam o alvo girando por 1 s.",
    ],
    [
      -4,
      "Ventania",
      7,
      8,
      "Por 1,3 s, guie com WASD para atravessar e repelir inimigos.",
    ],
  ],
  [
    [
      40,
      "Bastão Matabi",
      0.3,
      6,
      "Giros de 360° com o bastão. Cada giro acerta cada rival uma vez. O terceiro arremessa. Segure M1 para encadear.",
    ],
    [
      4,
      "Tombo de Granito",
      9,
      6,
      "Puxa o inimigo mais próximo do cursor em até 7 m e o joga por cima do ombro. Superarmadura durante o golpe.",
    ],
    [
      -4,
      "Couraça",
      8,
      6,
      "Ganha 44 de escudo e +30% de velocidade por 3 s. Aliados em até 16 m recebem 18 de escudo por 2,5 s.",
    ],
  ],
  [
    [
      1,
      "Broto",
      0.75,
      5,
      "Marca o alvo dos guardiões. Cruzar o bosque cria uma flor curativa.",
    ],
    [
      24,
      "Laço",
      5,
      5,
      "Prende e recua 5,6 m. Segure a lateral para saltar de lado",
    ],
    [
      13,
      "Bosque vivo",
      6,
      5,
      "Por 4 s, desacelera e cura outros aliados na área em 8 HP/s. Guardiões priorizam a marca do Broto.",
    ],
  ],
  [
    [
      1,
      "Garra",
      0.35,
      9,
      "Segure para garradas contínuas de 5,6 de dano base. Rouba 25% de vida.",
    ],
    [
      12,
      "Passo rubro",
      6,
      9,
      "Teleporta para trás de um rival em até 12 m, ataca e desacelera por 1,5 s.",
    ],
    [
      -4,
      "Caçada",
      14,
      9,
      "Por 6 s, +20% de movimento, +17% de velocidade de ataque e 35% de roubo de vida.",
    ],
  ],
  [
    [
      1,
      "Bola de gelo",
      0.7,
      0,
      "Explode em 3,2 m e desacelera. Alvos secundários recebem 70% do dano base.",
    ],
    [
      11,
      "Lanças de gelo",
      6,
      0,
      "Cinco lanças após 0,75 s. Dano e controle não interrompem a conjuração. Role para cancelar.",
    ],
    [
      -4,
      "Bola de neve",
      8,
      0,
      "Persegue até acertar e dobra de tamanho em 6 s. Destrói projéteis, reduz a velocidade em 65% por 2,5 s e reduz a defesa em 30% por 4 s.",
    ],
  ],
  [
    [
      1,
      "Trinca real",
      0.2,
      10,
      "Três estocadas rápidas e estreitas. Cure 4 / 4 / 10 HP ao acertar. A última lança o rival ao ar.",
    ],
    [
      2,
      "Whirlwind",
      0.25,
      10,
      "Segure por até 3 s. Três acertos seguidos no mesmo rival fazem sangrar por 20 de dano em 2 s. Continue girando para renovar.",
    ],
    [
      3,
      "Salto Heroico",
      7,
      10,
      "Salte até 15 m. Ao cair, cause dano e lentidão por 1,8 s em um raio de 3,6 m.",
    ],
  ],
  [
    [
      1,
      "Trinado",
      0.75,
      11,
      "Cinco notas em rápida sucessão. Acertos reduzem a defesa em 20% por 3 s.",
    ],
    [
      -1,
      "Passo ligeiro",
      7,
      11,
      "Recupera 30 HP e ganha 30% de velocidade por 3 s.",
    ],
    [
      3,
      "Roda encantada",
      8,
      11,
      "Área musical de 5 m por 4 s. Inverte os controles ao entrar e causa dano a cada meio segundo.",
    ],
  ],
  [
    [
      1,
      "Faísca",
      0.55,
      1,
      "Projétil teleguiado contra o rival visível mais perto da mira.",
    ],
    [
      2,
      "Relâmpago",
      5,
      1,
      "Canalize por 0,75 s para invocar cinco descargas sobre um alvo. Role para cancelar.",
    ],
    [
      3,
      "Sobrecarga",
      10,
      1,
      "Eletriza o corpo por 3,5 s. Cada faísca acelerada causa 5 de dano base. O intervalo do básico cai de 0,55 s para 0,18 s.",
    ],
  ],
  [
    [
      1,
      "Tripla mistura",
      0.85,
      12,
      "Três poções da mesma cor. Azul prolonga recargas em 25% por 3 s, vermelha aumenta o dano recebido em 20% por 3 s e amarela atordoa por 0,6 s.",
    ],
    [
      2,
      "Bomba de pavio",
      7,
      12,
      "Arremesse uma bomba a até 17,5 m. Após 0,5 s explode num raio de 4 m e empurra os rivais. Acertar um alvo da sua poção vermelha reduz a recarga do Elixir em 2 s.",
    ],
    [
      3,
      "Elixir verde",
      13,
      12,
      "Beba para ficar invisível por 3 s com +35% de velocidade. Atacar revela você.",
    ],
  ],
  [
    [1, "Laser temporal", 0.2, 13, "Feixe azul contínuo de 4,8 s. Não cura."],
    [2, "Salto temporal", 8, 13, "Teleporte-se até 14 m na direção do cursor."],
    [
      3,
      "Prisão do tempo",
      10,
      13,
      "A gaiola surge em 0,4 s e imobiliza um rival por 2,2 s. Ele ainda pode atacar.",
    ],
  ],
  [
    [
      1,
      "Maré de areia",
      0.95,
      14,
      "Empurra rivais. Atravessar sua tempestade alarga a onda em 35%. Acertar com a onda ampliada reduz a recarga do Caixão em 1 s.",
    ],
    [
      2,
      "Caixão de areia",
      10,
      14,
      "Ergue os rivais no círculo e esmaga o grupo com areia. Superarmadura durante o preparo.",
    ],
    [
      3,
      "Tempestade de areia",
      11,
      14,
      "Redemoinho por 4 s que causa dano, lentidão e cegueira.",
    ],
  ],
  [
    [
      1,
      "Cinco bambus",
      0.2,
      15,
      "Cinco golpes rápidos com hitstun. Cada acerto aproxima você até a pancada final.",
    ],
    [
      2,
      "Passo de névoa",
      17,
      15,
      "Por 5 s, ganhe 30% de velocidade e esquive automaticamente de um golpe a cada 0,65 s. Agarrões e dano já aplicado continuam.",
    ],
    [
      3,
      "Yin-Yang",
      13,
      15,
      "Por 6 s, cause dano por segundo e lentidão em um raio de 4 m. Recupere metade do dano causado.",
    ],
  ],
  [
    [
      1,
      "Três kunais",
      0.8,
      10,
      "Três lâminas em sequência. Interrompem brevemente e aplicam sangramento.",
    ],
    [
      2,
      "Bola de fogo",
      6,
      3,
      "Esfera lenta que destrói projéteis básicos e explode ao atingir um rival. O rastro permanece por 1,25 s e queima quem cruzar.",
    ],
    [
      3,
      "Chidori",
      10,
      10,
      "Carregue E por até 1 s. Persiga o rival visível mais perto do cursor em até 22 m. Superarmadura até o choque, que derruba no lugar.",
    ],
  ],
  [
    [
      1,
      "Quatro shurikens",
      0.85,
      15,
      "Quatro estrelas em rajada. Renovam o sangramento.",
    ],
    [
      2,
      "Fūma shuriken",
      8,
      15,
      "Persegue o inimigo visível mais próximo do cursor, mesmo após uma rolagem. Ao atingir, gira sobre ele e aplica seis cortes em área com hitstun e sangramento.",
    ],
    [
      3,
      "Rasengan",
      11,
      15,
      "Carregue E por até 1 s. Persiga o rival visível mais perto do cursor em até 22 m. Superarmadura até o sexto impacto, que arremessa o alvo.",
    ],
  ],
  ...[18, 19].map((id) => [
    [
      1,
      id === 18 ? "Ki imperial" : "Ki solar",
      0.85,
      2,
      "Cinco esferas rápidas. Na forma dourada, quatro esferas concentram o dano da rajada.",
    ],
    id === 18
      ? [2, "Big Bang", 7, 2, "Uma esfera gigante que explode em área."]
      : [
          2,
          "Kamehameha",
          9,
          2,
          "Segure M2 e guie com o cursor. Superarmadura durante a preparação e o feixe. Soltar cancela.",
        ],
    [
      3,
      "Super Saiyajin",
      22,
      2,
      "Por 7 s, +25% de movimento, +18% de dano e recargas duas vezes mais rápidas nos ataques.",
    ],
  ]),
].map((row) =>
  row.map(([code, name, seconds, icon, description]) => ({
    code,
    name,
    seconds,
    icon,
    description,
    ticks: Math.round(seconds * 60),
  })),
);

// Held E uses the same resource and recovery as a tap. One wire command
// carries the release; aiming is local and never predicts another cast.
const projectilePace = 0.94;
const waveLife = 154,
  sandWaveLife = 188;
export const waveReach = 72;
export const waveWidth = 2.2;
export const bandMargin = bodyRadius + 0.16;
export const skyCode = 50;
export const skies = [
  ["rain", "Chuva", "Cura aliados e desacelera em arco", 7],
  ["meteor", "Chuva de brasas", "Cometas queimam em uma espiral", 8],
  ["sun", "Santuário", "Anjo concede defesa e fere rivais", 8],
  ["void", "Vórtice", "Atrai rivais para o centro", 7],
  ["cyclone", "Ciclone", "Rajadas giratórias empurram rivais", 7],
  ["crag", "Abalo", "Fissuras de pedra em linha", 7],
  ["copse", "Bosque vivo", "Guardiões lançam espinhos", 6],
  ["carmine", "Lua rubra", "Gotas drenam vida em um anel que se fecha", 7],
  ["blizzard", "Granizo", "Cristais resfriam numa estrela de gelo", 7],
  ["leap", "Salto Heroico", "Mire e confirme com M1", 7],
  ["reel", "Roda encantada", "Dano contínuo e desorientação", 8],
  ["chargeUp", "Sobrecarga", "Acelera Faísca por 3,5 s", 10],
  ["elixir", "Elixir verde", "Invisibilidade e velocidade", 13],
  ["cage", "Prisão do tempo", "Imobiliza um alvo por 2,2 s", 10],
  ["sandstorm", "Tempestade de areia", "Cega e desacelera", 11],
  ["yin", "Yin-Yang", "Lentidão e dreno de vida", 13],
  ["chidori", "Chidori", "Segure para carregar e solte para atingir", 10],
  ["rasengan", "Rasengan", "Segure para carregar e solte para arremessar", 11],
  ...["Benedita", "Boku"].map(() => [
    "golden",
    "Super Saiyajin",
    "Ascensão dourada",
    22,
  ]),
].map(([type, name, description, seconds], i) => ({
  type,
  name,
  description,
  seconds,
  ticks: seconds * 60,
  code: skyCode,
  ids: [affinity[i]],
  color: colors[affinity[i]],
  range: 17.5,
}));
// The input slot, not the element, sets the rank. Keep it on shots across rollback.
const clashRank = { basic: 1, secondary: 2, utility: 3, ultimate: 4 };
const slotRanks = [clashRank.basic, clashRank.secondary, clashRank.utility];
export function arenaSpell(id, code) {
  if (id >= 16) {
    const index =
      code === skyCode ? 2 : kits[id]?.findIndex((k) => k.code === code);
    if (!(index >= 0)) return null;
    if (id >= 18)
      return {
        ...kits[id][index],
        clashRank: slotRanks[index],
        code,
        ids: [2],
        basic: index === 0,
        range: index === 2 ? 0 : 72,
        type: ["ki", id === 18 ? "bigBang" : "kame", "golden"][index],
        color: id === 18 ? "#ffdd6d" : "#68ebff",
        damage: index === 0 ? 3 : index === 1 ? 29 : 0,
      };
    const fire = id === 16,
      element = fire && index === 1 ? 3 : affinity[id];
    return {
      ...kits[id][index],
      clashRank: slotRanks[index],
      code,
      ids: [element],
      ...(fire && index === 1 && { inferno: true, size: 2.35 }),
      type: (fire
        ? ["kunai", "fireball", "chidori"]
        : ["shuriken", "mark", "rasengan"])[index],
      ...(!fire && index === 1 && { homingShot: "fuma" }),
      range: index === 2 ? ninjaRange : 72,
      basic: index === 0,
      damage: (fire ? [4, 23, 42] : [3, 5, 39])[index],
      color: (fire
        ? ["#ff829b", "#ff7642", "#9abaff"]
        : ["#79eadb", "#ffd274", "#62ecff"])[index],
    };
  }
  if (code === skyCode && id >= 12)
    return { ...arenaSpell(id, 3), ...skies[id] };
  if (code === skyCode) return skies[id];
  const index = kits[id]?.findIndex((k) => k.code === code);
  if (!(index >= 0)) return null;
  const base = spell(id, code),
    element = affinity[id];
  const p = {
    ...base,
    clashRank: slotRanks[index],
    name: kits[id][index].name,
    ids: base.ids.map(() => element),
    color: colors[element],
  };
  if (id === 15)
    return {
      ...p,
      type: ["staff", "mist", "yin"][index],
      basic: index === 0,
      range: [reachFor(15), 0, yinRange][index],
      damage: [5, 0, 6][index],
    };
  if (id >= 12)
    return {
      ...p,
      type: [
        ["flask", "bomb", "elixir"],
        ["beam", "warp", "cage"],
        ["tsunami", "coffin", "sandstorm"],
      ][id - 12][index],
      basic: index === 0,
      range: index === 0 ? 72 : id === 13 && index === 1 ? 14 : 17.5,
      damage: [
        [5, 29, 0],
        [4, 0, 0],
        [12, 23, 4],
      ][id - 12][index],
    };
  if (id === 10)
    return {
      ...p,
      type: ["note", "tempo", "reel"][index],
      basic: index === 0,
      damage: index === 0 ? 4 : 5,
      range: index === 2 ? 17.5 : radius * 2,
    };
  if (id === 11)
    return {
      ...p,
      type: index === 2 ? "chargeUp" : "mark",
      basic: index === 0,
      guided: index === 0,
      lances: index === 1,
      damage: 6,
      range: radius * 2,
    };
  if (id === 9)
    return {
      ...p,
      type: ["sword", "whirlwind", "leap"][index],
      basic: index === 0,
      range: [reachFor(id), spinRadius, leapRange][index],
      damage: [7, 3, 17][index],
    };
  if (id === 0) {
    if (index === 0)
      return {
        ...p,
        type: "tsunami",
        basic: true,
        damage: 9,
        range: waveReach,
      };
    if (index === 1) return { ...p, type: "bubble", range: 17.5, damage: 13 };
    return { ...p, type: "fountain" };
  }
  if (id === 1 || id === 8) {
    const ice = id === 8;
    if (index === 0)
      return {
        ...p,
        type: ice ? "orb" : "fireball",
        basic: true,
        damage: 10,
        blast: 3.2,
      };
    if (index === 1)
      return {
        ...p,
        type: "mark",
        lances: true,
        range: radius * 2,
        damage: 6,
      };
    if (ice)
      return {
        ...p,
        type: "snowball",
        ids: [0],
        damage: 10,
        range: radius * 2,
      };
  }
  if (id === 3 && index === 0)
    return {
      ...p,
      type: "mark",
      guided: true,
      range: radius * 2,
      basic: true,
      damage: 6.5,
    };
  if (index === 0 && id !== 4) {
    const damage = [8, 8, 3, 4, 9, 16, 8, 5.6, 8][id];
    return {
      ...p,
      basic: true,
      damage,
      ...(id === 5 ? { type: "crush", range: reachFor(id) } : {}),
    };
  }
  if (id === 4)
    return {
      ...p,
      type: ["mark", "tornado", "windride"][index],
      homingWind: index === 0,
      range: 72,
      basic: index === 0,
      damage: [11, 9, 12][index],
    };
  if (id === 5 && index === 1)
    return {
      ...p,
      type: "mark",
      hook: true,
      range: hookReach,
      damage: hookDamage,
    };
  if (id === 2) return { ...p, type: index === 1 ? "aurora" : "sun" };
  if (id === 6 && index === 2) return { ...p, type: "copse" };
  if (id === 3)
    return index === 1
      ? { ...p, type: "moon", damage: 6, blast: 2.45, range: 72 }
      : { ...p, type: "void" };
  if (id === 1 && index === 2) return { ...p, type: "firewall", damage: 10 };
  if (id === 7 && index === 2) return { ...p, type: "fury", range: 0 };
  if (id === 7 && index === 1)
    return { ...p, type: "mark", blink: true, range: 12, damage: 13 };
  return p;
}
function bloodLanding(s, c, t) {
  // Prefer the rear arc. At the arena rim try a flank before falling back to the near side.
  for (const offset of [
    0,
    0.42,
    -0.42,
    0.84,
    -0.84,
    1.25,
    -1.25,
    1.65,
    -1.65,
    2.1,
    -2.1,
    2.62,
    -2.62,
    Math.PI,
  ]) {
    const a = t.angle + Math.PI + offset;
    const dest = { x: t.x + Math.sin(a) * 1.55, y: t.y + Math.cos(a) * 1.55 };
    if (Math.hypot(dest.x, dest.y) > arenaSize(s) - bodyRadius) continue;
    if (
      coverFor(s).some(
        (o) => Math.hypot(o.x - dest.x, o.y - dest.y) < o.size + bodyRadius,
      )
    )
      continue;
    if (
      s.cats.some(
        (o) =>
          o !== c &&
          o.hp &&
          Math.hypot(o.x - dest.x, o.y - dest.y) < bodyRadius * 2,
      )
    )
      continue;
    if (
      s.effects.some(
        (w) =>
          (w.type === "wall" || w.type === "firewall") && wallOverlap(w, dest),
      )
    )
      continue;
    if (
      clearDistance(
        s,
        { ...dest, team: c.team },
        Math.atan2(t.x - dest.x, t.y - dest.y),
        1.55,
      ) < 1.55
    )
      continue;
    return dest;
  }
}
// A roll avoids contact but never clears the snowball's lock.
export function snowballTarget(s, c, point) {
  let best = Infinity,
    choice;
  for (const t of s.cats) {
    if (!t.hp || t.team === c.team) continue;
    if (t.hidden) continue;
    const d = Math.hypot(t.x - point.x, t.y - point.y);
    if (d < best) {
      best = d;
      choice = t;
    }
  }
  return choice;
}

function rollSnowball(s, p) {
  const owner = s.cats[p.i];
  let target = s.cats[p.target];
  if (!target?.hp || target.team === owner.team) {
    target = snowballTarget(s, owner, p);
    p.target = target?.seat;
  }
  p.size = shotRadius(p.type) * (1 + Math.min(1, (s.t - p.born) / 360));
  if (!target) {
    p.dx = p.dy = 0;
    return;
  }
  const [dx, dy] = steer(
    s,
    p,
    target.x - p.x,
    target.y - p.y,
    [],
    s.effects,
    owner.team,
  );
  const speed = missileSpeed(owner, p);
  p.dx = dx * speed;
  p.dy = dy * speed;
  p.x += p.dx;
  p.y += p.dy;
}

// Rank in the caller's coordinate space, but send simulation coordinates and
// the seat on the wire. Never let a prior aim-assist candidate override distance.
export function selectTarget(
  s,
  c,
  point,
  range,
  visible = () => true,
  project = (t) => t,
) {
  let best = Infinity,
    choice;
  for (const [id, t] of s.cats.entries()) {
    if (!t.hp || t.hidden || t.team === c.team) continue;
    const pos = project(t);
    if (!visible(t, pos) || (range != null && !canMark(s, c, t, range)))
      continue;
    const d = (point.x - pos.x) ** 2 + (point.y - pos.y) ** 2;
    if (d < best) {
      best = d;
      choice = { x: t.x, y: t.y, id };
    }
  }
  return choice ?? { x: point.x, y: point.y };
}
export function equip(state) {
  for (const c of state.cats) {
    if (c.skin === 19 && !state.practice && !c.fixed) c.ultimate = 360;
    c.fixed = true;
    c.duelSupport =
      state.mode === 0 && !state.practice && builds[c.skin].role === "Support";
    if (isRay(c) || c.skin === 9) c.energy = energyMax(c);
    c.slots.length = kits[c.skin].length;
  }
  return state;
}
const skillIndex = (c, code) =>
  code === skyCode ? 2 : kits[c.skin].findIndex((skill) => skill.code === code);
export function spell(skin, code) {
  if (skin === 5 && code === stoneCode)
    return {
      ids: [6],
      type: "orb",
      name: "Seixo lunar",
      color: colors[6],
      damage: 12,
      range: 3.66,
    };
  if (skin === 5 && code === -stoneCode) code = -4;
  if (!allowed(skin, code)) return null;
  const ids = [...String(Math.abs(code))]
    .map((k) => classes[skin][3][k - 1])
    .sort((a, b) => a - b);
  const n = ids.length,
    has = (i) => ids.includes(i),
    unique = new Set(ids).size;
  const dominant = unique === 2 && n === 3 ? ids[1] : ids[0];
  if (skin >= 16 && Math.abs(code) === 1)
    return {
      ids,
      type: "orb",
      name: kits[skin][0].name,
      color: colors[dominant],
      damage: 9,
      range: 16,
    };
  if (skin >= 12 && dominant >= 12)
    return {
      ids,
      name: kits[skin][0].name,
      type:
        n === 3 && unique === 1
          ? ["garden", "sun", "crag", "garden", "crag", "garden"][skin - 12]
          : ["orb", "beam", "orb", "orb", "orb", "orb"][skin - 12],
      color: colors[dominant],
      damage: 9,
      range: 16,
    };
  const base = [
    ["orb", "Orbe glacial"],
    ["bolt", "Relâmpago"],
    ["beam", "Feixe solar"],
    ["cone", "Labareda"],
    ["beam", "Feixe sombrio"],
    ["root", "Semente"],
    ["wall", "Muralha"],
    ["cone", "Jato"],
    ["gust", "Rajada"],
    ["claw", "Garra rubra"],
    ["crush", "Corte real"],
    ["note", "Trinado"],
  ];
  let [type, name] = base[dominant];
  if (code < 0) {
    [type, name] = has(6)
      ? ["ward", "Égide"]
      : has(2)
        ? ["heal", "Cura em área"]
        : has(8)
          ? ["dash", "Esquiva"]
          : has(7)
            ? ["veil", "Véu de água"]
            : ["nova", "Onda"];
  } else if (n === 2) {
    [type, name] =
      unique === 1
        ? doubles[dominant]
        : reactions[ids.join("")] || base[dominant];
  } else if (n === 3) {
    [type, name] =
      unique === 1
        ? fields[dominant]
        : unique === 2
          ? [
              doubles[dominant][0],
              doubles[dominant][1] +
                " + " +
                elements[ids.find((i) => i !== dominant)],
            ]
          : hybrids[ids.join("")] ||
            (has(6)
              ? ["wall", "Baluarte rúnico"]
              : has(8)
                ? ["gust", "Monção"]
                : ["beam", "Feixe prismático"]);
  }
  if ([12, 21, 24, 42].includes(code)) {
    const root = code === 24 || code === 42;
    return {
      ids,
      type: "mark",
      root,
      color: colors[root ? ids[1] : ids[0]],
      name: root ? "Laço de " + elements[ids[1]] : marks[skin],
      range: root ? 12 : 16,
      damage: root ? 11 : 19,
    };
  }
  const color =
    type === "steam"
      ? "#ffd6ad"
      : type === "heal"
        ? colors[2]
        : type === "gust"
          ? colors[8]
          : colors[dominant];
  return {
    ids,
    type,
    name,
    color,
    range: 3 + n * 0.66,
    damage:
      7 +
      n * 5 +
      (has(3) || has(4) || has(1) ? 3 : 0) -
      (type === "cone" && has(7) ? 5 : 0),
  };
}
function effect(s, c, p, type, size, life = 27) {
  s.effects.push({
    x: c.x,
    y: c.y,
    angle: c.angle,
    color: p.color,
    ids: p.ids,
    type,
    size,
    life,
    total: life,
  });
}
function flourishHit(s, c, target) {
  const id = affinity[c.skin];
  effect(s, target, { ids: [id], color: colors[id] }, "resonanceHit", 1.85, 24);
  Object.assign(s.effects.at(-1), { owner: c.seat, school: c.skin });
  c.routeAt = s.t;
  signal(c, routes[c.skin][0]);
}
function signal(c, label) {
  c.reaction = label;
  c.reactionTime = 40;
}
export const finishers = [
  ["Ressaca", "A 3ª onda empurra mais longe e cura aliados em 8 HP."],
  ["Ignição", "A 3ª bola detona brasas em alvos já incendiados."],
  [
    "Alvorada",
    "O 3º pulso cura mais os aliados e devolve vida ao atingir um rival.",
  ],
  [
    "Lua nova",
    "O 3º míssil recupera 0,3 s das Luas ao atingir um rival fora da forma demoníaca.",
  ],
  ["Vendaval", "O 3º disparo empurra o alvo e dá velocidade por 1 s."],
  ["Esmagar", "O 3º golpe arremessa. Use Tombo de Granito na saída."],
  ["Cipó", "O 3º broto prende por 0,5 s. Plante o bosque na sequência."],
  ["Pressão", "Garras a cada 0,35 s ou 0,30 s com Caçada. Sem finalizador."],
  ["Cristal", "A 3ª esfera congela por até 0,5 s. Prepare as lanças."],
  ["Ascensão", "Estocada ascendente. Cura 10 HP ao acertar e lança por 0,5 s."],
  ["Trinado", "A rajada segue a direção inicial. Alinhe antes de tocar."],
  ["Retorno", "A terceira faísca acelera o próximo E."],
  ["Trinca", "Três frascos por rajada. O efeito aplica uma vez por rival."],
  ["Fluxo", "Segure para disparar. Solte para recuperar energia. Não cura."],
  ["Maré seca", "O terceiro paredão de areia empurra mais longe."],
  ["Sino de jade", "O quinto golpe causa mais dano e empurra o alvo."],
  ["Fio rubro", "Cada kunai renova o sangramento."],
  ["Estrela", "As quatro lâminas seguem a mira inicial."],
  ["Órbita", "Cinco pulsos de ki."],
  ["Cometa", "Cinco pulsos de ki."],
];
export const chainSize = (skin) => (skin === 15 ? 5 : 3);
function advanceChain(c, t) {
  c.chain = (c.chain || 0) + 1;
  c.linkUntil = 0;
  const end = c.chain === chainSize(c.skin);
  if (end) {
    c.finishAt = t;
    if (!strings[c.skin]) signal(c, finishers[c.skin][0]);
  }
  return end;
}
function finisherHit(c, t, p) {
  if (!p.finisher || p.reflected || !c.hp) return;
  switch (c.skin) {
    case 2:
    case 3:
      if (c.lastPulseBonus === p.born) return;
      c.lastPulseBonus = p.born;
      if (c.skin === 2) restore(c, 2, c);
      else if (!c.form) c.slots[1].lock = Math.max(0, c.slots[1].lock - 18);
      break;
    case 4:
      c.proc = 60;
      displace(c, t, 13, 2.25);
      break;
    case 6:
      if (!t.snareResist) {
        t.snare = Math.max(t.snare || 0, 30);
        t.snareResist = 90;
      }
      break;
    case 8:
      t.freeze = Math.max(t.freeze, t.skin === 8 ? 15 : 30);
      break;
  }
}
// At 60 Hz. Control spells (lift, freeze, root), pets and continuous
// damage use their own effects. New spells default to visual recoil only.
function impactFrames(p) {
  if (p.petals || p.charged) return 0;
  switch (p.type) {
    case "tsunami":
      return p.finisher ? 10 : 6;
    case "fireball":
      return p.splash ? 0 : p.finisher ? 12 : 8;
    case "orb":
      return p.splash || p.finisher ? 0 : 5;
    case "claw":
      return p.basic ? 4 : 7;
    case "staff":
      return p.basic ? strings[15][p.swing - 1][2] : 0;
    case "sword":
    case "crush":
      return p.basic ? strings[p.type === "sword" ? 9 : 5][p.swing - 1][2] : 0;
    case "moon":
      return p.splash ? 0 : 6;
    case "lances":
      return p.landed ? 0 : 5;
    case "whirlwind":
      return p.opening ? 4 : 0;
    case "landing":
      return 9;
    case "firewall":
      return 6;
    default:
      return 0;
  }
}
// Standard hits share a brief immunity window. Deliberate melee string
// contacts still stagger, but never shorten a longer control effect.
function stagger(t, frames) {
  if (!t.hp || superArmor(t) || t.captive != null || t.stun > frames) return;
  t.stun = frames;
  t.staggerAt = t.tick;
  t.staggerFrames = frames;
}
// Track fractional damage by victim. Bleeding uses fixed damage on its own clock.
function percentDamage(c, t, damage, percent) {
  const carry = (c.damageCarry ??= {});
  const total = damage * percent + (carry[t.seat] ?? 0);
  const result = Math.round(total / 100);
  carry[t.seat] = total - result * 100;
  return result;
}
const whirlPercent = damagePercent(9) * 0.75;
function hit(c, t, p) {
  if (!t.hp || c.team === t.team) return;
  if (
    t.mistUntil > t.tick &&
    t.tick >= t.evadeReady &&
    !t.dodge &&
    t.captive == null &&
    !t.stun &&
    !t.freeze &&
    !t.lift &&
    !t.sandHold &&
    p.damage > 0
  ) {
    t.evadeReady = t.tick + 39;
    t.slipAt = t.tick;
    impact(t, "evade", 0, c);
    return;
  }
  if (t.dodge && p.type !== "jigNote") {
    if (t.rolling && t.tick - t.rollAt <= 9 && p.basic) perfect(t);
    impact(t, "evade", 0, c);
    return;
  }
  const has = (n) => p.ids.includes(n);
  let damage =
    p.damage * (c.boons & might ? 1.1 : 1) * (c.buff === 0 ? 1.3 : 1) +
    (c.skin === 1 && t.burn ? (c.fixed ? 1 : 3) : 0);
  // Round the cumulative melody instead of rounding each note separately.
  const melody = p.type === "jigNote" || p.type === "thor";
  if (!melody && !p.slam && !(c.skin === 7 && p.basic))
    damage = Math.round(damage);
  const scaled =
    (((damage *
      (t.exposed ? 1.2 : 1) *
      stab(p.type === "blackSun" ? 14 : c.skin, p.ids) *
      seasonBoost(c.season, p.ids) *
      (c.form && c.skin === 3 ? (c.fixed ? 1.1 : 1.45) : 1) *
      (c.weather & 1 && (has(7) || has(1) || has(0)) ? 1.25 : 1) *
      (c.weather & 16 && (has(8) || has(1)) ? 1.25 : 1) *
      builds[c.skin].power) /
      100) *
      (100 -
        t.def *
          (t.scorched ? 0.8 : 1) *
          (t.brittle ? 0.7 : t.resonance ? 0.8 : 1) -
        (t.boons & bastion ? 8 : 0) -
        (t.instinct || 0) -
        (t.blessing ? 15 : 0))) /
    100;
  // Preserve the old four-strike rounding budget across four microhits each.
  const perBeat = p.type === "thor" ? Math.round(scaled * 4) / 4 : scaled;
  damage = Math.max(
    1,
    melody
      ? Math.round(perBeat * (p.beat + 1)) - Math.round(perBeat * p.beat)
      : Math.round(scaled),
  );
  if (p.finisher && c.skin === 1 && t.burn) damage += 3;
  if (t.guard && t.resist.some(has)) damage = Math.ceil(damage / 2);
  const snowball = p.type === "snowball";
  const reaction =
    t.freeze && has(6)
      ? "Estilhaço"
      : t.wet && has(1)
        ? "Condução"
        : t.wet && has(0) && !snowball
          ? "Congelamento"
          : t.wet && has(6)
            ? "Lama"
            : t.burn && has(8)
              ? "Labareda"
              : (t.burn && has(7)) || (t.wet && has(3))
                ? "Vapor"
                : null;
  damage += { Estilhaço: 14, Condução: 10, Labareda: 8 }[reaction] || 0;
  // Lock the volley at launch so the last projectile cannot lose its bonus mid-flight.
  if (p.goldVolley) damage = percentDamage(c, t, damage, (118 * 5) / 4);
  else if (c.goldTime && p.type !== "spiritBlast" && p.type !== "ki")
    damage = percentDamage(c, t, damage, 118);
  if (c.fixed && damagePercent(c.skin) !== 100) {
    damage = percentDamage(
      c,
      t,
      damage,
      p.type === "whirlwind"
        ? whirlPercent
        : p.type === "echoRay"
          ? damagePercent(c.skin) / 2
          : damagePercent(c.skin),
    );
    if (!damage) return;
  }
  if (t.guard) {
    const blocked = Math.min(t.guard, damage);
    t.guard -= blocked;
    c.absorbed += blocked;
    t.blocked += blocked;
    impact(t, "shield", blocked, c);
    damage -= blocked;
    if (!damage) return;
  }
  if (p.type === "blackSun") return damage;
  if (reaction) {
    t.reaction = reaction;
    t.reactionTime = 40;
    if (reaction === "Estilhaço") t.freeze = 0;
    if (reaction === "Condução") t.wet = 0;
  }
  if (has(7) || has(0)) t.burn = 0;
  if (has(7) && !has(3) && !has(0)) t.wet = 180;
  if (c.fixed && c.skin === 0 && has(7))
    t.slow = Math.max(t.slow, p.basic ? 20 : 45);
  if (has(0)) {
    if (t.wet && !snowball) {
      t.freeze = t.skin === (c.fixed ? 8 : 0) ? 22 : 44;
      t.wet = 0;
    }
    t.slow = Math.max(
      t.slow,
      p.basic
        ? t.skin === 8
          ? 9
          : 18
        : t.skin === (c.fixed ? 8 : 0)
          ? 33
          : 65,
    );
  }
  if (has(6)) t.slow = Math.max(t.slow, p.basic ? 26 : 48);
  if (has(5) && !p.petals) t.slow = Math.max(t.slow, p.basic ? 22 : 112);
  if (has(3)) {
    t.freeze = t.slow = t.heavySlow = 0;
    if (!t.wet && !has(7)) {
      // A volley must not restart the first burn tick on every lance.
      if (p.type !== "lances" || !t.burn) t.burn = 90;
      t.burnOwner = c.seat;
    }
    t.wet = 0;
  }
  if (reaction === "Lama") {
    t.wet = 0;
    t.slow = 120;
  }
  if (reaction === "Vapor") {
    t.burn = t.wet = 0;
    t.slow = Math.max(t.slow, 42);
  }
  if (reaction === "Labareda") t.burn = 135;
  if (has(4) && !t.clarity) {
    t.confuse = p.basic ? 18 : 48;
    t.clarity = 180;
  }
  if (!c.fixed && has(4) && c.hp && !(c.skin === 3 && c.form)) restore(c, 2);
  if (
    c.hp &&
    ((c.skin === 3 && !c.form) || (c.skin === 6 && has(5) && !p.beam)) &&
    !c.proc
  ) {
    if (c.fixed && c.skin === 3) {
      for (const slot of c.slots.slice(1))
        slot.lock = Math.max(0, slot.lock - 21);
    } else restore(c, 3, c);
    c.proc = 60;
  }
  if (c.fixed) {
    if (c.skin === 5 && p.basic && c.guard) {
      c.guard = Math.min(c.guardCap ?? 20, c.guard + 4);
      signal(c, "Fortaleza");
    }
  }
  if (
    c.echo &&
    p.basic &&
    c.hp &&
    !c.rolling &&
    (p.born == null || p.born > c.echoStart)
  ) {
    c.echo = 0;
    const drain = Math.min(16, t.hp);
    damage += drain;
    restore(c, drain);
    c.flare = 25;
    signal(c, "Revanche");
  }
  if (
    c.counterUntil > c.tick &&
    c.hp &&
    !c.rolling &&
    p.basic &&
    (p.born == null || p.born > c.perfectAt)
  ) {
    c.counterUntil = 0;
    for (const i of [1, 2]) c.slots[i].lock = Math.max(0, c.slots[i].lock - 60);
    damage += 6;
    signal(c, "Riposta");
  }
  const pack =
    c.skin === 7 &&
    c.fixed &&
    p.basic &&
    t.tick - t.assistAt <= 90 &&
    t.assistTeam === c.team &&
    t.assistSeat !== c.seat;
  if (pack) damage += 3;
  const dealt = hurt(t, damage, c, p);
  if (dealt && c.fixed && p.basic && c.skin !== 7) {
    t.assistAt = t.tick;
    t.assistTeam = c.team;
    t.assistSeat = c.seat;
  }
  if (dealt && p.type === "note") {
    if (!t.resonance) signal(t, "Defesa −20%");
    t.resonance = 180;
  }
  if (dealt && c.skin === 11 && p.basic && p.finisher && !p.reflected)
    c.slots[2].lock = Math.max(0, c.slots[2].lock - 30);
  if (pack && dealt) signal(c, "Matilha");
  if (dealt) finisherHit(c, t, p);
  // A confirmed penultimate strike buys enough time for one spell in the string.
  if (
    dealt &&
    c.fixed &&
    p.basic &&
    !p.reflected &&
    p.stage === chainSize(c.skin) - 1 &&
    p.born === c.linkCast &&
    c.chain === p.stage
  ) {
    c.linkUntil = c.tick + 48;
  }
  // Contact and interruption share one gate. A repeated pulse cannot
  // silently cancel a windup while the target is resistant to hitstun.
  const frames = impactFrames(p);
  if (
    dealt &&
    frames &&
    t.fixed &&
    !superArmor(t) &&
    t.captive == null &&
    (!t.poise ||
      (p.basic &&
        (p.type === "staff" || p.type === "sword" || p.type === "crush") &&
        t.staggerSource === c.seat))
  ) {
    stagger(t, frames);
    t.staggerSource = c.seat;
    t.poise = 43;
    if (t.channelEnd) interruptLances(t);
    if (t.windup) {
      t.windup = t.casting = 0;
      signal(t, "Interrompido");
    }
  }
  if (dealt && p.blast && has(0))
    t.slow = Math.max(t.slow, t.skin === 8 ? 18 : 36);

  if (c.skin === 7)
    restore(c, Math.round(dealt * (c.form ? 0.55 : c.fury ? 0.35 : 0.25)));
  if ((c.form && c.skin === 2 && (!c.fixed || p.basic)) || p.beam)
    restore(c, Math.round(dealt * (p.beam ? 0.3 : c.fixed ? 0.2 : 0.35)), c);
  t.tint = p.color || colors[p.ids[0]];
}
// Separate read-only targeting from real impacts. Only a committed spell
// spends durability, and the breaking hit is fully absorbed.
function intercept(s, team, from, dx, dy, limit = 1) {
  let found;
  for (const w of s.effects) {
    if ((w.type !== "wall" && w.type !== "firewall") || w.team === team)
      continue;
    const time = wallEntry(w, from, dx, dy);
    if (time > limit) continue;
    limit = time;
    found = { w, x: from.x + time * dx, y: from.y + time * dy };
  }
  return found;
}
function absorb(s, contact, damage) {
  const { w } = contact;
  w.hp = Math.max(0, w.hp - damage);

  effect(s, contact, w, "spark", w.hp ? 0.79 : 1.7, 16);
  if (!w.hp) {
    plantBriar(s, w);
    const index = s.effects.indexOf(w);
    if (index >= 0) s.effects.splice(index, 1);
  }
}
function stopMissile(s, c, p) {
  const origin = { x: p.x - p.dx, y: p.y - p.dy };
  const contact = intercept(s, c.team, origin, p.dx, p.dy);
  if (contact) {
    absorb(s, contact, p.damage ?? 16);
    return true;
  }
  if (!coverFor(s).some((t) => Math.hypot(p.x - t.x, p.y - t.y) <= t.size))
    return false;
  effect(s, p, p, "spark", 0.8);
  return true;
}
function plantBriar(s, wall) {
  if (
    wall.type !== "wall" ||
    wall.builder == null ||
    !wall.ids.includes(5) ||
    !s.cats[wall.builder].fixed
  )
    return;
  effect(s, wall, wall, "briar", wall.size, 121);
  s.effects.at(-1).owner = wall.builder;
}
function raiseWall(s, c, p, n, scale) {
  const shape = wallShape(c, c.angle, n, scale);
  effect(s, shape, p, "wall", shape.size, 134);
  const wall = s.effects.at(-1);
  wall.maxHP = wall.hp = 30 + 15 * n;
  wall.team = c.team;
  wall.builder = c.seat;
  for (const t of s.cats) {
    if (!t.hp || t.dummy || t.leap) continue;
    const contact = wallOverlap(wall, t, bodyRadius + 0.38);
    if (!contact) continue;
    const { nx, ny } = contact;
    resolveWalls(s, t);
    if (t.team === c.team || t.dodge) continue;
    t.push = 9;
    t.vx = nx * 0.27;
    t.vy = ny * 0.27;
    t.reaction = "Repulsão";
    t.reactionTime = 32;
    effect(s, t, wall, "spark", 0.78, 14);
  }
}
// Short, interruptible movement. Unlike a roll, these steps do not
// grant invulnerability. The normal movement pass handles walls and trees.
function reposition(s, c, i, index, range, x, y) {
  if (c.snare || c.dodge || c.push || !index) return;
  const forward = Math.sin(c.angle),
    across = Math.cos(c.angle),
    input = Math.hypot(x, y);
  const dot = input ? (forward * x + across * y) / input : 0;
  let direction = c.angle,
    distance = 0;
  if (index === 1) {
    if (c.skin === 6) {
      const side = input ? (x * across - y * forward) / input : 0;
      direction +=
        Math.PI - (Math.abs(side) > 0.58 ? Math.sign(side) * 1.22 : 0);
      distance = 5.6;
    }
  }
  if (!distance) return;
  c.glide = 10;
  c.glideX = (Math.sin(direction) * distance) / c.glide;
  c.glideY = (Math.cos(direction) * distance) / c.glide;
  effect(
    s,
    c,
    { color: classes[c.skin][1], ids: [affinity[c.skin]] },
    "dash",
    2,
    15,
  );
  s.effects.at(-1).owner = i;
}
// The bright core persists briefly. One contact per seat (including a
// successful dodge), with cover checked again if a wall rises mid-cast.
export const beamTicks = 12;
export const isRay = (c) => c.skin === 2 || c.skin === 13;
function beamInput(s, c, i, ax, ay) {
  if (!c.slots[0].lock && (c.exhausted || c.energy < beamTicks)) return;
  c.angle = Math.atan2(ax, ay);
  const pulse = !c.slots[0].lock;
  let ray = s.effects.find((e) => e.line && e.owner === i);
  if (pulse) {
    if (ray) s.effects.splice(s.effects.indexOf(ray), 1);
    const recovery = c.cd;
    const old = [c.skill, c.casting, c.action, c.castTick, c.glow];
    const finisher = advanceChain(c, s.t);
    c.resetChain = s.t + (finisher ? beamTicks : beamTicks + 10);
    if (finisher) c.recoil = Math.max(c.recoil || 0, 6);
    launch(s, c, i, { ...arenaSpell(c.skin, 1), finisher }, ax, ay);
    c.cd = recovery;
    if (recovery) [c.skill, c.casting, c.action, c.castTick, c.glow] = old;
    else c.skill = 0;
    c.slots[0].lock = c.slots[0].total = beamTicks;
  } else if (ray && s.t - ray.born < beamTicks) {
    ray.x = c.x;
    ray.y = c.y;
    ray.angle = c.angle;
    if (!ray.blocked) ray.size = 72;
    traceBeam(s, ray);
  }
  if (pulse) {
    c.energy = Math.max(0, c.energy - beamTicks);
    c.rechargeAt = s.t + 24;
    if (c.energy < beamTicks) c.exhausted = true;
  }
}
function launchMoon(s, c, p, angle) {
  const speed = 0.51 * projectilePace;
  s.shots.push({
    ...p,
    i: c.seat,
    x: c.x,
    y: c.y,
    dx: speed * Math.sin(angle),
    dy: speed * Math.cos(angle),
    born: s.t,
    remaining: 72,
    life: Math.ceil(72 / speed),
  });
}

// Both the ground reticle and live rays test the same target footprint.
export function beamContact(s, ray, target) {
  const x = target.x - ray.x,
    y = target.y - ray.y;
  const dx = Math.sin(ray.angle),
    dy = Math.cos(ray.angle);
  return (
    !!target.hp &&
    (target.team !== ray.team || (ray.heals && target.seat !== ray.owner)) &&
    directedHit(ray, x * dx + y * dy, x * dy - y * dx, ray.size) &&
    clearDistance(s, ray, Math.atan2(x, y), Math.hypot(x, y)) + 1e-7 >=
      Math.hypot(x, y)
  );
}
// Only Whirlwind sweeps an arc. Thrusts extend along the targeting line.
export function bladePose(c, time) {
  if (
    c.skin !== 9 ||
    !c.fixed ||
    !c.hp ||
    c.dodge ||
    c.stun ||
    c.freeze ||
    c.lift ||
    c.captive != null
  )
    return;
  if (c.whirl)
    return {
      angle: ((time - c.spinStart) * Math.PI * 2) / whirlBeat,
      reach: spinRadius,
      spin: true,
    };
  const age = time - c.cutAt;
  if (!(age >= 0 && age < 9) || c.action !== "sword") return;
  return {
    angle: c.cutAngle,
    reach: reachFor(9) * (0.58 + 0.42 * Math.sin((Math.PI * age) / 8)),
  };
}
export const thrustAngle = Math.PI / 10,
  whirlBeat = 15,
  woundThreshold = 3;
export const skyCuts = [16, 25, 34, 43, 55],
  skyEnd = 69;
export const leapRange = 15,
  leapTicks = 23,
  spinRadius = 6;
export const leapHeight = (ticks) =>
  ticks ? 3.2 * Math.sin((Math.PI * ticks) / leapTicks) : 0;
export function leapPoint(c, x, y, s) {
  const length = Math.hypot(x, y);
  const k = Math.max(1, length / leapRange);
  const dest = aim(c.x, c.y, x / k, y / k, 1, s);
  if (!s || !length) return dest;
  // Project the marker onto playable terrain before takeoff. Only the
  // destination must be clear. A jump can cross trunks and raised walls.
  const point = { ...dest, hp: 1 };
  for (const tree of coverFor(s)) separate(point, tree);
  resolveWalls(s, point);
  if (
    Math.hypot(point.x - c.x, point.y - c.y) <= leapRange + 1e-6 &&
    Math.hypot(point.x, point.y) <= arenaSize(s)
  )
    return { x: point.x, y: point.y };
  for (let i = 1; i <= 60; i++) {
    const f = 1 - i / 60,
      p = { x: c.x + (dest.x - c.x) * f, y: c.y + (dest.y - c.y) * f };
    if (
      !coverFor(s).some(
        (t) => Math.hypot(p.x - t.x, p.y - t.y) < t.size + bodyRadius,
      ) &&
      !s.effects.some((w) => w.type === "wall" && wallOverlap(w, p))
    )
      return p;
  }
  return { x: c.x, y: c.y };
}
export const mobilityE = (skin, code) =>
  (skin === 9 && code === skyCode) ||
  ([4, 9].includes(skin) && code === kits[skin][2].code);

// [ticks to next M1 (including recovery), base damage, stun, displacement, follow step]
const claw = [kits[7][0].ticks, arenaSpell(7, 1).damage, 0, 0, 1.1];
const strings = {
  15: [
    [12, 5, 5, 0, 0.86],
    [12, 5, 5, 0, 0.86],
    [12, 6, 6, 0, 0.75],
    [12, 6, 6, 0, 0.68],
    [48, 14, 12, 1.8, 0],
  ],
  5: [
    [18, 7, 9, 0.23, 1.25],
    [21, 10, 11, 0.34, 1.5],
    [80, 17, 18, 3.6, 0],
  ],
  9: [
    [12, 7, 5, 0, 0.7],
    [12, 8, 5, 0, 0.8],
    [60, 14, 9, 0, 0],
  ],
};
function displace(c, t, stun, distance) {
  if (!t.hp || t.dodge || superArmor(t) || t.sandHold) return;
  stagger(t, stun);
  if (t.dummy) return;
  const dx = t.x - c.x,
    dy = t.y - c.y;
  const d = Math.hypot(dx, dy);
  if (!d || (t.push && Math.hypot(t.vx, t.vy) * t.push > distance)) return;
  t.push = Math.min(stun - 1, Math.ceil(distance / 0.35) + 2);
  t.vx = ((dx / d) * distance) / t.push;
  t.vy = ((dy / d) * distance) / t.push;
  t.glide = 0;
}
function metalArea(s, c, r, damage, slow = 0) {
  for (const t of s.cats) {
    if (!t.hp || t.team === c.team || t.dodge) continue;
    const dx = t.x - c.x,
      dy = t.y - c.y,
      d = Math.hypot(dx, dy);
    if (
      d > r + bodyRadius ||
      clearDistance(s, c, Math.atan2(dx, dy), d) + 0.001 < d
    )
      continue;
    const before = t.hits;
    hit(c, t, {
      ids: [10],
      damage,
      type: slow ? "landing" : "whirlwind",
      opening: c.spinStart === s.t,
    });
    if (t.hits > before && t.hp && slow) {
      if (!superArmor(t)) t.slow = Math.max(t.slow, slow);
      continue;
    }
    if (t.hits > before && t.hp) {
      // Each opponent must stay in the same whirlwind for three damaging beats.
      t.bleeds ??= {};
      const old = t.bleeds[c.seat];
      const marks = old?.next
        ? woundThreshold
        : old?.last === s.t - whirlBeat
          ? old.marks + 1
          : 1;
      const active = marks === woundThreshold;
      t.bleeds[c.seat] = {
        marks,
        last: s.t,
        next: old?.next || (active ? s.t + 30 : 0),
        until: s.t + (active ? 120 : whirlBeat + 1),
      };
      if (active && !old?.next) {
        t.bleed = (t.bleed || 0) + 1;
        signal(t, "Sangramento!");
      }
    }
  }
}
function bloodRush(s, c) {
  if (c.hunt) {
    c.hunt--;
    const marked = s.cats[c.huntTarget];
    if (c.huntTarget >= 0) {
      if (!canMark(s, c, marked, 16) || marked.captive != null) {
        c.form = c.hunt = 0;
        c.cd = c.recovery = 27;
        signal(c, "Escapou");
        return;
      }
      c.angle = Math.atan2(marked.x - c.x, marked.y - c.y);
    }
    const d = marked
        ? Math.min(
            0.92,
            Math.max(0, Math.hypot(marked.x - c.x, marked.y - c.y) - 1.35),
          )
        : 0.55,
      travel = clearDistance(s, c, c.angle, d);
    c.x += Math.sin(c.angle) * travel;
    c.y += Math.cos(c.angle) * travel;
    for (const tree of coverFor(s)) separate(c, tree);
    resolveWalls(s, c);
    c.moving = true;
    const t = s.cats.find(
      (t) =>
        (!marked || marked === t) &&
        t.hp &&
        t.captive == null &&
        t.team !== c.team &&
        !t.dodge &&
        Math.hypot(t.x - c.x, t.y - c.y) < 2.05 &&
        canMark(s, c, t, 2.05),
    );
    if (t) {
      c.hunt = 0;
      c.prey = t.seat;
      c.frenzy = 73;
      if (!superArmor(t)) stunTarget(t, 3);
      signal(c, "Frenesi");
    } else if (!c.hunt || travel < d - 0.001) {
      c.form = c.hunt = 0;
      c.cd = c.recovery = 27;
      signal(c, "Errou");
    }
    return;
  }
  const t = s.cats[c.prey];
  if (!canMark(s, c, t, 4.5) || t.captive != null) {
    c.form = c.frenzy = 0;
    return;
  }
  c.angle = Math.atan2(t.x - c.x, t.y - c.y);
  if (!c.snare && Math.hypot(t.x - c.x, t.y - c.y) > 1.55) {
    c.x = t.x - 1.55 * Math.sin(c.angle);
    c.y = t.y - 1.55 * Math.cos(c.angle);
    for (const tree of coverFor(s)) separate(c, tree);
    resolveWalls(s, c);
  }
  if (--c.frenzy % 12 === 0) {
    const last = !c.frenzy;
    hit(c, t, { damage: last ? 15 : 7, ids: [9] });
    if (last) displace(c, t, 12, 2.2);
    else stunTarget(t, 13);
    effect(s, t, { ids: [9], color: colors[9] }, "rake", last ? 2.8 : 1.8, 14);
    Object.assign(s.effects.at(-1), {
      angle: c.angle + (c.frenzy % 24 ? 1 : -1) * 0.75,
      swing: 7 - c.frenzy / 12,
      drainSeat: c.seat,
    });
    if (last) {
      c.form = 0;
      c.cd = c.recovery = 14;
    }
  }
}
function flyKnight(s, c) {
  c.leap--;
  const f = 1 - c.leap / leapTicks;
  c.x = c.jumpX + (c.landX - c.jumpX) * f;
  c.y = c.jumpY + (c.landY - c.jumpY) * f;
  c.dodge = c.leap;
  if (c.leap) return;
  for (const tree of coverFor(s)) separate(c, tree);
  resolveWalls(s, c);
  c.slamAt = s.t;
  metalArea(s, c, 3.6, 17, 108);
  effect(s, c, { ids: [10], color: colors[10] }, "landing", 3.6, 22);
}
function traceBeam(s, e) {
  const caster = s.cats[e.owner];
  e.size = clearDistance(s, e, e.angle, e.size);
  for (const t of s.cats) {
    const bit = 1 << t.seat;
    if (e.touched & bit || !beamContact(s, e, t)) continue;
    e.touched |= bit;
    if (t.team === caster.team)
      restore(t, (caster.form ? 4 : 2) + (e.finisher ? 2 : 0), caster);
    else {
      const before = t.hits;
      hit(caster, t, e);
      if (caster.aurora && e.finisher && !e.prism && t.hits > before) {
        e.prism = true;
        caster.energy = Math.min(180, caster.energy + 8);
        caster.slots[2].lock = Math.max(0, caster.slots[2].lock - 24);
        flourishHit(s, caster, caster);
      }
    }
  }
}
function missileSpeed(c, p) {
  if (p.type === "flask") return 0.61 * projectilePace;
  // Stay just ahead of the Ice mage walking straight at base speed.
  if (p.type === "snowball") return 0.15 * projectilePace;
  return (
    (c.fixed ? 0.87 * projectilePace : 1) *
    (p.type === "tornado"
      ? 0.26
      : p.type === "gustshot"
        ? 0.62
        : p.blast
          ? 0.62
          : p.type === "shards"
            ? 0.53
            : 0.42) *
    (c.buff === 2 ? 1.25 : 1)
  );
}
export function assistBasic(s, c, ground) {
  const vx = ground.x - c.x,
    vy = ground.y - c.y,
    length = Math.hypot(vx, vy);
  if (length < 1) return ground;
  let best = 1.8,
    point = ground;
  for (const t of s.cats) {
    if (t.hidden || !t.hp || t.team === c.team || t.dodge) continue;
    const dx = t.x - c.x,
      dy = t.y - c.y,
      d = Math.hypot(dx, dy);
    const gap = Math.hypot(t.x - ground.x, t.y - ground.y);
    if (gap >= best || dx * vx + dy * vy < 0.985 * d * length) continue;
    if (clearDistance(s, c, Math.atan2(dx, dy), d) < d) continue;
    best = gap;
    point = { x: t.x, y: t.y, id: t.seat };
  }
  return point;
}
// Estimate travel once at launch. Projectiles never steer in flight.
export function leadTarget(c, t, prev, p, touch = false) {
  const wave = touch && p.type === "tsunami";
  if (
    !prev ||
    (!wave && !shotTypes.includes(p.type)) ||
    t.dodge ||
    t.push ||
    t.glide
  )
    return t;
  const dx = t.x - prev.x,
    dy = t.y - prev.y,
    v = Math.hypot(dx, dy);
  if (!v || v > 0.26) return t;
  const speed = wave
    ? waveReach / ((c.skin === 14 ? sandWaveLife : waveLife) - 1)
    : missileSpeed(c, p);
  const frames = Math.min(
    touch ? 18 : 10,
    (touch ? 2.5 : 1.65) / v,
    Math.hypot(t.x - c.x, t.y - c.y) / speed,
  );
  return { x: t.x + dx * frames, y: t.y + dy * frames };
}
function redirect(s, c, shape, range, dx, dy) {
  const inside = (e) => {
    const x = e.x - c.x,
      y = e.y - c.y,
      d = Math.hypot(x, y);
    return (
      directedHit(shape, x * dx + y * dy, x * dy - y * dx, range) &&
      clearDistance(s, c, Math.atan2(x, y), d) >= d
    );
  };
  if (c.skin === 4) {
    for (const p of s.shots) {
      if (p.i !== c.seat || !p.returning || !inside(p)) continue;
      const speed = Math.hypot(p.dx, p.dy);
      p.returning = false;
      p.dx = dx * speed;
      p.dy = dy * speed;
      p.life = 32;
      p.remaining = 32 * speed;
      p.damage = Math.ceil(p.damage * 0.65);
      effect(s, p, p, "spark", 1, 12);
      signal(c, "Rebote");
    }
    return;
  }
}
function meleeContact(s, c, p, e) {
  const { swing, spin, size: reach } = e,
    dx = Math.sin(e.angle),
    dy = Math.cos(e.angle),
    rapid = c.fixed && c.skin === 7,
    sequence = c.fixed && strings[c.skin],
    move = rapid ? claw : sequence && sequence[swing - 1];
  let nearest = Infinity,
    healed = false;
  for (const t of s.cats) {
    if (!t.hp || t.team === c.team) continue;
    const x = t.x - c.x,
      y = t.y - c.y,
      d = Math.hypot(x, y);
    if (
      d > reach ||
      (spin
        ? e.touched & (1 << t.seat)
        : x * dx + y * dy <
          Math.cos(c.skin === 9 ? thrustAngle : meleeHalfAngle) * d) ||
      clearDistance(s, c, Math.atan2(x, y), d) < d ||
      intercept(s, c.team, c, x, y)
    )
      continue;
    const before = t.hits;
    const damage = move ? move[1] : p.damage;
    hit(c, t, {
      ...p,
      swing,
      damage:
        c.fixed && d > coreFor(c.skin)
          ? rapid
            ? damage * 0.6
            : Math.round(damage * 0.6)
          : damage,
    });
    if (spin && !t.dodge) e.touched |= 1 << t.seat;
    if (!move || t.hits === before) continue;
    if (rapid && c.ambushUntil >= s.t && c.ambushSeat === t.seat) {
      c.ambushUntil = 0;
      restore(c, 5, c);
      flourishHit(s, c, t);
    }
    if (sequence && swing === sequence.length - 1) c.meleeLink = s.t;
    // Rapid claws use ordinary hitstun and its immunity window. A tiny push
    // on every claw used to cancel enemy movement even during that window.
    if (c.skin === 9 && !healed) {
      restore(c, swing === 3 ? 10 : 4, c);
      healed = true;
    }
    if (c.skin === 9 && swing === 3) {
      if (grabbable(t)) {
        t.lift = uppercutTicks;
        t.launchOwner = c.seat;
        c.airLink = s.t + uppercutTicks;
        t.uppercut = true;
        t.twister = false;
        t.push = t.glide = 0;
      }
    } else if (!rapid && t.staggerSource === c.seat && t.staggerAt === t.tick)
      displace(c, t, move[2], move[3]);
    if (e.total === e.life && x * dx + y * dy > d * 0.75)
      nearest = Math.min(nearest, d);
    if (sequence && swing === sequence.length) {
      effect(s, t, p, "spark", 1.55, 12);
      signal(c, finishers[c.skin][0]);
    }
  }
  if (
    move &&
    move[4] &&
    nearest < Infinity &&
    !c.push &&
    !c.snare &&
    !c.dodge
  ) {
    const stride = Math.min(move[4], nearest - 1.6);
    if (stride > 0) {
      c.glide = 5;
      c.glideX = (dx * stride) / c.glide;
      c.glideY = (dy * stride) / c.glide;
    }
  }
}
function launch(s, c, i, p, ax, ay, release = false) {
  const dx = Math.sin(c.angle),
    dy = Math.cos(c.angle),
    n = p.ids.length;
  if (c.fixed && c.skin !== 7 && p.basic && !isRay(c) && !release) {
    if ((c.chain || 0) + 1 === chainSize(c.skin) - 1) c.linkCast = s.t;
  }
  if (c.fixed && c.skin !== 7 && p.basic && !strings[c.skin] && !isRay(c)) {
    const stage = (c.chain || 0) + 1;
    p = { ...p, stage, finisher: stage === 3 };
  }
  c.castTick = s.t;
  c.casting = 19;
  c.action = p.type;
  c.glow = p.color;
  if (c.skin === 4 && (!c.fixed || !p.basic)) c.proc = 60;
  const scale = c.buff === 2 ? 1.25 : 1;
  if (c.fixed && c.skin >= 18) {
    if (p.type === "golden") {
      c.goldTime = 420;
      signal(c, "Ascensão");
    } else if (p.type === "kame") {
      startKiBeam(c, false);
    } else {
      const goldVolley = p.basic && !!c.goldTime;
      volleyShot(s, c, { ...p, goldVolley }, c.angle);
      if (p.basic) {
        c.goldVolley = goldVolley;
        addMagic(s, c, p, "bladeVolley", c, 0, goldVolley ? 16 : 21, {
          angle: c.angle,
          goldVolley,
        });
      }
    }
    return;
  }
  if (c.fixed && c.skin >= 16) {
    if (p.type === "chidori" || p.type === "rasengan") {
      c.ninjaCharge = 1;
      c.ninjaAimX = ax;
      c.ninjaAimY = ay;
    } else {
      volleyShot(s, c, p, c.angle);
      if (p.basic)
        addMagic(s, c, p, "bladeVolley", c, 0, c.skin === 16 ? 12 : 17, {
          angle: c.angle,
        });
    }
    return;
  }
  if (c.skin === 12) c.hidden = 0;
  if (
    ["flask", "bomb", "elixir", "warp", "cage", "sandstorm", "coffin"].includes(
      p.type,
    )
  )
    return castExtra(s, c, p, ax, ay);
  if (p.type === "windride") {
    c.wind = 78;
    c.drafted = false;
    c.windAngle = c.angle;
    c.swept = 0;
    c.slow = c.heavySlow = 0;
    return;
  }
  if (p.type === "moon") {
    launchMoon(s, c, p, c.angle);
    effect(s, c, p, "salvo", 1, 21);
    s.effects.at(-1).owner = i;
    return;
  }
  if (p.hook) {
    c.hookAt = s.t + hookDelay;
    c.hookTarget = p.target;
    c.glide = 0;
    effect(s, c, p, "hook", hookReach, hookDelay);
    s.effects.at(-1).owner = i;
    return;
  }
  if (p.type === "whirlwind") {
    if (c.lastSpin !== s.t - whirlBeat) c.spinStart = s.t;
    c.lastSpin = s.t;
    c.whirl = whirlBeat;
    c.energy -= whirlBeat;
    c.rechargeAt = s.t + whirlBeat + 24;
    c.exhausted = c.energy < whirlBeat;
    metalArea(s, c, spinRadius, p.damage);
    return;
  }
  if (p.type === "leap") {
    const dest = leapPoint(c, ax, ay, s);
    c.glide = 0;
    c.jumpX = c.x;
    c.jumpY = c.y;
    c.landX = dest.x;
    c.landY = dest.y;
    c.leap = c.dodge = leapTicks;
    effect(s, dest, p, "leap", 3.6, leapTicks + 1);
    s.effects.at(-1).sky = p.code === skyCode;
    return;
  }
  if (p.type === "mist") {
    c.mistUntil = s.t + 300;
    c.evadeReady = s.t;
    signal(c, "Passo de névoa");
    return;
  }
  if (p.type === "yin") {
    c.yinStart = s.t;
    addMagic(s, c, p, "yin", c, yinRange, 15);
    yinPulse(s, c);
    return;
  }
  if (
    p.type === "staff" ||
    p.type === "crush" ||
    p.type === "claw" ||
    p.type === "sword"
  ) {
    const rapid = c.fixed && c.skin === 7,
      sequence = c.fixed && strings[c.skin],
      swing = rapid
        ? (c.paw = c.paw === 1 ? 2 : 1)
        : release
          ? sequence.length
          : sequence
            ? (c.chain || 0) + 1
            : 0;
    if (!release && sequence && swing === sequence.length) {
      c.windup = c.prepare = c.skin === 5 ? 12 : c.skin === 9 ? 7 : 8;
      c.action = "prepare";
      c.strikeAngle = c.angle;
      return;
    }

    if (c.fixed && c.skin === 9) {
      c.cutIndex = swing;
      c.cutAt = s.t;
      c.cutAngle = c.angle;
    }
    const spin = c.fixed && c.skin === 5;
    const duration =
      c.skin === 9 || c.skin === 15
        ? 12
        : spin
          ? [16, 18, 20][swing - 1]
          : rapid
            ? 12
            : 20;
    effect(s, c, p, p.type, reachFor(c.skin), duration);
    const e = s.effects.at(-1);
    Object.assign(e, { swing, team: c.team });
    if (spin) {
      Object.assign(e, { spin: true, owner: i, touched: 0 });
      c.spinFrames = duration;
    }
    meleeContact(s, c, p, e);
    return;
  }
  if (p.type === "aurora") {
    for (const t of s.cats) {
      if (!t.hp || t.team !== c.team) continue;
      const shield = t === c ? 16 : 7;
      if (t.guard <= shield) {
        t.guard = shield;
        t.guardCap = shield;
        t.wardColor = p.color;
        t.resist = [];
      }
      t.ward = Math.max(t.ward, 240);
      t.aurora = 240;
      t.auroraOwner = c.seat;
      t.auroraHeal = t === c ? 3 : 2;
      if (c.form) restore(t, 6, c);
      effect(s, t, p, "blessing", 1.6, 30);
    }
    return;
  }
  if (p.type === "bubble" || p.type === "fountain") {
    const bubble = p.type === "bubble",
      center = bubble ? aim(c.x, c.y, ax, ay, scale, s) : c;
    effect(
      s,
      center,
      p,
      p.type,
      (bubble ? 4.5 : 4.6) * scale,
      bubble ? bubbleWarning + 17 : 241,
    );
    Object.assign(s.effects.at(-1), { owner: i, damage: p.damage });
    return;
  }
  if (p.type === "tsunami" || p.type === "firewall") {
    const wave = p.type === "tsunami";
    const life = wave && c.skin === 14 ? sandWaveLife : waveLife;
    const waveSpeed = waveReach / (life - 1);
    const source = wave ? c : wallShape(c, c.angle, 3, scale);
    effect(
      s,
      source,
      p,
      p.type,
      (wave ? waveWidth : 3.65) * scale,
      wave ? life : 181,
    );
    Object.assign(s.effects.at(-1), {
      owner: i,
      team: c.team,
      lastPulse: {},
      ...(!wave
        ? { hp: 45, maxHP: 45 }
        : { basic: true, born: s.t, stage: p.stage, finisher: p.finisher }),
      damage: p.damage,
      dx: dx * waveSpeed * scale,
      dy: dy * waveSpeed * scale,
    });
    return;
  }
  if (p.type === "fury") {
    c.fury = 360;
    signal(c, "Caçada");
    return;
  }
  if (p.type === "dash") {
    if (c.fixed && c.skin === 4) c.rollCD = 0;
    c.dodge = 11;
    c.vx = (dx * airDistance) / c.dodge;
    c.vy = (dy * airDistance) / c.dodge;
    c.cd = 30;
    effect(s, c, p, "dash", 2, 15);
    s.effects.at(-1).owner = i;
    return;
  }
  if (p.type === "veil") {
    c.burn = 0;
    c.slow = c.heavySlow = 0;
    c.guard = 6 + 4 * n;
    c.resist = [3];
    c.ward = 120;
    c.wardColor = colors[7];
    c.waterVeil = true;
    c.cd = 30;
    effect(s, c, p, "veil", 1.6, 23);
    return;
  }
  if (areas.includes(p.type)) {
    const moving = p.type === "sphere";
    const target = moving ? c : aim(c.x, c.y, ax, ay, scale, s);
    effect(
      s,
      target,
      p,
      p.type,
      (moving ? 1.85 : 4.5) * scale,
      moving
        ? 1 + Math.ceil((2 * radius) / (0.28 * scale))
        : p.type === "copse"
          ? 240
          : 96,
    );
    Object.assign(s.effects.at(-1), {
      owner: i,
      sky: p.code === skyCode,
      clashRank: p.clashRank,
      angle: c.angle,
      dx: dx * 0.28 * scale,
      dy: dy * 0.28 * scale,
      ids: p.ids,
    });
    c.cd = moving ? 16 : 18;
    return;
  }
  c.cd = 9 + 3 * n;
  if (p.type === "ward") {
    c.resist = p.ids.filter((n) => n !== 6);
    c.guard = c.fixed && c.skin === 5 ? 44 : 8 + 6 * n + (c.skin === 5 ? 6 : 0);
    c.guardCap = c.guard;
    if (c.skin === 8) {
      if (!c.fixed) c.guard += 6;
      c.slow = c.heavySlow = 0;
    }
    c.ward = 150;
    c.wardColor = colors[p.ids.find((id) => id !== 6) ?? 6];
    if (c.fixed && c.skin === 5) {
      c.ward = 180;
      c.cuirassUntil = s.t + 180;
      effect(s, c, p, "blessing", 2.2, 30);
      for (const ally of s.cats) {
        if (
          !ally.hp ||
          ally === c ||
          ally.team !== c.team ||
          Math.hypot(ally.x - c.x, ally.y - c.y) > 16
        )
          continue;

        if (ally.guard >= 18) continue;
        Object.assign(ally, {
          guard: 18,
          guardCap: 18,
          ward: 150,
          wardColor: c.wardColor,
          resist: [],
          waterVeil: false,
        });
        effect(s, ally, p, "blessing", 1.6, 30);
      }
    }
    c.waterVeil = false;
    c.cd = 36;
    return;
  }
  if (p.type === "wall") {
    raiseWall(s, c, p, n, scale);
    c.cd = 28;
    return;
  }
  const shape = delivery(p, scale);
  if (p.type === "chain") {
    let origin = c;
    const struck = new Set();
    for (let bounce = 0; bounce < 3; bounce++) {
      let target,
        range = bounce ? 7 * scale : shape.range;
      for (const t of s.cats) {
        if (!t.hp || t.team === c.team || t.dodge || struck.has(t)) continue;
        const x = t.x - origin.x,
          y = t.y - origin.y,
          d = Math.hypot(x, y);
        if (
          d > range ||
          (!bounce &&
            (x * dx + y * dy < 0 || Math.abs(x * dy - y * dx) > shape.width))
        )
          continue;
        if (
          clearDistance(
            s,
            { x: origin.x, y: origin.y, team: c.team },
            Math.atan2(x, y),
            d,
          ) >= d
        ) {
          target = t;
          range = d;
        }
      }
      if (!target) {
        if (!bounce) {
          const length = clearDistance(s, c, c.angle, range);
          effect(s, c, p, "bolt", length);
          const contact = intercept(s, c.team, c, dx, dy, length);
          if (contact) absorb(s, contact, p.damage);
        }
        break;
      }
      effect(
        s,
        {
          ...origin,
          angle: Math.atan2(target.x - origin.x, target.y - origin.y),
        },
        p,
        "bolt",
        range,
      );
      struck.add(target);
      hit(c, target, { ...p, damage: Math.round(p.damage * 0.75 ** bounce) });
      origin = target;
    }
    return;
  }
  if (shape.shot) {
    if (p.type === "snowball") {
      const target = snowballTarget(s, c, { x: c.x + ax, y: c.y + ay });
      c.angle = target ? Math.atan2(target.x - c.x, target.y - c.y) : c.angle;
      p = { ...p, target: target?.seat };
    }
    const fan = p.type === "shards" || p.type === "tornado";
    for (const offset of fan ? fanAngles : [0]) {
      const speed = missileSpeed(c, p) * (p.stage === 2 ? 1.16 : 1);
      s.shots.push({
        ...p,
        born: s.t,
        damage:
          fan && p.type !== "tornado"
            ? Math.ceil(p.damage * (c.fixed ? 0.72 : 0.48))
            : p.damage,
        x: c.x,
        y: c.y,
        dx: Math.sin(c.angle + offset) * speed,
        dy: Math.cos(c.angle + offset) * speed,
        i,
        remaining: shape.range,
        turnAt: p.returnAfter
          ? Math.ceil(shape.range / speed) - p.returnAfter
          : undefined,
        life: Math.ceil(shape.range / speed),
      });
    }
    return;
  }
  const range =
    shape.line || shape.cone
      ? clearDistance(s, c, c.angle, shape.range)
      : shape.range;
  effect(s, c, p, p.type, range, p.basic ? 14 : 27);
  if (c.fixed && p.basic && shape.cone) redirect(s, c, shape, range, dx, dy);
  const beam = c.fixed && p.basic && p.type === "beam";
  if (beam) {
    const ray = s.effects.at(-1);
    Object.assign(ray, {
      team: c.team,
      owner: i,
      touched: 0,
      line: true,
      held: c.rayHeld,
      heals: c.skin === 2,
      finisher: p.finisher,
      width: shape.width,
      basic: true,
      damage: p.damage,
      born: s.t,
    });
    traceBeam(s, ray);
    if (c.skin === 13 && c.form) {
      for (const side of [-1, 1]) {
        const pt = echoPoint(s, c, side);
        const target = snowballTarget(s, c, { x: c.x + ax, y: c.y + ay });
        const echo = {
          ...ray,
          ...pt,
          type: "echoRay",
          held: false,
          line: true,
          touched: 0,
          size: 72,
          life: 12,
          total: 12,
          angle: target
            ? Math.atan2(target.x - pt.x, target.y - pt.y)
            : c.angle,
        };
        s.effects.push(echo);
        traceBeam(s, echo);
      }
    }
  }
  for (const t of s.cats) {
    const x = t.x - c.x,
      y = t.y - c.y,
      d = Math.hypot(x, y),
      front = x * dx + y * dy;
    if (beam) continue;
    if (!t.hp || !directedHit(shape, front, x * dy - y * dx, range)) continue;
    if (shape.cone && clearDistance(s, c, Math.atan2(x, y), d) < d) continue;
    if (t.team !== c.team && intercept(s, c.team, c, x, y)) continue;
    if (p.ids.includes(8) && !t.dummy && t.team !== c.team && !t.dodge) {
      t.vx = dx * 0.36;
      t.vy = dy * 0.36;
      t.push = p.basic ? 4 : 10;
    }
    if (p.type === "heal") {
      if (t.team === c.team) {
        restore(t, p.healing ?? 5 + n * 4 + (c.skin === 2 ? 4 : 0), c);
        t.burn = t.confuse = 0;
        t.haste = 150;
      }
      c.cd = 33;
    } else if (t.team === c.team && t !== c && p.ids.includes(2))
      restore(t, p.basic ? 4 : 10 + (c.skin === 2 ? 4 : 0), c);
    else hit(c, t, p);
  }
  if (shape.line || shape.cone) {
    const contact = intercept(s, c.team, c, dx, dy, range);
    if (contact) absorb(s, contact, p.damage);
  }
}
export const heatLimit = 6,
  heatWindow = 4 * 60,
  lockTicks = 3 * 60;
export const capacity = (c, index) =>
  c.skin === 3 && c.form && index === 0 ? 12 : heatLimit;
export function locked(c, code) {
  if (c.fixed) return c.slots[skillIndex(c, code)]?.lock !== 0;
  if (c.skin === 5 && Math.abs(code) === stoneCode) code = 4;
  return [...String(Math.abs(code))].some((k) => c.slots[k - 1]?.lock > 0);
}
// A short break after the basic becomes ready preserves the next burst.
// Physical button releases do not reset the count. Rollback snapshots include it.
// Additional recovery on a completed ranged string. Other weapons use their own cadence.
const finisherDelay = {
  0: 61,
  1: 72,
  4: 48,
  5: 12,
  6: 62,
  8: 47,
  9: 12,
  14: 50,
};
function basicRhythm(c, t) {
  const primary = c.slots[0];
  const finish = advanceChain(c, t);
  if (c.meleeLink === t) c.linkUntil = t + 48;
  if (!strings[c.skin] && c.chain === 2)
    primary.total = primary.lock = Math.max(30, primary.lock - 6);
  if (finish) {
    primary.lock += finisherDelay[c.skin] ?? 0;
    primary.total = primary.lock;
    c.cd = c.recovery = strings[c.skin] ? 38 : 27;
    c.recoil = strings[c.skin] ? 26 : 15;
  }
  c.resetChain = t + primary.lock + (finish ? 0 : 45);
}
function cool(c, t) {
  if (c.goldTime) {
    c.goldTime--;
    for (const slot of c.slots.slice(0, 2)) if (slot.lock > 1) slot.lock--;
  }
  if (c.chain && t >= c.resetChain) {
    c.chain = 0;
    c.linkUntil = 0;
  }
  if (c.fixed && c.skin === 6 && c.form && t % 3 === 0 && c.slots[0].lock > 1)
    c.slots[0].lock--;
  if (c.blessed && t % 2 === 0)
    for (const i of [1, 2]) if (c.slots[i].lock > 1) c.slots[i].lock--;
  if (c.fixed && c.boons & tempo && t % 5 === 0) {
    for (const i of [1, 2]) if (c.slots[i].lock > 1) c.slots[i].lock--;
  }
  for (const slot of c.slots) {
    if (slot.lock && !(c.delay && t % 5 === 0))
      slot.lock = Math.max(0, slot.lock - (!c.fixed && transformed(c) ? 4 : 1));
    while (slot.uses.length && slot.uses[0] <= t - heatWindow)
      slot.uses.shift();
  }
}
function charge(c, cast, t) {
  for (const key of String(Math.abs(cast))) {
    const slot = c.slots[key - 1];
    if (slot.lock) continue;
    slot.uses.push(t);
    if (slot.uses.length >= capacity(c, key - 1)) {
      slot.lock = lockTicks;
      slot.uses.length = 0;
    }
  }
}
// Summoned basics, waves and legacy spells can be emitted without a kit entry.
function projectilePriority(p) {
  return (
    p.clashRank ??
    (p.basic
      ? clashRank.basic
      : p.sky
        ? clashRank.utility
        : clashRank.secondary)
  );
}

// Waves use their actual oriented front, not a circular hitbox around the centre.
function waveClash(w, p) {
  if (p.type !== "tsunami")
    return wallEntry(
      w,
      p,
      w.dx - p.dx,
      w.dy - p.dy,
      p.size || shotRadius(p.type),
    );
  const angle = w.angle - p.angle;
  const sin = Math.abs(Math.sin(angle)),
    cos = Math.abs(Math.cos(angle));
  for (const [a, b] of [
    [w, p],
    [p, w],
  ]) {
    const x = a.x - b.x,
      y = a.y - b.y,
      u = Math.sin(a.angle),
      v = Math.cos(a.angle);
    if (
      Math.abs(x * u + y * v) > wallDepth * (1 + cos) + b.size * sin ||
      Math.abs(x * v - y * u) > a.size + b.size * cos + wallDepth * sin
    )
      return Infinity;
  }
  return 0;
}
function advanceWave(s, e) {
  const owner = s.cats[e.owner];
  if (stopMissile(s, owner, { ...e, x: e.x + e.dx, y: e.y + e.dy })) {
    e.life = 1;
    return false;
  }
  e.x += e.dx;
  e.y += e.dy;
  if (
    owner.skin === 14 &&
    !e.gathered &&
    s.effects.some(
      (zone) =>
        zone.type === "sandstorm" &&
        zone.owner === e.owner &&
        Math.hypot(zone.x - e.x, zone.y - e.y) <= zone.size,
    )
  ) {
    e.gathered = true;
    e.size *= 1.35;
  }

  return true;
}
// Resolve contact only after opposing projectiles have had a chance to clash.
function sweep(s, e) {
  const wave = e.type === "tsunami",
    owner = s.cats[e.owner];
  for (const [i, t] of s.cats.entries()) {
    if (
      !t.hp ||
      (t.team === e.team && (!wave || t === owner)) ||
      t.dodge ||
      s.t - (e.lastPulse[i] ?? -1000) < (wave ? e.total : 36)
    )
      continue;
    const contact = wallOverlap(e, t, bandMargin);
    if (
      !contact ||
      clearDistance(
        s,
        e,
        Math.atan2(t.x - e.x, t.y - e.y),
        Math.hypot(t.x - e.x, t.y - e.y),
      ) +
        0.001 <
        Math.hypot(t.x - e.x, t.y - e.y)
    )
      continue;
    e.lastPulse[i] = s.t;
    if (t.team === e.team) {
      if (owner.skin === 14) continue;
      restore(t, e.finisher ? 8 : 4, owner);
      continue;
    }
    const burst =
      wave &&
      !e.reflected &&
      owner.skin === 0 &&
      t.lift &&
      t.bubbleOwner === owner.seat &&
      t.bubbleUntil >= s.t;
    const before = t.hits;
    hit(owner, t, e);
    if (
      e.gathered &&
      !e.rebate &&
      t.hits > before &&
      owner.hp &&
      owner.slots[1].lock
    ) {
      e.rebate = true;
      owner.slots[1].lock = Math.max(0, owner.slots[1].lock - 60);
      signal(owner, "Caixão −1 s");
    }
    if (burst && !e.rescued && t.hits > before) {
      e.rescued = true;
      t.bubbleUntil = 0;
      for (const ally of s.cats)
        if (
          ally.team === owner.team &&
          Math.hypot(ally.x - owner.x, ally.y - owner.y) <= 6
        )
          restore(ally, 10, owner);
      flourishHit(s, owner, owner);
    }
    if (!t.dummy) {
      t.push = wave ? (e.finisher ? 10 : 5) : 8;
      t.vx = wave ? e.dx * 0.45 : Math.sin(e.angle) * 0.39;
      t.vy = wave ? e.dy * 0.45 : Math.cos(e.angle) * 0.39;
    }
  }
}
export const armingTicks = { icebud: 30, briar: 15, tremor: 21 };
function trigger(s, e) {
  const age = e.total - e.life;
  if (e.triggered || age < armingTicks[e.type]) return;
  const owner = s.cats[e.owner],
    shock = e.type === "tremor";
  if (shock && age !== armingTicks.tremor) return;
  for (const t of s.cats) {
    if (!t.hp || t.dodge || t.team === owner.team) continue;
    const dx = t.x - e.x,
      dy = t.y - e.y,
      d = Math.hypot(dx, dy);
    if (
      d > e.size + bodyRadius ||
      clearDistance(
        s,
        { x: e.x, y: e.y, team: owner.team },
        Math.atan2(dx, dy),
        d,
      ) +
        0.001 <
        d
    )
      continue;
    hit(owner, t, { ...e, damage: shock ? 7 : e.type === "icebud" ? 3 : 6 });
    if (shock) continue;
    if (e.type === "icebud")
      t.freeze = Math.max(t.freeze, t.skin === 8 ? 9 : 18);
    else if (!t.snareResist) {
      t.snare = 36;
      t.snareResist = 180;
    }
    e.triggered = true;
    e.life = 1;
    effect(s, e, e, "spark", e.size, 18);
    break;
  }
}
export const echoTicks = 240;
export const echoReady = (s, c) =>
  s.mode === 0 &&
  !s.practice &&
  c.fixed &&
  !c.echoUsed &&
  c.hp > 0 &&
  c.hp <= c.max * 0.35;
// Only visible windups that threaten the current position. Do not predict inputs.
export function imminent(s, me) {
  const c = s.cats[me];
  if (!c?.hp || s.end) return;
  let best;
  const warn = (name, remaining, owner, x) => {
    if (remaining > 0 && (!best || remaining < best.remaining))
      best = { name, remaining, x, id: owner + "-" + (s.t + remaining) };
  };
  for (const e of s.effects) {
    const attacker = s.cats[e.owner];
    if (!attacker || attacker.team === c.team) continue;
    const age = e.total - e.life;
    if (
      e.type === "lances" &&
      e.target === me &&
      attacker.channelEnd === e.release
    )
      warn("Lanças", e.release - s.t, e.owner, attacker.x);
    if (
      !["comet", "bubble", "leap"].includes(e.type) ||
      Math.hypot(e.x - c.x, e.y - c.y) > e.size + bodyRadius
    )
      continue;
    if (e.type === "comet")
      warn(e.electric ? "Raio" : "Meteoro", meteorWarning - age, e.owner, e.x);
    if (e.type === "bubble") warn("Bolha", bubbleWarning - age, e.owner, e.x);
    if (e.type === "leap") warn("Salto", leapTicks - age, e.owner, attacker.x);
  }
  for (const a of s.cats) {
    if (!a.windup || !a.hp || a.team === c.team) continue;
    const dx = c.x - a.x,
      dy = c.y - a.y,
      d = Math.hypot(dx, dy);
    if (
      d <= reachFor(a.skin) &&
      dx * Math.sin(a.strikeAngle) + dy * Math.cos(a.strikeAngle) >=
        d * Math.cos(a.skin === 9 ? thrustAngle : meleeHalfAngle) &&
      clearDistance(s, a, Math.atan2(dx, dy), d) >= d
    )
      warn("Finalizador", a.windup, a.seat, a.x);
  }
  return best;
}

function perfect(c) {
  if (!c.fixed || c.tick - c.perfectAt < 240) return;
  c.perfectAt = c.tick;
  c.counterUntil = c.tick + 135;
  signal(c, "Esquiva perfeita");
}
function startRoll(s, c, x, y, ax, ay) {
  c.rollAt = s.t;
  c.rollX = c.x;
  c.rollY = c.y;
  if (imminent(s, c.seat)?.remaining <= 9) perfect(c);

  let angle = ax || ay ? Math.atan2(ax, ay) : c.angle,
    distance = rollDistance;
  if (echoReady(s, c)) {
    c.echoUsed = true;
    c.echoStart = s.t;
    c.echo = echoTicks;
    c.echoX = c.x;
    c.echoY = c.y;
    signal(c, "Nona Vida");
  }
  c.vx = (Math.sin(angle) * distance) / rollTicks;
  c.vy = (Math.cos(angle) * distance) / rollTicks;
  c.angle = angle;
}
function recoverEcho(s, c) {
  if (!c.echo || c.echo > echoTicks - 39 || c.rolling || !c.hp) return;
  const x = c.echoX - c.x,
    y = c.echoY - c.y;
  const d = Math.hypot(x, y);
  if (d > 1.3 || clearDistance(s, c, Math.atan2(x, y), d) < d) return;
  c.echo = 0;
  c.slots[2].lock = 0;
  c.burn = c.slow = c.heavySlow = c.confuse = c.wet = 0;
  c.flare = 25;
  signal(c, "Renovo");
}
// Branches modify the path, never the duration of invulnerability.
function stride(c, x, y) {
  if (!c.fixed) return 1;
  if (c.rolling) {
    const phase = (rollTicks - c.rolling + 0.5) / rollTicks;
    // Each curve averages one over the whole roll.
    return (
      1 -
      0.3 * Math.cos(2 * Math.PI * phase) +
      0.58 *
        [
          0.26, 0.49, -0.18, 0.53, 0.35, -0.45, 0.18, 0.46, -0.32, -0.08, 0.09,
          0.57, 0.29, -0.11, 0.12, 0.39, 0.43, -0.24, 0.14, 0.23,
        ][c.skin] *
        (1 - 2 * phase)
    );
  }
  if (!c.dodge || !(x || y) || ![0, 4].includes(c.skin)) return 1;
  const a = Math.atan2(c.vx, c.vy),
    delta = Math.atan2(x, y) - a;
  const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
  const limit = c.skin === 4 ? 0.17 : 0.065;
  const heading = a + Math.max(-limit, Math.min(limit, turn));
  c.vx = (Math.sin(heading) * airDistance) / 11;
  c.vy = (Math.cos(heading) * airDistance) / 11;
  return 1;
}
function contactMove(s, c) {
  if (!c.fixed || c.rolling) return;
  if (c.skin === 7 && c.dodge) {
    for (const t of s.cats) {
      if (!canMark(s, c, t, 2.3)) continue;
      const dx = t.x - c.x,
        dy = t.y - c.y;
      if (dx * c.vx + dy * c.vy <= 0) continue;
      c.dodge = 0;
      signal(c, "Emboscada");
      return;
    }
  }
}
export const twisterTicks = 60;
export const uppercutTicks = 30;
export const liftHeight = (t, twister = false, uppercut = false) =>
  uppercut
    ? 2.36 * Math.sin(Math.PI * Math.max(0, Math.min(1, t / uppercutTicks)))
    : (twister ? 2.45 : 1.7) *
      Math.max(
        0,
        Math.min(1, t / 10, ((twister ? twisterTicks : 91) - t) / 10),
      );
export const lanceWindup = 45,
  lanceGap = 7,
  bubbleWarning = 36,
  meteorWarning = 42;
function interruptLances(c) {
  c.channelEnd = 0;
  c.casting = 0;
  c.cd = c.recovery = 12;
  signal(c, "Interrompido");
}
function meteorWave(s, field, wave) {
  const caster = s.cats[field.owner];
  const enemies = s.cats.filter((t) => t.hp && t.team !== caster.team).length;
  const electric = caster.skin === 4;
  const damage = Math.round((electric ? 11 : 13) / Math.max(1, enemies ** 0.8));
  for (const t of s.cats) {
    if (!t.hp || t.team === caster.team) continue;
    // Snapshot a landing point and a second, offset one. Neither follows the dodge.
    const dx = t.x - (t.observedX ?? t.x),
      dy = t.y - (t.observedY ?? t.y);
    const angle =
      Math.hypot(dx, dy) > 0.2 ? Math.atan2(dx, dy) : wave * 2.4 + t.seat;
    for (const d of [0, 4.65]) {
      const a = angle + Math.sin(wave * 2.4 + t.seat) * 0.58;
      const pos = {
        x: t.x + Math.sin(a) * d,
        y: t.y + Math.cos(a) * d,
        angle: a,
      };
      if (Math.hypot(pos.x, pos.y) > arenaSize(s)) continue;
      effect(
        s,
        pos,
        electric ? { ids: [8, 1], color: "#aeecff" } : field,
        "comet",
        3,
        meteorWarning + 16,
      );
      s.effects.at(-1).electric = electric;
      Object.assign(s.effects.at(-1), { owner: caster.seat, damage });
    }
  }
}
function elementalTick(s, e) {
  const age = e.total - e.life,
    c = s.cats[e.owner];
  if (e.type === "bubble" || e.type === "fountain") {
    const bubble = e.type === "bubble";
    if (bubble ? age !== bubbleWarning : age % 30 !== 15) return;
    for (const t of s.cats) {
      if (
        !t.hp ||
        Math.hypot(t.x - e.x, t.y - e.y) > e.size + (bubble ? bodyRadius : 0)
      )
        continue;
      if (!bubble) {
        if (t.team === c.team) restore(t, 4, c);
      } else if (t.team !== c.team && !t.dodge) {
        hit(c, t, e);
        t.uppercut = false;
        t.twister = false;
        t.lift = 91;
        t.bubbleOwner = e.owner;
        t.bubbleUntil = s.t + 90;
        t.push = t.glide = 0;
        signal(t, "Suspenso");
      }
    }
    return;
  }
  if (e.type === "lances") {
    const t = s.cats[e.target];
    if (!t.hp || (!e.released && (!c.hp || c.channelEnd !== e.release))) {
      e.life = 1;
      if (!e.released && c.channelEnd === e.release) interruptLances(c);
      return;
    }
    if (age < lanceWindup) return;
    if (!e.released) {
      e.released = true;
      c.channelEnd = 0;
      e.x = c.x;
      e.y = c.y;
    }
    if ((age - lanceWindup) % lanceGap || age >= lanceWindup + 5 * lanceGap)
      return;
    const cover = intercept(s, c.team, e, t.x - e.x, t.y - e.y);
    if (cover) {
      absorb(s, cover, e.damage);
      return;
    }
    const before = t.hits;
    const ignite =
      e.primed &&
      age === lanceWindup + 4 * lanceGap &&
      (e.landed & (e.landed - 1)) !== 0;
    hit(c, t, ignite ? { ...e, damage: e.damage + 9 } : e);
    if (t.hits > before) {
      if (ignite) {
        flourishHit(s, c, t);
        effect(s, t, e, "detonate", 2.1, 17);
      }
      const j = (age - lanceWindup) / lanceGap;
      e.landed |= 1 << j;
      effect(s, t, e, "lanceHit", j === 4 ? 2.4 : 1.55, 16);
      s.effects.at(-1).last = j === 4;
    }
    return;
  }
  if (e.type === "starfall") {
    if (age % 40 === 0) meteorWave(s, e, age / 40);
    return;
  }
  const ice = e.type === "whiteout";
  if (ice ? age % 42 !== 24 : age !== meteorWarning) return;
  if (!ice)
    effect(s, e, e, e.electric ? "lightstrike" : "detonate", e.size, 22);
  for (const t of s.cats) {
    if (
      !t.hp ||
      t.team === c.team ||
      t.dodge ||
      Math.hypot(t.x - e.x, t.y - e.y) > e.size + bodyRadius
    )
      continue;
    // Overlapping impacts of the same volley only count once per opponent.
    const key = "hit" + t.seat;
    if (!ice && t["meteor" + e.owner] === s.t) continue;
    const before = t.hits;
    hit(c, t, { ...e, damage: ice ? 10 : e.damage });
    if (t.hits === before) continue;
    if (!ice) {
      t["meteor" + e.owner] = s.t;
      stunTarget(t, e.electric ? 15 : 21);
      signal(t, "Atordoado");
    } else {
      e[key] = ((e[key] || 0) + 1) % 3;
      if (!e[key]) {
        t.freeze = 91;
        signal(t, "Congelado");
      } else signal(t, "Nevasca " + e[key] + "/3");
    }
  }
}
// The jig has its own flight path. Only terrain and hostile walls intercept a beat.
function playNote(s, c, e, beat) {
  const solo = e.type === "jig",
    t = s.cats[e.target];
  if (!c.hp || (solo && (!t?.hp || beat >= jigNotes))) return;
  const angle = solo ? Math.atan2(t.x - c.x, t.y - c.y) : e.angle;
  const speed = (solo ? 0.72 : 0.51) * projectilePace;
  const note = {
    type: solo ? "jigNote" : "note",
    clashRank: solo ? clashRank.ultimate : clashRank.basic,
    i: c.seat,
    ids: [11],
    color: beat % 2 ? "#91f9d9" : "#ffc0d6",
    born: s.t,
    x: c.x,
    y: c.y,
    dx: speed * Math.sin(angle),
    dy: speed * Math.cos(angle),
    damage: solo ? jigDamage / jigNotes : 4,
    basic: !solo,
    target: e.target,
    remaining: radius * 2,
    life: 150,
    beat,
  };
  s.shots.push(note);
}
function concert(s, e) {
  const c = s.cats[e.owner],
    age = e.total - e.life;
  if (e.type === "jig" || e.type === "trill") {
    const gap = e.type === "jig" ? jigBeat : 6;
    if (
      !c.hp ||
      (e.type === "trill" && (c.stun || c.freeze || c.rolling || c.lift))
    ) {
      e.life = 1;
      return;
    }
    if (age % gap === 1) playNote(s, c, e, Math.floor(age / gap));
    return;
  }
  const thor = e.type === "thor";
  const beat = (age - thorStart) / thorGap;
  if (thor && (beat < 0 || beat >= thorHits || !Number.isInteger(beat))) return;
  for (const t of s.cats) {
    if (
      !t.hp ||
      t.team === c.team ||
      t.dodge ||
      Math.hypot(t.x - e.x, t.y - e.y) > e.size + bodyRadius
    )
      continue;
    if (!thor) {
      if (!t.clarity && !superArmor(t)) {
        t.confuse = 49;
        t.clarity = 180;
        signal(t, "Desorientado");
      }
      if (age % 30 !== 18) continue;
    }
    const before = t.hits;
    hit(c, t, { ...e, beat, damage: thor ? 48 / thorHits : 5 });
    if (thor && t.hits > before) {
      if (!t.blind) signal(t, "Cegueira");
      t.blind = 91;
      if (!superArmor(t)) t.slow = Math.max(t.slow, 16);
    }
  }
}
function flyNote(s, p) {
  const c = s.cats[p.i],
    t = s.cats[p.target];
  if (!t?.hp) return false;
  const dx = t.x - p.x,
    dy = t.y - p.y,
    d = Math.hypot(dx, dy),
    k = Math.min(1, (0.72 * projectilePace) / (d || 1));
  p.dx = dx * k;
  p.dy = dy * k;
  p.x += p.dx;
  p.y += p.dy;
  if (stopMissile(s, c, p)) return false;
  p.arrived = k === 1;
  return true;
}
// Recovery gates the next action, independent of the spell cooldown.
// Aimed commitments (lances, hook and leap) keep their own active frames.
const recoveryFrames = {
  mist: 8,
  yin: 10,
  bomb: 25,
  warp: 10,
  elixir: 7,
  cage: 21,
  coffin: 24,
  sandstorm: 22,
  bubble: 24,
  firewall: 30,
  fountain: 14,
  aurora: 9,
  sun: 25,
  moon: 21,
  void: 20,
  tornado: 23,
  windride: 8,
  copse: 20,
  snowball: 24,
  leap: leapTicks + 1,
};
export function matchMvp(s) {
  if (!(s.end > 0)) return;
  const winners = s.cats.filter((c) => c.team === s.end - 1);
  const score = (c) => c.dealt + c.allyHealing + c.blocked;
  return winners.sort(
    (a, b) =>
      score(b) - score(a) || (b.kills || 0) - (a.kills || 0) || a.seat - b.seat,
  )[0];
}
export function step(s, inputs) {
  if (s.end) return;
  s.t++;
  for (const c of s.cats) {
    c.tick = s.t;
    // Age these before any new contact, even for the last seat.
    if (c.stun) c.stun--;
    if (c.poise) c.poise--;
    if (c.sandHold) c.sandHold--;
    if (c.hidden) c.hidden--;
    if (c.cage) c.cage--;
    if (c.exposed) c.exposed--;
    if (c.delay) c.delay--;
    if (c.hp && c.poison) {
      c.poison--;
      if (!--c.venomTick) {
        hurt(c, 2, s.cats[c.poisoner]);
        c.venomTick = 30;
      }
    }

    // Two staggered samples keep bot vision 6–11 ticks behind movement.
    // Store scalar coordinates so rollback never mutates an older sample.
    if (c.fixed && (s.t - 1) % 6 === 0) {
      c.observedX = c.sampleX ?? c.x;
      c.observedY = c.sampleY ?? c.y;
      c.sampleX = c.x;
      c.sampleY = c.y;
    }
  }
  // Process all sources before movement so tick timing is independent of seat order.
  for (const c of s.cats) {
    if (!c.hp || !c.bleeds) continue;
    for (const [owner, wound] of Object.entries(c.bleeds)) {
      if (s.t === wound.next) {
        hurt(c, wound.damage ?? 5, s.cats[owner]);
        c.bleeds[owner] = { ...wound, next: s.t + 30 };
      }
      if (s.t >= wound.until) {
        if (wound.next) c.bleed--;
        delete c.bleeds[owner];
      }
      if (!c.hp) break;
    }
  }
  spawn(s);
  climate(s);
  for (const e of s.effects) if (e.life === 1) plantBriar(s, e);
  s.effects = s.effects.filter((e) => --e.life > 0);
  for (const e of [...s.effects]) {
    if (e.extra) {
      extraTick(s, e);
      continue;
    }
    if (["reel", "jig", "thor", "trill"].includes(e.type)) {
      concert(s, e);
      continue;
    }
    if (e.spin) {
      const owner = s.cats[e.owner];
      if (
        !owner.hp ||
        owner.rolling ||
        owner.captive != null ||
        owner.stun ||
        owner.freeze ||
        owner.lift ||
        owner.action !== e.type
      ) {
        e.life = 1;
        e.cancelled = true;
        owner.spinFrames = 0;
        continue;
      }
      e.x = owner.x;
      e.y = owner.y;
      meleeContact(
        s,
        owner,
        arenaSpell(owner.skin, kits[owner.skin][0].code),
        e,
      );
    }
    if (e.type === "salvo" && [10, 20].includes(e.total - e.life)) {
      const c = s.cats[e.owner];
      if (c.hp) launchMoon(s, c, arenaSpell(3, 11), e.angle);
    }
    if (e.type === "beam" && e.line) {
      const age = s.t - e.born;
      const cmd = inputs[e.owner];
      if (
        e.held &&
        (cmd[5] !== -1 ||
          !s.cats[e.owner].hp ||
          s.cats[e.owner].stun ||
          s.cats[e.owner].freeze ||
          s.cats[e.owner].lift)
      ) {
        e.life = 1;
        continue;
      }
      if (age < beamTicks && !e.held) traceBeam(s, e);
      if (age === beamTicks && !e.fork && !e.touched)
        s.cats[e.owner].missAt = s.t;
    }
    if (
      e.type === "bubble" ||
      e.type === "fountain" ||
      e.type === "lances" ||
      e.type === "starfall" ||
      e.type === "whiteout" ||
      e.type === "comet"
    )
      elementalTick(s, e);
    if (e.type === "wall" && e.ids?.includes(0))
      for (const t of s.cats)
        if (
          t.hp &&
          t.team !== e.team &&
          !t.dodge &&
          wallOverlap(e, t, bodyRadius + 0.21)
        )
          t.slow = Math.max(t.slow, t.skin === 8 ? 55 : 109);
    if (e.type === "firewall" && e.hp) sweep(s, e);
    if (armingTicks[e.type]) trigger(s, e);
    if (areas.includes(e.type)) pulse(s, e);
    if (e.type === "mark" && e.life === 12) {
      const t = s.cats[e.target],
        owner = s.cats[e.owner];
      if (!t.hp || t.dodge) continue;
      const cover = intercept(
        s,
        owner.team,
        owner,
        t.x - owner.x,
        t.y - owner.y,
      );
      if (cover) {
        absorb(s, cover, e.damage);
        continue;
      }
      const before = t.hits;
      hit(owner, t, e);
      if (e.root && t.hits !== before && !t.snareResist) {
        t.snare = 39;
        t.snareResist = 180;
      }
    }
  }
  s.cats.forEach((c, i) => {
    if (!c.hp) return;
    for (const k of [
      "snare",
      "snareResist",
      "moon",
      "reactionTime",
      "healTime",
      "blessing",
      "wind",
      "recoil",
      "fury",
      "whirl",
      "brittle",
      "lift",
      "scent",
      "ultimate",
      "rollCD",
      "pounceCD",
      "aurora",
      "echo",
      "flare",
      "shatter",
      "haste",
      "proc",
      "cd",
      "hit",
      "slow",
      "heavySlow",
      "tempo",
      "electric",
      "palmArmor",
      "blind",
      "resonance",
      "confuse",
      "clarity",
      "wet",
      "freeze",
      "burn",
      "ward",
    ])
      if (c[k] && !(c.delay && s.t % 5 === 0 && k === "ultimate")) c[k]--;

    if (c.fixed && c.energy != null && s.t >= c.rechargeAt) {
      c.energy = Math.min(
        energyMax(c),
        c.energy + (c.skin === 13 ? 1.2 : 0.75),
      );
      if (c.energy >= 45) c.exhausted = false;
    }
    if (c.fixed && c.skin === 6 && c.form && c.form % 60 === 59) {
      for (const t of s.cats)
        if (t.hp) {
          if (t.team === c.team) restore(t, t === c ? 5 : 8, c);
          else if (!t.dodge) hit(c, t, { ids: [5], damage: 5, petals: true });
        }
    }
    if (c.aurora && c.aurora % 60 === 1)
      restore(c, c.auroraHeal, s.cats[c.auroraOwner]);
    if (!c.ward) c.guard = 0;
    if (
      c.whirl &&
      (c.stun || c.freeze || c.lift || c.captive != null || c.rolling)
    )
      c.whirl = 0;
    if (!c.lift && c.uppercut) c.uppercut = false;
    if (c.burn && c.burn % 22 === 0) hurt(c, 1, s.cats[c.burnOwner]);
    c.casting = Math.max(0, (c.casting || 0) - 1);
    c.moving = false;
    if (superArmor(c)) resistControl(c);
    if (c.dummy) return;
    if (c.yinStart && s.t - c.yinStart < 360) yinPulse(s, c);
    cool(c, s.t);
    if (c.ninjaCharge || c.ninjaDash) {
      ninjaMove(s, c, inputs[i]);
      return;
    }
    if (c.spirit) {
      gatherSpirit(s, c);
      return;
    }
    if (c.kiBeam) {
      kiChannel(s, c, inputs[i]);
      return;
    }
    if (c.rushing) {
      staffRush(s, c);
      return;
    }
    if (c.sandHold || c.sandCast) {
      c.push = c.glide = 0;
      return;
    }
    if (c.captive != null || c.grabbing != null) return;
    if (c.hookAt) {
      if (!c.hp) {
        c.hookAt = 0;
        return;
      }
      const marked = s.cats[c.hookTarget];
      if (marked) c.angle = Math.atan2(marked.x - c.x, marked.y - c.y);
      if (s.t >= c.hookAt) {
        c.hookAt = 0;
        if (!startGrab(s, c, Math.sin(c.angle), Math.cos(c.angle), true))
          c.missAt = s.t;
      }
      return;
    }
    if (!c.leap) collect(s, c);
    if (c.windup) {
      if (c.freeze || c.lift || c.push || c.stun || !c.hp) {
        c.windup = c.casting = 0;
        signal(c, "Interrompido");
      } else if (!--c.windup) {
        c.angle = c.strikeAngle;
        launch(
          s,
          c,
          i,
          arenaSpell(c.skin, kits[c.skin][0].code),
          Math.sin(c.angle),
          Math.cos(c.angle),
          true,
        );
      }
    }

    if (c.pouncing && (c.freeze || c.push || c.snare || c.dodge)) {
      c.glide = 0;
      c.pouncing = false;
    }
    if (
      !superArmor(c) &&
      c.channelEnd &&
      (c.freeze || c.stun || c.lift || c.push)
    )
      interruptLances(c);
    if (c.fixed && c.skin === 7 && c.form) {
      if (c.stun || c.freeze || c.lift || c.push)
        c.form = c.hunt = c.frenzy = 0;
      else {
        bloodRush(s, c);
        return;
      }
    }
    if (c.leap) {
      flyKnight(s, c);
      return;
    }
    // Apply the impulse during hitstun, with normal terrain constraints.
    if (!c.hp || c.freeze || c.lift || (c.stun && !c.push)) return;
    const [x, y, aimX, aimY, input] = inputs[i];
    // Blood can weave the self-buff into recovery without cancelling the attack.
    const weave =
      c.fixed &&
      c.skin === 7 &&
      input === kits[7][2].code &&
      c.cd &&
      !c.rolling &&
      !c.stun &&
      !c.slots[2].lock;
    if (weave) {
      c.fury = 360;
      c.slots[2].lock = c.slots[2].total = Math.ceil(
        kits[7][2].ticks * (c.buff === 1 ? 0.7 : 1),
      );
      c.skyCast = false;
      signal(c, "Caçada");
    }
    const command =
        c.pouncing && input !== rollCode
          ? c.armor
            ? meleeCode
            : kits[c.skin][0].code
          : weave
            ? 0
            : input,
      cast =
        c.skin === 5 && Math.abs(command) === stoneCode
          ? Math.sign(command) * 4
          : command,
      originX = c.x,
      originY = c.y;
    // Roll is a single input, just like a cast. Store the direction so a
    // late correction or a change in cursor position cannot bend the arc.
    if (
      !c.recoil &&
      cast === rollCode &&
      !c.rollCD &&
      !c.snare &&
      !c.push &&
      !c.dodge
    ) {
      if (c.channelEnd) interruptLances(c);
      startRoll(s, c, x, y, aimX, aimY);
      c.rollCD = rollCooldown;
      c.rolling = rollTicks;
      c.dodge = rollTicks;

      c.castTick = s.t;
      c.casting = 0;
      c.action = "dash";
      effect(
        s,
        c,
        { color: classes[c.skin][1], ids: [8] },
        "dash",
        2,
        rollTicks,
      );
      s.effects.at(-1).owner = i;
    }
    const v =
      ((c.fixed ? 0.85 : 1) *
        (builds[c.skin].speed / 100) *
        (c.channelEnd
          ? 0.25
          : c.windup
            ? 0.73
            : c.recoil && c.fixed
              ? 0.8
              : 1) *
        (c.snare ? 0 : 1) *
        (c.stormDrag ? 0.82 : 1) *
        (c.confuse ? -1 : 1) *
        (c.cuirassUntil >= s.t || c.tempo ? 1.3 : 1) *
        (c.mistUntil > s.t ? 1.3 : 1) *
        (c.goldTime ? 1.25 : 1) *
        (c.hidden ? 1.35 : 1) *
        (c.fury ? 1.2 : c.haste ? 1.18 : 1) *
        (c.buff === 4 ? 1.25 : 1) *
        (c.skin === 4 && c.proc ? 1.25 : 1) *
        (c.heavySlow
          ? 0.17 * 0.35
          : c.slow
            ? pounceRange[c.skin]
              ? 0.14
              : c.instinct
                ? 0.125
                : 0.088
            : 0.17)) /
      Math.max(1, Math.hypot(x, y));
    c.moving = !!(x || y);
    if (c.dodge || c.push || c.snare) {
      c.glide = 0;
    }
    if (c.wind && !c.dodge && !c.push && !c.snare) {
      const a = x || y ? Math.atan2(x, y) : c.windAngle;
      c.windAngle = a;
      c.x += Math.sin(a) * 0.38;
      c.y += Math.cos(a) * 0.38;
      c.moving = true;
    } else if (c.glide) {
      c.glide--;
      c.x += c.glideX;
      c.y += c.glideY;
      c.moving = true;
    } else if (c.dodge || c.push) {
      const speed = stride(c, x, y);
      c.x += c.vx * speed;
      c.y += c.vy * speed;
      if (c.dodge) c.dodge--;
      else c.push--;
    } else {
      if (c.stormDrag && c.moving && !c.snare) {
        c.x += 0.032 * Math.sin(s.t / 33);
        c.y += 0.022 * Math.cos(s.t / 33);
      }
      c.x += x * v;
      c.y += y * v;
    }
    for (const tree of coverFor(s)) separate(c, tree);
    const d = Math.max(1, Math.hypot(c.x, c.y) / arenaSize(s));
    c.x /= d;
    c.y /= d;
    resolveWalls(s, c);
    if (c.wind && !c.dodge && !c.stun) {
      for (const t of s.cats) {
        if (!t.hp || t.team === c.team || t.dodge || c.swept & (1 << t.seat))
          continue;
        const dx = t.x - c.x,
          dy = t.y - c.y,
          d = Math.hypot(dx, dy);
        if (d > 2.3 || clearDistance(s, c, Math.atan2(dx, dy), d) < d) continue;
        c.swept |= 1 << t.seat;
        hit(c, t, { ids: [8], damage: 12 });
        if (!t.dummy) {
          t.vx = 0.48 * Math.sin(c.windAngle);
          t.vy = 0.48 * Math.cos(c.windAngle);
          t.push = 9;
        }
      }
    }
    if (c.stun || c.windup) return;
    contactMove(s, c);

    recoverEcho(s, c);
    if (!c.fixed && c.dodge && !c.rolling && c.skin === 4) {
      for (const e of s.effects) {
        if (e.owner !== i || e.ridden) continue;
        if (
          e.type === "cyclone" &&
          Math.hypot(e.x - c.x, e.y - c.y) <= e.size
        ) {
          e.ridden = true;
          c.slots[2].lock = 0;
          signal(c, "Asa livre");
        }
      }
    }
    if (c.rolling) {
      c.pouncing = false;
      c.rolling--;
      return;
    }
    const ax = aimX - (c.x - originX),
      ay = aimY - (c.y - originY);
    if (c.fixed && isRay(c) && !c.dodge) {
      c.rayHeld = inputs[i][5] === -1;
      if (c.rayHeld || command === 1) {
        beamInput(s, c, i, ax, ay);
        if (command === 1) return;
      }
    }

    if (c.pouncing) {
      if (c.glide) return;
      c.pouncing = false;
      if (
        c.skin === 7 &&
        !canAutoClaw(s, c, Math.sin(c.angle), Math.cos(c.angle))
      )
        return;
    } else if (
      c.fixed &&
      !c.cd &&
      !c.slots[0].lock &&
      command === (c.armor ? meleeCode : kits[c.skin][0].code) &&
      pounce(s, c, i, ax, ay)
    )
      return;
    else if (c.moving && !cast && !c.casting && (!c.fixed || !(ax || ay)))
      c.angle = Math.atan2(x * v, y * v);
    else if (ax || ay) c.angle = Math.atan2(ax, ay);
    if (c.fixed && c.skin === 12 && c.form) return;
    if (!c.fixed && c.skin === 6 && c.form) natureBeam(s, c, ax, ay);
    if (
      cast === meleeCode &&
      c.armor &&
      !c.cd &&
      (!c.fixed || !c.slots[0].lock)
    ) {
      c.skill = 0;
      crush(s, c);
      if (c.fixed) {
        c.slots[0].lock = c.slots[0].total = 54;
        basicRhythm(c, s.t);
        if (c.chain !== 3) c.cd = c.recovery = 25;
      }
      return;
    }
    if (
      cast === 10 &&
      (!c.fixed || !c.cd || (c.skin === 9 && c.airLink > s.t && !c.windup)) &&
      !c.ultimate &&
      !c.armor &&
      !c.form
    ) {
      if (
        c.fixed &&
        [15, 17].includes(c.skin) &&
        !beginStaffRush(s, c, ax, ay)
      ) {
        signal(c, "Sem alvo");
        return;
      }
      if (c.fixed && [5, 9].includes(c.skin) && !startGrab(s, c, ax, ay)) {
        signal(c, "Sem alvo para agarrar");
        return;
      }
      if (c.fixed && c.skin === 16) {
        const mark = selectTarget(s, c, { x: c.x + ax, y: c.y + ay }, 40);
        if (mark.id == null) {
          signal(c, "Sem alvo");
          return;
        }
        volleyShot(
          s,
          c,
          {
            type: "blackSun",
            clashRank: clashRank.ultimate,
            color: "#b76aff",
            ids: [14],
            damage: meteorDamage(16),
            slam: true,
            target: mark.id,
          },
          c.angle,
        );
      }
      special(s, c, i, ax, ay);
      if (c.fixed) {
        c.cd = c.recovery = c.skin === 5 ? 60 : 23;
        if (!c.slots[0].lock) c.chain = 0;
      }
      return;
    }
    if (
      cast &&
      !c.cd &&
      (allowed(c.skin, cast) || (c.fixed && cast === skyCode)) &&
      !locked(c, command) &&
      (c.fixed ||
        [...String(Math.abs(cast))].reduce(
          (q, k) => combine(c.skin, q, k),
          "",
        ) === String(Math.abs(cast)))
    ) {
      const magic = c.fixed
          ? arenaSpell(c.skin, command)
          : spell(c.skin, command),
        target = inputs[i][5];
      if (
        magic.type === "mark" &&
        (!Number.isInteger(target) ||
          !canMark(s, c, s.cats[target], magic.range))
      )
        return;
      if (
        (magic.blink ||
          magic.type === "warp" ||
          magic.type === "dash" ||
          magic.type === "leap" ||
          (c.fixed && mobilityE(c.skin, command))) &&
        (c.snare || c.push || c.dodge)
      )
        return;
      if (magic.type === "whirlwind" && (c.exhausted || c.energy < whirlBeat))
        return;
      if (magic.guided) {
        const t = s.cats[target];
        c.angle = Math.atan2(t.x - c.x, t.y - c.y);
        c.skill = 0;
        c.castTick = s.t;
        c.action = "missile";
        c.glow = magic.color;
        c.casting = 19;
        const slot = c.slots[0],
          ticks = c.electric
            ? 11
            : c.form && c.skin === 3
              ? 9
              : c.buff === 1
                ? 17
                : kits[c.skin][0].ticks;
        slot.total = slot.lock = ticks;
        c.cd = c.recovery = c.electric || (c.skin === 3 && c.form) ? 4 : 8;
        c.recoil = c.form ? 3 : 6;
        const finisher = advanceChain(c, s.t);
        if (c.chain === 2) c.linkCast = s.t;
        if (finisher && !c.form && !c.electric)
          slot.total = slot.lock = ticks + 18;
        c.resetChain = s.t + slot.lock + (finisher ? 0 : 36);
        const speed =
          (c.electric || (c.skin === 3 && c.form) ? 0.6 : 0.45) *
          projectilePace;
        s.shots.push({
          ...magic,
          type: "missile",
          charged: !!c.electric,
          damage: c.electric ? 5 : magic.damage,
          target,
          stage: c.chain,
          finisher,
          born: s.t,
          i,
          x: c.x,
          y: c.y,
          dx: speed * Math.sin(c.angle),
          dy: speed * Math.cos(c.angle),
          remaining: 2 * radius,
          life: Math.ceil((2 * radius) / speed),
        });
        return;
      }
      if (magic.hook) {
        const t = s.cats[target];
        if (!grabbable(t)) return;
        c.angle = Math.atan2(t.x - c.x, t.y - c.y);
        launch(s, c, i, { ...magic, type: "hook", target }, ax, ay);
      } else if (
        ["note", "tempo", "reel", "chargeUp"].includes(magic.type) &&
        c.fixed
      ) {
        c.casting = 19;
        c.castTick = s.t;
        c.action = magic.type;
        c.glow = magic.color;
        if (magic.type === "note") {
          effect(s, c, magic, "trill", 1, 26);
          s.effects.at(-1).owner = i;
        } else if (magic.type === "tempo") {
          c.tempo = 180;
          restore(c, 30, c);
        } else if (magic.type === "chargeUp") {
          c.electric = 210;
          c.slots[0].lock = 0;
          effect(s, c, magic, "chargeUp", 1, 30);
          Object.assign(s.effects.at(-1), {
            owner: i,
            sky: command === skyCode,
          });
        } else {
          effect(s, aim(c.x, c.y, ax, ay, 1, s), magic, "reel", 5, 240);
          Object.assign(s.effects.at(-1), {
            owner: i,
            sky: command === skyCode,
          });
        }
      } else if (magic.blink) {
        const t = s.cats[target],
          dest = bloodLanding(s, c, t);
        if (!dest) {
          signal(c, "Sem espaço");
          return;
        }
        effect(s, c, magic, "bloodburst", 1.5, 17);
        c.x = dest.x;
        c.y = dest.y;
        c.glide = 0;
        c.blinkAt = s.t;
        c.angle = Math.atan2(t.x - c.x, t.y - c.y);
        c.casting = 19;
        c.castTick = s.t;
        c.action = "bloodstep";
        c.glow = magic.color;
        effect(s, c, magic, "bloodburst", 1.9, 18);
        effect(s, c, magic, "rake", 2.45, 16);
        const before = t.hits;
        hit(c, t, { ...magic, type: "claw" });
        if (t.hits > before) {
          c.ambushUntil = s.t + 90;
          c.ambushSeat = target;
        }
        t.slow = Math.max(t.slow, 90);
      } else if (magic.lances) {
        const t = s.cats[target];
        c.angle = Math.atan2(t.x - c.x, t.y - c.y);
        c.channelEnd = s.t + lanceWindup;
        c.casting = 19;
        c.castTick = s.t;
        c.glow = magic.color;
        c.action = "lances";
        effect(s, c, magic, "lances", 2, lanceWindup + 5 * lanceGap + 1);
        Object.assign(s.effects.at(-1), {
          owner: i,
          target,
          damage: magic.damage,
          landed: 0,
          primed: c.skin === 1 && !!t.burn,
          release: c.channelEnd,
        });
      } else if (magic.homingWind || magic.homingShot) {
        const t = s.cats[target];
        c.angle = Math.atan2(t.x - c.x, t.y - c.y);
        launch(
          s,
          c,
          i,
          { ...magic, type: magic.homingShot ?? "gustshot", target },
          ax,
          ay,
        );
      } else if (magic.type === "mark") {
        const t = s.cats[target];
        c.angle = Math.atan2(t.x - c.x, t.y - c.y);
        c.casting = 19;
        c.action = magic.root
          ? "root"
          : c.fixed
            ? c.skin === 3
              ? "demon"
              : "claw"
            : "bolt";
        c.castTick = s.t;
        c.glow = magic.color;
        c.cd = magic.root ? 50 : 27;
        effect(s, c, magic, "mark", 1, 26);
        Object.assign(s.effects.at(-1), {
          owner: i,
          target,
          root: magic.root,
          ids: magic.ids,
          damage: magic.damage,
        });
      } else launch(s, c, i, magic, ax, ay);
      if (c.fixed) {
        const index = skillIndex(c, command),
          slot = c.slots[index];
        c.skill = index;
        if (index === 2) c.skyCast = command === skyCode;
        if (command !== skyCode)
          reposition(s, c, i, index, Math.hypot(ax, ay), x, y);
        const scale =
          (c.buff === 1 ? 0.7 : 1) *
          (c.stormDrag ? 1.25 : 1) *
          (transformed(c)
            ? index === 0
              ? 0.72
              : c.skin === 3
                ? 0.45
                : 0.5
            : 1);
        // Recovery is shared across the kit. Haste never removes the response window.
        slot.lock = slot.total = Math.max(
          index === 0 ? 33 : 90,
          Math.ceil(
            (command === skyCode ? magic : kits[c.skin][index]).ticks * scale,
          ),
        );
        c.cd = c.recovery =
          index === 0 ? (c.skin === 5 ? 24 : 20) : transformed(c) ? 20 : 23;
        if (c.skin === 3 && index === 1 && c.form) slot.lock = slot.total = 54;
        if (magic.type === "leap") c.cd = c.recovery = leapTicks + 1;
        if (index === 0 && (c.skin === 7 || strings[c.skin])) {
          const move = c.skin === 7 ? claw : strings[c.skin][c.chain || 0];
          slot.lock = slot.total = c.fury
            ? Math.round(move[0] / 1.17)
            : move[0];
          c.cd = c.recovery = [9, 15].includes(c.skin)
            ? 12
            : Math.min(12, slot.lock - 3);
        }
        if (index > 0 && !magic.lances) {
          c.recoil = 14;
          const delay = magic.blink
            ? 17
            : magic.root
              ? 21
              : recoveryFrames[magic.type];
          if (delay) {
            c.recoil =
              magic.type === "mist" ? 0 : Math.min(10, Math.floor(delay / 2));
            c.cd = c.recovery = transformed(c)
              ? Math.ceil(delay * 0.76)
              : delay;
          } else c.cd = c.recovery = Math.max(c.cd, transformed(c) ? 24 : 34);
        }
        if (
          magic.type === "chargeUp" ||
          magic.type === "tempo" ||
          magic.type === "fury" ||
          (magic.type === "ward" && c.skin === 5)
        ) {
          c.recoil = 0;
          c.cd = c.recovery = c.skin === 5 ? 12 : 5;
        }

        if (index === 0) {
          c.recoil = c.chain ? 8 : 6;
          if (!strings[c.skin] && c.skin < 10)
            c.cd = c.recovery = Math.min(c.cd, 12);
        }
        if (magic.lances) c.cd = c.recovery = lanceWindup;
        if (magic.hook) c.recoil = hookDelay;
        if (
          index > 0 &&
          c.linkUntil >= s.t &&
          c.chain === chainSize(c.skin) - 1
        ) {
          c.linkUntil = 0;
          if (!magic.lances && magic.type !== "leap") {
            c.cd = c.recovery = Math.max(5, c.cd - 8);
          }
          c.resetChain = Math.max(c.resetChain, s.t + c.cd + 36);
          signal(c, "Elo");
        }
        if (magic.type === "whirlwind") {
          c.cd = c.recovery = slot.lock = slot.total = whirlBeat;
          c.recoil = 6;
        }
        if (index === 0 && c.skin !== 7 && c.skin !== 10 && c.skin !== 12)
          basicRhythm(c, s.t);
        return;
      }
      charge(c, cast, s.t);
      c.cd = Math.ceil(
        c.cd *
          (c.buff === 1 ? 0.7 : 1) *
          (c.form && c.skin === 3 ? 0.2 : transformed(c) ? 0.3 : 1) *
          (c.stormDrag ? 1.5 : 1),
      );
    }
  });
  const waves = s.effects.filter(
    (e) => e.type === "tsunami" && e.born < s.t && advanceWave(s, e),
  );
  // Living bodies separate; dashes pass through, dummies stay anchored.
  for (let i = 0; i < s.cats.length; i++) {
    const a = s.cats[i];
    if (!a.hp || a.sandHold || a.sandCast || a.dodge) continue;
    for (const b of s.cats.slice(i + 1)) {
      if (
        !b.hp ||
        b.sandHold ||
        b.sandCast ||
        b.dodge ||
        a.captive != null ||
        b.captive != null
      )
        continue;
      const dx = a.x - b.x,
        dy = a.y - b.y,
        d = Math.hypot(dx, dy);
      if (d >= 2 * bodyRadius) continue;
      const shift = (2 * bodyRadius - d) / (a.dummy || b.dummy ? 1 : 2);
      for (const [cat, dir] of [
        [a, 1],
        [b, -1],
      ]) {
        if (cat.dummy) continue;
        cat.x += dir * shift * (d ? dx / d : 1);
        cat.y += dir * shift * (d ? dy / d : 0);
        for (const tree of coverFor(s)) separate(cat, tree);
        const k = Math.max(1, Math.hypot(cat.x, cat.y) / arenaSize(s));
        cat.x /= k;
        cat.y /= k;
      }
    }
  }
  for (const c of s.cats) if (!c.leap) resolveWalls(s, c);
  s.shots = s.shots.filter((p) => {
    if (p.type === "jigNote") return flyNote(s, p);
    if (p.type === "snowball") {
      rollSnowball(s, p);
      return true;
    }
    const speed = Math.hypot(p.dx, p.dy);
    if (
      p.type === "blackSun" ||
      p.type === "missile" ||
      p.homingWind ||
      p.homingShot
    ) {
      const target = s.cats[p.target];
      if (!target?.hp || target.hidden || target.team === s.cats[p.i].team)
        return false;
      if (target.dodge && p.type !== "fuma") {
        impact(target, "evade", 0, s.cats[p.i]);
        if (target.rolling && Math.hypot(target.x - p.x, target.y - p.y) < 3)
          perfect(target);
        return false;
      }
      const heading = Math.atan2(target.x - p.x, target.y - p.y);
      p.dx = speed * Math.sin(heading);
      p.dy = speed * Math.cos(heading);
    }
    if (p.type === "moon" && !p.eclipse && !p.reflected) {
      const well = s.effects.find(
        (e) =>
          e.type === "void" &&
          e.owner === p.i &&
          Math.hypot(e.x - p.x, e.y - p.y) <= e.size,
      );
      if (well) {
        const caster = s.cats[p.i],
          t = snowballTarget(s, caster, well);
        if (
          t &&
          Math.hypot(t.x - well.x, t.y - well.y) <= well.size + bodyRadius
        ) {
          const a = Math.atan2(t.x - p.x, t.y - p.y);
          p.dx = speed * Math.sin(a);
          p.dy = speed * Math.cos(a);
          p.damage += 3;
          p.blast = 3.1;
          p.eclipse = true;
          if (!well.eclipse) {
            well.eclipse = true;
            flourishHit(s, caster, well);
          }
        }
      }
    }
    if (p.type === "tornado" && !p.reflected) {
      const rider = s.cats[p.i];
      if (
        rider.wind &&
        !rider.drafted &&
        Math.hypot(rider.x - p.x, rider.y - p.y) < 1.8
      ) {
        rider.drafted = true;
        rider.wind += 21;
        rider.rollCD = Math.max(0, rider.rollCD - 45);
        flourishHit(s, rider, rider);
      }
    }
    if (p.turnAt && p.life === p.turnAt) {
      const caster = s.cats[p.i],
        x = caster.x - p.x,
        y = caster.y - p.y,
        d = Math.hypot(x, y);
      if (d < 0.1) return false;
      p.dx = (speed * x) / d;
      p.dy = (speed * y) / d;
      p.remaining = d;
      p.life = Math.ceil(d / speed);
      p.turnAt = 0;
      p.returning = true;
    }
    if (p.remaining < speed) {
      p.dx *= p.remaining / speed;
      p.dy *= p.remaining / speed;
    }
    p.remaining -= speed;
    p.x += p.dx;
    p.y += p.dy;
    const c = s.cats[p.i];
    if (stopMissile(s, c, p)) return false;
    if (p.inferno && (s.t - p.born) % 3 === 0)
      addMagic(s, c, p, "cinderPath", p, 1.05, 76, {
        angle: Math.atan2(p.dy, p.dx),
      });
    if (c.fixed && !p.infused && (p.type === "fireball" || p.type === "root")) {
      for (const e of s.effects) {
        if (
          p.type === "root" &&
          e.type === "wall" &&
          e.builder === p.i &&
          !e.seeded &&
          wallOverlap(e, p)
        ) {
          e.seeded = true;
          const angle = Math.atan2(p.dx, p.dy),
            d = clearDistance(s, { ...p, team: c.team }, angle, 2.8);
          effect(
            s,
            {
              x: p.x + Math.sin(angle) * d,
              y: p.y + Math.cos(angle) * d,
              angle,
            },
            p,
            "briar",
            1.7,
            96,
          );
          s.effects.at(-1).owner = p.i;
          signal(c, "Enxerto");
        }
        if (e.owner !== p.i) continue;
        if (
          p.type === "fireball" &&
          e.type === "firewall" &&
          !e.forged &&
          wallOverlap(e, p)
        ) {
          p.infused = true;
          e.forged = true;
          p.damage = Math.round(p.damage * 1.5);
          signal(c, "Forja");
          break;
        }
        if (
          p.type === "root" &&
          e.type === "copse" &&
          e.owner === p.i &&
          zones(e, e.total - e.life).some(
            (z) => Math.hypot(z.x - p.x, z.y - p.y) <= z.size,
          )
        ) {
          p.infused = true;
          effect(s, p, p, "flower", 2.8, 38);
          for (const ally of s.cats)
            if (
              ally.hp &&
              ally.team === c.team &&
              Math.hypot(ally.x - p.x, ally.y - p.y) <= 2.8
            )
              restore(ally, ally === c ? 3 : 8, c);
          break;
        }
      }
    }
    return true;
  });
  // Sweep opposing projectiles over the tick so fast shards cannot tunnel.
  const flying = [
    ...s.shots,
    ...s.effects.filter((e) => e.type === "sphere" && e.life > 1),
    ...waves,
  ];
  const spent = new Set();
  for (let i = 0; i < flying.length; i++) {
    const a = flying[i];
    if (spent.has(a)) continue;
    for (const b of flying.slice(i + 1)) {
      if (
        spent.has(b) ||
        (a.type === "snowball" && b.type === "snowball") ||
        s.cats[a.i ?? a.owner].team === s.cats[b.i ?? b.owner].team
      )
        continue;
      const vx = a.dx - b.dx,
        vy = a.dy - b.dy,
        x = a.x - b.x,
        y = a.y - b.y;
      // Waves are appended last, so only b can be the sole wave.
      const band = b.type === "tsunami";
      const k = band
        ? waveClash(b, a)
        : Math.min(
            1,
            Math.max(0, (x * vx + y * vy) / (vx * vx + vy * vy || 1)),
          );
      if (
        band
          ? k > 1
          : Math.hypot(x - vx * k, y - vy * k) >
            (a.size || shotRadius(a.type)) + (b.size || shotRadius(b.type))
      )
        continue;
      const priority = projectilePriority(a) - projectilePriority(b);
      const winner = priority > 0 ? a : priority < 0 ? b : null;
      const vapor =
        (a.ids.includes(3) && b.ids.includes(0)) ||
        (a.ids.includes(0) && b.ids.includes(3));
      effect(
        s,
        {
          x: (a.x + b.x - k * (a.dx + b.dx)) / 2,
          y: (a.y + b.y - k * (a.dy + b.dy)) / 2,
        },
        a,
        "clash",
        2.8,
        32,
      );
      Object.assign(s.effects.at(-1), {
        ...(winner && {
          pierceAngle: Math.atan2(winner.dy * 0.79, winner.dx),
          pierceColor: winner.color,
        }),
        second: b.color,
        elements: [a.ids[0], b.ids[0]].sort((x, y) => x - y),
        vapor,
        born: s.t,
      });
      // Only one contested spark at a time, even for crossing fans.
      if (
        s.t >= (s.nextSpark || 0) &&
        !s.items.some((item) => item.kind === 8)
      ) {
        const { x, y } = s.effects.at(-1);
        const spark = { x, y, kind: 8, ready: s.t + 24, expires: s.t + 264 };
        for (const tree of coverFor(s)) separate(spark, tree, 1.2);
        s.items.push(spark);
        s.nextSpark = s.t + 360;
      }
      if (priority >= 0) spent.add(b);
      if (priority <= 0) {
        spent.add(a);
        break;
      }
    }
  }
  if (spent.size) s.effects = s.effects.filter((e) => !spent.has(e));
  for (const wave of waves) if (!spent.has(wave)) sweep(s, wave);
  s.shots = s.shots.filter((p) => {
    if (spent.has(p)) return false;
    const c = s.cats[p.i];
    if (p.type === "jigNote") {
      if (!p.arrived) return true;
      const target = s.cats[p.target];
      if (target.hp) {
        hit(c, target, p);
        effect(s, target, p, "spark", 1);
      }
      return false;
    }
    // The blade attaches only to the locked rival. Nearby enemies take the spin damage.
    const contact = firstContact(
      p.type === "fuma" ? [s.cats[p.target]] : s.cats,
      c.team,
      p,
      s,
    );
    // The roll's starting position is the silhouette the missile would have hit.
    for (const t of s.cats) {
      if (
        !t.rolling ||
        !t.dodge ||
        t.team === c.team ||
        s.t - t.rollAt > 9 ||
        s.t - t.perfectAt < 240
      )
        continue;
      const graze = firstContact(
        [{ hp: t.hp, team: t.team, x: t.rollX, y: t.rollY }],
        c.team,
        p,
      );
      if (
        graze &&
        (!contact ||
          Math.hypot(graze.x - p.x, graze.y - p.y) >
            Math.hypot(contact.x - p.x, contact.y - p.y))
      )
        perfect(t);
    }
    if (!contact)
      return (
        p.type === "snowball" ||
        (--p.life > 0 && Math.hypot(p.x, p.y) < arenaSize(s) + 1)
      );
    const { target } = contact;
    p.x = contact.x;
    p.y = contact.y;
    if (p.type === "root" && p.basic && c.skin === 6) {
      c.budMark = target.seat;
      c.markUntil = s.t + 150;
      for (const grove of s.effects) {
        if (
          grove.type !== "copse" ||
          grove.owner !== p.i ||
          grove.accelerated ||
          Math.hypot(grove.x - target.x, grove.y - target.y) > (c.form ? 13 : 9)
        )
          continue;
        grove.accelerated = true;
        if (grove.reload > 0) grove.reload = 0;
        else grove.quickBud = true;
        flourishHit(s, c, grove);
      }
    }
    if (p.blast || p.type === "root" || p.type === "fireball") {
      const directHits = target.hits;
      const blast = p.blast ?? 2.7;
      for (const t of s.cats)
        if (
          Math.hypot(t.x - p.x, t.y - p.y) <= blast + bodyRadius &&
          (!p.inferno ||
            clearDistance(
              s,
              { x: p.x, y: p.y, team: c.team },
              Math.atan2(t.x - p.x, t.y - p.y),
              blast + bodyRadius,
            ) >= Math.hypot(t.x - p.x, t.y - p.y)) &&
          !intercept(s, c.team, p, t.x - p.x, t.y - p.y)
        )
          hit(
            c,
            t,
            t !== target &&
              (p.type === "moon" ||
                (p.basic && ["fireball", "orb"].includes(p.type)))
              ? { ...p, splash: true, damage: Math.round(p.damage * 0.7) }
              : p,
          );
      if (
        c.skin === 8 &&
        p.basic &&
        p.type === "orb" &&
        target.brittle &&
        target.frostOwner === p.i &&
        target.hits > directHits
      ) {
        target.frostOwner = null;
        if (c.guard < 8) {
          Object.assign(c, {
            ward: 90,
            guard: 8,
            guardCap: 8,
            wardColor: colors[0],
            resist: [],
            waterVeil: false,
          });
          flourishHit(s, c, c);
        }
      }
      effect(s, p, p, "spark", blast);
      if (p.basic) s.effects.at(-1).basicBlast = true;
      if (p.inferno) addMagic(s, c, p, "infernoBurst", p, blast, 23);
      else if (p.type === "fireball") effect(s, p, p, "detonate", blast, 22);
      if (p.type === "bigBang") addMagic(s, c, p, "spiritBloom", p, blast, 26);
      if (p.type === "moon") effect(s, p, p, "moonburst", blast, 18);
      if (p.type === "orb") effect(s, p, p, "iceburst", blast, 22);
    } else {
      const before = target.hits;
      if (p.type === "fuma") {
        const spin = addMagic(s, c, p, "bladeSpin", target, 2.9, 36, {
          target: target.seat,
        });
        c.palmArmor = spin.total;
        spinBeat(s, c, spin, 0);
      } else {
        const burn = hit(c, target, p);
        if (p.type === "blackSun" && burn > 0) {
          addMagic(s, c, p, "blackBurn", target, 1, 241, {
            target: target.seat,
            damage: burn,
          });
          signal(target, "Chama negra");
        }
        if (
          (p.type === "kunai" || p.type === "shuriken") &&
          target.hits > before
        ) {
          wound(s, c, target);
          if (p.type === "kunai") stagger(target, 5);
        }
      }
      if (p.type === "flask" && target.hits > before) mixHit(s, c, target, p);
      if (p.type === "snowball" && target.hits > before) {
        target.heavySlow = 150;
        target.slow = Math.max(target.slow || 0, 150);
        target.brittle = 240;
        target.frostOwner = c.seat;
        signal(target, "Vel. −65% · Defesa −30%");
        effect(s, p, p, "iceburst", p.size + 1.48, 23);
      }
      if (p.type === "tornado" && target.hits > before && !target.lift) {
        target.lift = twisterTicks;
        target.uppercut = false;
        target.twister = true;
        target.push = target.glide = 0;
        signal(target, "Redemoinho");
      }
      effect(s, p, p, "spark", 1);
    }
    return false;
  });
  for (const c of s.cats) if (c.hp) spray(s, c);
  for (const c of s.cats) if (superArmor(c)) resistControl(c);
  grips(s);
  if (s.practice) {
    const t = s.cats[1];
    if (t.impactAt === t.tick)
      t.lastStun = t.staggerAt === t.tick ? t.staggerFrames : 0;
    const c = s.cats[0];
    if (c.castTick === s.t && s.releaseAt !== s.t) {
      s.startup = Math.max(
        0,
        c.windup || 0,
        c.leap || 0,
        (c.channelEnd || 0) - s.t,
      );
      s.releaseAt = c.windup ? s.t + c.windup : 0;
      s.recovery = Math.max(0, c.cd - s.startup);
    }
    if (t.taken && !s.first) s.first = s.t;
    if (t.hit === 8) s.last = s.t;
    return;
  }
  if (s.t > closeAt(s) && s.t % 30 === 0) {
    for (const c of s.cats)
      if (c.hp && Math.hypot(c.x, c.y) > safeRadius(s)) {
        hurt(c, Math.ceil(c.max * (s.t >= endAtTick(s) - 360 ? 0.12 : 0.055)));
        c.tint = "#ef7bff";
      }
  }
  capture(s);
  const alive = new Set(s.cats.filter((c) => c.hp).map((c) => c.team));
  if (alive.size <= 1 || s.t >= endAtTick(s))
    s.end = alive.size === 1 ? [...alive][0] + 1 : -1;
}
// Recipes use each mage’s four keys. Rotations are deterministic for rollback.
const botSpells = [
  [2, 3, 2, 11, 12, 111, 22],
  [11, 4, 111, 1, 12, 2, 114],
  [1, 3, 22, 12, -11, 111, 11],
  [1, 2, 33, 12, 111, 22, 4],
  [2, 14, 111, 12, 144, 11, 44],
  [1, 22, 444, 12, 2, 111, 3],
  [1, 11, 123, 12, 2, 111, -2],
];
// Leave room to dodge crossfire when more than two sides can attack.
const blueTeamSpells = [2, 111, 2, 11, 12, 111, 22];
export function bot(s, i) {
  if (s.cats[i].dummy) return idle;
  let c = s.cats[i],
    dist = (b) => Math.hypot(b.x - c.x, b.y - c.y);
  let b = s.cats
    .filter((b) => b.team !== c.team && !b.hidden && b.hp)
    .sort((a, b) => dist(a) - dist(b))[0];
  if (!b) return idle;
  if (c.kiBeam) return [0, 0, b.x - c.x, b.y - c.y, 0, -2];
  if (c.spirit) return idle;
  if (c.ninjaCharge)
    return [0, 0, b.x - c.x, b.y - c.y, c.ninjaCharge < 44 ? 3 : 0];
  const role = builds[c.skin].role;
  const squad =
    s.mode === 4
      ? s.cats.filter((t) => t.hp && t !== c && t.team === c.team)
      : [];
  const support = squad.find((a) => builds[a.skin].role === "Support");
  if (squad.length && role === "Tank" && support) {
    const diver = s.cats.find(
      (t) =>
        t.hp &&
        !t.hidden &&
        t.team !== c.team &&
        dist(t) < 10 &&
        Math.hypot(t.x - support.x, t.y - support.y) < 5,
    );
    if (diver) b = diver;
  }
  if (squad.length && role === "DPS" && dist(b) > 4) {
    const weak = s.cats.find(
      (t) =>
        t.hp &&
        !t.hidden &&
        t.team !== c.team &&
        t.hp < t.max * 0.32 &&
        dist(t) < 12,
    );
    if (weak) b = weak;
  }
  if (s.t > closeAt(s) && Math.hypot(c.x, c.y) > safeRadius(s) - 0.8)
    return [...steer(s, c, -c.x, -c.y, [], s.effects), b.x - c.x, b.y - c.y, 0];
  if (
    s.items.some((d) => d.kind === 7) &&
    Math.hypot(c.x, c.y) > 1.1 &&
    dist(b) > 6
  )
    return [...steer(s, c, -c.x, -c.y, [], s.effects), b.x - c.x, b.y - c.y, 0];
  const x = b.x - c.x,
    y = b.y - c.y,
    d = dist(b) || 1;
  const command = (key = 0, move = movement) => {
    if (c.blind && d > 5) return [...move, 0, 0, 0];
    if (c.fixed && c.skin === 5 && key === kits[5][1].code)
      return grabbable(b) && canMark(s, c, b, hookReach)
        ? [...move, x, y, key, b.seat]
        : [...move, x, y, 0];
    if (
      c.fixed &&
      (([3, 4, 11].includes(c.skin) && key === kits[c.skin][0].code) ||
        ([1, 8, 11, 17].includes(c.skin) && key === kits[c.skin][1].code))
    ) {
      // Bots use a fixed 16:9 view. Human inputs carry the selected seat, never a client camera.
      if (
        Math.abs(x) > 19.9 ||
        Math.abs(0.79 * y - 1) > 11.2 ||
        !canMark(s, c, b, radius * 2)
      )
        return [...move, x, y, 0];
      return [...move, x, y, key, b.seat];
    }
    if (c.fixed && (key === kits[c.skin][0].code || key === meleeCode)) {
      const projectile = [0, 1, 8, 10].includes(c.skin);
      const lead = projectile ? 0.8 : 0;
      const dx =
          (b.observedX ?? b.x) + lead * (b.x - (b.observedX ?? b.x)) - c.x,
        dy = (b.observedY ?? b.y) + lead * (b.y - (b.observedY ?? b.y)) - c.y;
      // Small, repeatable hand drift. Neither rolls nor jukes retarget the shot.
      const drift = 0.065 * Math.sin(s.t * 0.13 + i * 17 + s.seed);
      const ax = dx * Math.cos(drift) - dy * Math.sin(drift),
        ay = dy * Math.cos(drift) + dx * Math.sin(drift);
      if (c.skin === 7 && !canAutoClaw(s, c, ax, ay))
        return [...move, ax, ay, 0];
      return [...move, ax, ay, key];
    }
    return [
      ...move,
      x,
      y,
      key,
      ...([12, 24].includes(key) || (key === 11 && [1, 8, 11].includes(c.skin))
        ? [s.cats.indexOf(b)]
        : []),
    ];
  };
  const angle = Math.atan2(x, y),
    blockedLane = clearDistance(s, c, angle, d) < d;
  const nearEdge = Math.hypot(c.x, c.y) > safeRadius(s) - 3;
  const away = b.armor && !c.armor;
  // Approach in waves. Melee waits out hostile forms and recovery; ranged circles.
  const melee = !!pounceRange[c.skin],
    phase = (s.t + i * 83 + (s.seed % 103)) % 360;
  const exposed = b.freeze || b.channelEnd || (b.cd > 16 && !b.windup);
  const retreat =
    c.fixed &&
    !c.form &&
    ((b.skin === 9 && b.whirl) ||
      (c.hp < c.max * 0.31 && c.hp < b.hp) ||
      (c.chain === chainSize(c.skin) && c.slots[0].lock > 25));
  const engage =
    c.mistUntil > s.t ||
    s.t - c.yinStart < 360 ||
    c.form ||
    c.fury ||
    c.cuirassUntil >= s.t ||
    exposed ||
    phase < 214 ||
    (c.chain && !retreat && d < 5) ||
    b.hp < b.max * 0.2;
  const targetRange = c.armor
    ? 2
    : retreat
      ? 13
      : melee
        ? engage
          ? 2.7
          : 8.6
        : away
          ? 12
          : [8.5, 8.3, 8.7, 8.1, 9.1, 3, 8, 3, 9.2, 3, 9.6, 10.4, 9, 11, 9.5][
              c.skin
            ];
  const approach = Math.max(-1, Math.min(1, (d - targetRange) * 0.6));
  const side = Math.sin((phase * Math.PI) / 180) * (melee ? 0.4 : 0.69);
  let movement =
    d > targetRange + 4
      ? steer(s, c, x, y, [], s.effects)
      : [(x * approach - y * side) / d, (y * approach + x * side) / d];
  if (c.fixed && !melee && !retreat && d < targetRange) {
    // Orbit instead of kiting at full speed forever.
    movement = [
      (x * approach * 0.36 - y * side) / d,
      (y * approach * 0.36 + x * side) / d,
    ];
  }
  if (
    c.fixed &&
    melee &&
    engage &&
    !c.cd &&
    !c.recoil &&
    !blockedLane &&
    !c.dodge &&
    !c.form &&
    !c.rollCD &&
    d > 8 &&
    d < 12 &&
    (exposed || (c.skin !== 9 && phase < 78))
  )
    return command(rollCode);
  if (c.fixed && retreat) {
    const cover = coverFor(s).find(
      (o) => dist(o) < 7 && (o.x - c.x) * x + (o.y - c.y) * y < 0,
    );
    if (cover)
      movement = steer(
        s,
        c,
        cover.x - c.x - (2 * x) / d,
        cover.y - c.y - (2 * y) / d,
        [],
        s.effects,
      );
  }
  // A targeted salvo has a visible tell. React on the next decision beat,
  // never while committed to a cast, and keep the same dodge rules as players.
  if (
    c.fixed &&
    !c.recoil &&
    !c.rollCD &&
    !c.dodge &&
    !c.snare &&
    !c.stun &&
    !c.freeze &&
    !c.push &&
    !c.lift &&
    !c.channelEnd &&
    !c.form &&
    !nearEdge &&
    phase % 7 === 0 &&
    s.effects.some(
      (e) =>
        e.type === "lances" &&
        e.target === i &&
        e.release - s.t <= 8 &&
        e.release - s.t >= 2 &&
        s.cats[e.owner].channelEnd === e.release,
    )
  ) {
    const sign = side < 0 ? -1 : 1;
    return [0, 0, (-y / d) * sign, (x / d) * sign, rollCode];
  }
  if (
    c.fixed &&
    !c.rollCD &&
    !c.recoil &&
    !c.channelEnd &&
    !c.form &&
    !nearEdge &&
    !c.dodge &&
    !c.cd &&
    phase % 9 === 0
  ) {
    const danger = s.effects.find(
      (e) =>
        e.type === "comet" &&
        s.cats[e.owner].team !== c.team &&
        dist(e) < 3.6 &&
        e.total - e.life >= 12 &&
        e.total - e.life < 30,
    );
    if (
      danger ||
      (retreat && d < 4) ||
      (!melee &&
        pounceRange[b.skin] &&
        d < (b.skin === 9 && b.whirl ? 6.7 : 3.8) &&
        (b.chain || b.windup || b.form))
    )
      return [
        0,
        0,
        (-y / d) * side - (x / d) * 0.45,
        (x / d) * side - (y / d) * 0.45,
        rollCode,
      ];
  }
  if (
    !nearEdge &&
    squad.length &&
    c.skin === 6 &&
    !c.cd &&
    !c.slots[2].lock &&
    d < 14
  ) {
    const ally = squad.find((a) => a.hp < a.max * 0.82 && dist(a) < 12);
    if (ally) return [...movement, ally.x - c.x, ally.y - c.y, kits[6][2].code];
  }
  if (!nearEdge && squad.length && role === "Support" && d > 6) {
    const front = squad.find((a) => builds[a.skin].role === "Tank") || squad[0];
    if (dist(front) > 9)
      movement = steer(s, c, front.x - c.x, front.y - c.y, [], s.effects);
    const patient = squad.find(
      (a) =>
        a.hp < a.max * 0.65 &&
        dist(a) < 13 &&
        clearDistance(s, c, Math.atan2(a.x - c.x, a.y - c.y), dist(a)) >=
          dist(a),
    );
    if (
      patient &&
      !c.cd &&
      !c.slots[0].lock &&
      [0, 2].includes(c.skin) &&
      phase % 90 < 48
    )
      return [
        ...movement,
        patient.x - c.x,
        patient.y - c.y,
        kits[c.skin][0].code,
      ];
  }
  if (nearEdge) movement = steer(s, c, -c.x, -c.y, [], s.effects);
  else if (!c.armor && !away) {
    const prize = s.items.find(
      (item) =>
        item.ready <= s.t &&
        dist(item) < (retreat && item.kind === 3 ? 13 : 4) &&
        (item.kind !== 3 || c.hp < c.max - 15),
    );
    if (prize)
      movement = steer(s, c, prize.x - c.x, prize.y - c.y, [], s.effects);
  }
  if (
    c.armor &&
    d < (c.fixed && !c.pounceCD ? pounceRange[c.skin] : reachFor(c.skin)) &&
    !blockedLane &&
    (!c.fixed || !c.slots[0].lock)
  )
    return command(meleeCode);
  if (
    s.t > 420 + i * 52 &&
    (d < 16 || c.skin === 1 || c.skin === 4) &&
    (c.skin !== 5 || canMark(s, c, b, reachFor(5))) &&
    (c.skin !== 9 || (canMark(s, c, b, reachFor(9)) && grabbable(b))) &&
    (![15, 17].includes(c.skin) ||
      (canMark(s, c, b, staffRange) && grabbable(b))) &&
    (c.skin !== 12 || d < 10) &&
    (c.skin !== 7 || (d < 10 && !blockedLane)) &&
    (!c.fixed || !c.cd) &&
    !c.ultimate &&
    !c.form &&
    !c.armor &&
    (s.t + 53 * i) % 90 < (c.fixed ? 18 : 1)
  )
    return command(10);
  if (
    c.fixed &&
    !c.ultimate &&
    canPursue(c, b) &&
    canMark(s, c, b, reachFor(9))
  )
    return command(10);

  if (c.cd || c.freeze || c.stun || c.lift || c.dodge) return command();
  if (c.fixed && c.skin >= 12) {
    if (c.sandHold || c.sandCast || (c.skin === 12 && c.form)) return command();
    const ready = (n) => !c.slots[n].lock;
    if (c.skin >= 18) {
      if (ready(2) && d < 19) return command(3);
      if (ready(1) && d < 20 && !blockedLane) return command(2);
      return command(ready(0) && !blockedLane ? 1 : 0);
    }
    if (c.skin >= 16) {
      if (ready(2) && d < ninjaRange - 1 && !blockedLane) return command(3);
      if (ready(1) && d < 19 && !blockedLane) return command(2);
      return command(ready(0) && !blockedLane ? 1 : 0);
    }
    if (c.skin === 15) {
      if (ready(1) && d < 9) return command(2);
      if (ready(2) && d < yinRange + bodyRadius) return command(3);
      return command(
        ready(0) && !blockedLane && d < (!c.pounceCD ? 8.5 : reachFor(15))
          ? 1
          : 0,
      );
    }
    if (c.skin === 13) {
      if (ready(1) && d < 5 && !c.snare)
        return [...movement, (-x / d) * 9, (-y / d) * 9, 2];
      if (ready(2) && d < 17) return command(3);
      return command(!blockedLane && !c.exhausted ? 1 : 0);
    }
    if (c.skin === 12) {
      if (ready(2) && d < 9 && !c.hidden) return command(3);
      if (c.hidden > 135) return command();
      if (ready(1) && d < 17) return command(2);
    } else {
      if (ready(2) && d < 17) return command(3);
      if (ready(1) && d < 17) return command(2);
    }
    return command(ready(0) && !blockedLane ? 1 : 0);
  }
  if (c.fixed && c.electric && !c.slots[0].lock) return command(1);
  if (
    c.fixed &&
    !c.form &&
    !exposed &&
    ((melee && !engage && d > 5) ||
      (retreat && d > 5 && phase % 90 < 55) ||
      (!melee && d > 6 && phase >= 213 && phase < 310))
  )
    return command();
  if (c.fixed && c.skin === 3 && !c.form && !blockedLane && d < 16) {
    if (!c.slots[2].lock && d < 13) return command(12);
    if (
      !c.slots[1].lock &&
      (d < 9 || s.effects.some((e) => e.owner === i && e.type === "void"))
    )
      return command(11);
    if (!c.slots[0].lock && phase % 62 < 9) return command(1);
  }
  if (c.fixed && c.skin === 3 && c.form && !blockedLane && d < 16) {
    if (!c.slots[2].lock && d < 12) return command(kits[3][2].code);
    return command(c.slots[1].lock ? 1 : 11);
  }
  if (c.skin === 7 && c.fixed && c.form) return command();
  if (c.skin === 9 && c.fixed) {
    if (!retreat && !c.slots[2].lock && d > 5 && d < leapRange)
      return command(3);
    if (
      !c.exhausted &&
      c.energy >= whirlBeat &&
      d <= spinRadius &&
      !blockedLane &&
      (c.slots[0].lock > 16 ||
        (c.whirl && !b.bleeds?.[c.seat]?.next) ||
        s.cats.some(
          (t) => t !== b && t.team !== c.team && t.hp && dist(t) < spinRadius,
        ))
    )
      return command(2);
    return command(d < (retreat ? 4 : 8) && !blockedLane ? 1 : 0);
  }
  if (
    c.fixed &&
    isRay(c) &&
    !blockedLane &&
    d < 17 &&
    (!c.exhausted || c.form) &&
    (c.slots[1].lock || phase % 80 < 41) &&
    (c.slots[2].lock || phase % 90 < 50)
  )
    return command(1);

  if (c.fixed && c.skin === 7 && d <= 10 && !c.slots[2].lock && !blockedLane)
    return command(-4);
  if (c.fixed && c.skin === 5 && d <= 10 && !c.slots[2].lock && !blockedLane)
    return command(-4);
  // Retry the decision briefly if a basic attack was still recovering.
  const interval = transformed(c)
    ? 32
    : Math.round((c.fixed ? 72 : 60) + (100 - builds[c.skin].speed) * 0.33);
  const beat = s.t + 13 * i + (s.seed % 23);
  if (beat % interval >= (c.fixed ? 20 : 1)) {
    if (
      c.fixed &&
      !blockedLane &&
      beat % 6 === 0 &&
      !c.slots[0].lock &&
      !c.armor &&
      (d < reachFor(c.skin) ||
        (!c.pounceCD && d < pounceRange[c.skin]) ||
        (![5, 7, 9].includes(c.skin) && d < 15))
    )
      return command(kits[c.skin][0].code);
    return command();
  }
  const n = Math.floor(beat / interval) + i + (Math.floor(s.seed / 13) % 7);
  if (c.fixed || c.skin > 6) {
    const kit = kits[c.skin];
    // Save close-range escapes unless an enemy commits or hides behind cover.
    if (
      c.fixed &&
      !c.slots[2].lock &&
      d <= 17.5 &&
      (blockedLane || b.snare || b.freeze || (d > 7 && d < 13 && n % 3 === 0))
    )
      return command(skyCode);
    for (const index of [2, 1, 0]) {
      const { code } = kit[index];
      if (locked(c, code)) continue;
      if (
        index === 1 &&
        [1, 8, 11].includes(c.skin) &&
        !canMark(s, c, b, radius * 2)
      )
        continue;
      if (
        c.skin !== 3 &&
        [12, 24].includes(code) &&
        !canMark(s, c, b, code === 12 ? 16 : 12)
      )
        continue;
      if (code === -1 && c.skin !== 2 && c.max - c.hp < 12) continue;
      if (code === -3 && c.skin === 0 && c.max - c.hp < 10) continue;
      if (code === -4 && c.skin === 4) {
        if (d > 8) continue;
        return command(code);
      }
      if (c.skin === 5 && index === 1 && d > hookReach) continue;
      if (c.skin === 7 && index === 1 && (c.snare || !canMark(s, c, b, 12)))
        continue;
      if (c.skin === 7 && index === 2 && d > 11) continue;
      if (index === 2 && code < 0 && (d > 9 || (c.skin === 5 && d < 4)))
        continue;
      if (blockedLane && code > 0 && code !== 111) continue;
      return command(code);
    }
    return command();
  }
  if (away && d < 4.5) {
    if ([1, 4].includes(c.skin) && !locked(c, 4))
      return [...movement, -x, -y, -4];
    if (canMark(s, c, b, 12) && !locked(c, 24) && !b.snareResist)
      return command(24);
  }
  if (blockedLane) return command([111, 111, 111, 111, 444, 444, 123][c.skin]);
  const pattern =
    teamMode(s.mode) && c.skin === 0 ? blueTeamSpells : botSpells[c.skin];
  for (let j = 0; j < pattern.length; j++) {
    const code = pattern[(n + j) % pattern.length];
    if (locked(c, code)) continue;
    if (
      c.skin !== 3 &&
      [12, 24].includes(code) &&
      !canMark(s, c, b, code === 12 ? 16 : 12)
    )
      continue;
    if (code < 0 && c.hp === c.max) continue;
    return command(code);
  }
  return command();
}
// Frame n is the state before input n. Never predict a repeated cast.
// Keep the rollback ring independent without serializing the world on every replay.
function snapshot(s) {
  const copy = (entity) => ({ ...entity });
  return {
    ...s,
    items: s.items.map(copy),
    shrines: s.shrines.map(copy),
    cats: s.cats.map((c) => ({
      ...c,
      ...(c.damageCarry && { damageCarry: { ...c.damageCarry } }),
      ...(c.bleeds && { bleeds: { ...c.bleeds } }),
      resist: c.resist.slice(),
      slots: c.slots.map((slot) => ({ ...slot, uses: slot.uses.slice() })),
    })),
    shots: s.shots.map((p) => ({ ...p, ids: p.ids.slice() })),
    effects: s.effects.map((e) => {
      const effect = copy(e);
      if (e.ids) effect.ids = e.ids.slice();
      if (e.elements) effect.elements = e.elements.slice();
      if (e.lastPulse) effect.lastPulse = copy(e.lastPulse);
      return effect;
    }),
  };
}
export class Rollback {
  constructor(state, humans, local = false, predictionLimit = 90) {
    this.predictionLimit = predictionLimit;
    this.local = local;
    this.s = state;
    this.humans = humans;
    this.frames = new Map();
    this.history = new Map();
    this.last = humans.map(() => -1);
    this.corrections = 0;
    this.dirty = Infinity;
  }
  put(t, i, input) {
    const accepted = this.enqueue(t, i, input);
    this.flush();
    return accepted;
  }
  // Queue all network arrivals between rendered frames, then replay once
  // from the earliest mismatch. Local commands still use put directly.
  enqueue(t, i, input) {
    if (
      !Number.isInteger(t) ||
      t < this.s.t - (this.local ? 0 : 120) ||
      t > this.s.t + 120 ||
      !this.humans.includes(i) ||
      !Array.isArray(input) ||
      (input.length !== 5 && input.length !== 6) ||
      !input.every(Number.isFinite)
    )
      return;
    const row = this.frames.get(t) || [];
    if (row[i]) return;
    row[i] = input;
    this.frames.set(t, row);
    // A later frame cannot confirm a missing earlier command.
    while (this.frames.get(this.last[i] + 1)?.[i]) this.last[i]++;
    if (t < this.s.t) {
      const prev = this.history.get(t)?.used[i];
      if (
        prev &&
        (prev.length !== input.length || input.some((n, j) => n !== prev[j]))
      )
        this.dirty = Math.min(this.dirty, t);
    }
    return true;
  }
  flush() {
    if (this.dirty === Infinity) return;
    const end = this.s.t;
    this.s = snapshot(this.history.get(this.dirty).before);
    this.dirty = Infinity;
    this.corrections++;
    while (this.s.t < end && this.advance()) {}
  }
  get waiting() {
    return this.s.t - Math.min(...this.last) > this.predictionLimit;
  }
  advance() {
    this.flush();
    const t = this.s.t;
    if (this.s.end || this.waiting) return false;
    const used = this.s.cats.map((_, i) => {
      if (!this.humans.includes(i)) return bot(this.s, i);
      const known = this.frames.get(t)?.[i];
      if (known) return known;
      const predicted = [...(this.history.get(t - 1)?.used[i] || idle)];
      // Sustain only a confirmed held beam. Never repeat a one-shot command.
      if (predicted[5] !== -1) predicted.length = 5;
      predicted[4] = 0;
      return predicted;
    });
    // Local opponents have no late frames. Keep just the previous render pose.
    if (this.local) {
      this.history.delete(t - 1);
      this.frames.delete(t);
      this.history.set(t, {
        used,
        before: {
          cats: this.s.cats.map(
            ({
              x,
              y,
              casting,
              form,
              beamAngle,
              glide,
              dodge,
              rolling,
              leap,
              windup,
            }) => ({
              leap,
              windup,
              glide,
              dodge,
              rolling,
              x,
              y,
              casting,
              form,
              beamAngle,
            }),
          ),
        },
      });
    } else this.history.set(t, { before: snapshot(this.s), used });
    step(this.s, used);
    this.history.delete(t - 121);
    this.frames.delete(t - 121);
    return true;
  }
}

export const shadowCuts = [11, 23, 34, 45, 56, 71];
function volleyShot(s, c, p, angle) {
  const speed = {
    ki: 0.68,
    bigBang: 0.47,
    kunai: 0.64,
    shuriken: 0.6,
    fireball: 0.34,
    fuma: 0.47,
    blackSun: 0.53,
  }[p.type];
  s.shots.push({
    ...p,
    i: c.seat,
    born: s.t,
    x: c.x,
    y: c.y,
    dx: Math.sin(angle) * speed,
    dy: Math.cos(angle) * speed,
    remaining: 72,
    life: Math.ceil(72 / speed),
    size: p.size ?? shotRadius(p.type),
    ...(p.inferno && { blast: p.size + 0.65 }),
    ...(p.type === "bigBang" && { blast: 4.1 }),
  });
}
function wound(s, c, t) {
  t.bleeds ??= {};
  const old = t.bleeds[c.seat];
  t.bleeds[c.seat] = {
    last: s.t,
    marks: 3,
    next: old?.next || s.t + 30,
    until: s.t + 90,
    damage: 2,
  };
  if (!old?.next) t.bleed = (t.bleed || 0) + 1;
}
function spinBeat(s, c, e, beat) {
  const blade = e.type === "bladeSpin";
  for (const t of blade ? zoneTargets(s, e) : [s.cats[e.target]]) {
    if (!t.hp || t.dodge) continue;
    const before = t.hits;
    hit(c, t, { type: e.type, ids: e.ids, damage: e.damage });
    if (t.hits === before) continue;
    if (blade) wound(s, c, t);
    if (superArmor(t)) continue;
    if (!blade && beat === 5)
      displace(
        { x: t.x - Math.sin(e.angle), y: t.y - Math.cos(e.angle) },
        t,
        24,
        7,
      );
    else stagger(t, 9);
  }
}
function ninjaMove(s, c, v) {
  if (c.ninjaCharge) {
    if (v[2] || v[3]) {
      c.ninjaAimX = v[2];
      c.ninjaAimY = v[3];
      c.angle = Math.atan2(v[2], v[3]);
    }
    if (v?.[4] === 3 && c.ninjaCharge < 60) {
      c.ninjaCharge++;
      return;
    }
    const point = { x: c.x + c.ninjaAimX, y: c.y + c.ninjaAimY };
    c.ninjaPower = c.ninjaCharge / 60;
    c.ninjaCharge = 0;
    const range = ninjaRange;
    c.ninjaSeat = selectTarget(
      s,
      c,
      point,
      range,
      (t) => Math.hypot(t.x - c.x, t.y - c.y) <= range,
    ).id;
    // Range gates acquisition only. Bound the chase in time in case a route is blocked.
    c.ninjaDash = 90;
  }
  const t = s.cats[c.ninjaSeat];
  c.cd = c.recovery = 18;
  if (!t?.hp || t.hidden || t.team === c.team) {
    c.ninjaDash = 0;
    signal(c, t ? "Alvo perdido" : "Fora de alcance");
    return;
  }
  const dx = t.x - c.x,
    dy = t.y - c.y;
  const [x, y] = steer(s, c, dx, dy, [], s.effects);
  const stride = Math.min(0.94, Math.max(0, Math.hypot(dx, dy) - 1.2));
  c.angle = Math.atan2(x, y);
  c.moving = stride > 0;
  c.x += x * stride;
  c.y += y * stride;
  for (const tree of coverFor(s)) separate(c, tree);
  resolveWalls(s, c);
  // A roll still avoids damage during its invulnerable frames.
  if (Math.hypot(c.x - t.x, c.y - t.y) > 1.5 || !canMark(s, c, t, 1.5)) {
    if (!--c.ninjaDash) signal(c, "Alvo perdido");
    return;
  }
  c.angle = Math.atan2(t.x - c.x, t.y - c.y);
  c.ninjaDash = 0;
  c.moving = false;
  if (c.skin === 16) {
    const before = t.hits;
    hit(c, t, { type: "chidori", ids: [10], damage: 15 + 27 * c.ninjaPower });
    if (t.hits > before) {
      t.shockAt = s.t;
      if (!superArmor(t)) {
        stunTarget(t, 27);
        t.knockdownAt = s.t;
        t.push = t.glide = 0;
      }
    }
  } else {
    c.cd = c.recovery = 36;
    const spin = addMagic(
      s,
      c,
      { ids: [15], damage: 3 + 3.5 * c.ninjaPower, color: "#5dedff" },
      "palmSpin",
      t,
      1.8,
      36,
      { target: t.seat, angle: c.angle },
    );
    c.palmArmor = spin.total;
    spinBeat(s, c, spin, 0);
  }
}

export const spiritRadius = 11 * Math.sqrt(3);
function gatherSpirit(s, c) {
  if (--c.spirit) return;
  addMagic(
    s,
    c,
    { ids: [6], color: "#77f4ff" },
    "spiritFall",
    { x: c.spiritX, y: c.spiritY },
    spiritRadius,
    46,
  );
  c.cd = c.recovery = 42;
}
function startKiBeam(c, ultimate) {
  c.beamPrep = ultimate ? 18 : c.goldTime ? 21 : 42;
  c.kiBeam = c.beamDuration = c.beamPrep + (ultimate ? 180 : 90);
  c.beamWidth = ultimate ? 2.8 : 1.55;
  c.beamRange = 0;
  c.glide = 0;
}
function kiChannel(s, c, v) {
  const final = c.skin === 18;
  if (
    c.stun ||
    c.freeze ||
    c.lift ||
    c.captive != null ||
    c.sandHold ||
    (!final && v[5] !== -2)
  ) {
    c.kiBeam = 0;
    c.cd = c.recovery = 14;
    return;
  }
  const age = c.beamDuration - c.kiBeam;
  if (v[2] || v[3]) {
    const turn = Math.atan2(v[2], v[3]) - c.angle;
    const limit = age < c.beamPrep ? 0.19 : final ? 0.045 : 0.065;
    c.angle += Math.max(
      -limit,
      Math.min(limit, Math.atan2(Math.sin(turn), Math.cos(turn))),
    );
  }
  const pulse = age - c.beamPrep;
  c.beamRange = final ? 44 : clearDistance(s, c, c.angle, 34);
  if (pulse >= 0 && pulse % 9 === 0) {
    const x = Math.sin(c.angle),
      y = Math.cos(c.angle);
    for (const t of s.cats) {
      const dx = t.x - c.x,
        dy = t.y - c.y,
        front = dx * x + dy * y;
      if (
        t.team === c.team ||
        !t.hp ||
        front < 0 ||
        front > c.beamRange ||
        Math.abs(dx * y - dy * x) > c.beamWidth + bodyRadius
      )
        continue;
      if (
        !final &&
        clearDistance(s, c, Math.atan2(dx, dy), Math.hypot(dx, dy)) <
          Math.hypot(dx, dy)
      )
        continue;
      hit(c, t, {
        ids: [2],
        type: final ? "finalFlash" : "kame",
        damage: final && pulse % 18 === 0 ? 4 : 5,
        beam: true,
      });
    }
  }
  if (!--c.kiBeam) c.cd = c.recovery = 18;
}
