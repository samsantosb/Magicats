export const breeds = [
  { name: "Angorá polar", fur: "#e4f6ff", mark: "#64bfd5" },
  {
    name: "Maine Coon",
    fur: "#97715b",
    mark: "#503a37",
    eye: "#afd06b",
    bib: "#ffe4bd",
  },
  {
    name: "Sphynx",
    fur: "#e4b1a5",
    mark: "#a57076",
    eye: "#8edfcc",
    bib: "#f5cabc",
  },
  {
    name: "Gato de rua",
    fur: "#39374a",
    mark: "#211e30",
    eye: "#ffbc49",
    bib: "#fff4de",
  },
  {
    name: "Laranja rajado",
    fur: "#ffa23d",
    mark: "#b94b20",
    eye: "#9cc75e",
    bib: "#ffe4aa",
  },
  {
    name: "British Shorthair",
    fur: "#838793",
    mark: "#838793",
    eye: "#ffbd50",
    bib: "#838793",
  },
  {
    name: "Branco",
    fur: "#fffaf1",
    mark: "#e4e3ed",
    eye: "#65cbf5",
    bib: "#fffaf1",
  },
  {
    name: "Siamês",
    fur: "#f5d9b4",
    mark: "#574049",
    eye: "#68d5fc",
    bib: "#e2bb99",
  },
  {
    name: "Tricolor",
    fur: "#fff0d7",
    mark: "#383748",
    eye: "#98c979",
    bib: "#fff7eb",
  },
  {
    name: "Azul russo",
    fur: "#899bb4",
    mark: "#425471",
    eye: "#a6efab",
    bib: "#d8efff",
  },
  {
    name: "Scottish Fold",
    fur: "#f4d3aa",
    mark: "#ad745c",
    eye: "#43a895",
    bib: "#fff4dc",
  },
  {
    name: "Bengal",
    fur: "#eca948",
    mark: "#673939",
    eye: "#b2e471",
    bib: "#fff0ba",
  },
  {
    name: "Smoking",
    fur: "#42384a",
    mark: "#211b30",
    bib: "#ffeeda",
    eye: "#c9ff6e",
  },
  {
    name: "Ragdoll",
    fur: "#f6e8d7",
    mark: "#776785",
    bib: "#fff7f0",
    eye: "#57d6fc",
  },
  {
    name: "Abissínio",
    fur: "#dc9351",
    mark: "#814131",
    bib: "#ffe2aa",
    eye: "#74ddad",
  },
  {
    name: "Li Hua",
    fur: "#bb895a",
    mark: "#543935",
    bib: "#ffe9bd",
    eye: "#98edb8",
  },
  {
    name: "Bombaim",
    fur: "#211e31",
    mark: "#100f1e",
    bib: "#373346",
    eye: "#ff254a",
  },
  {
    name: "Abissínio dourado",
    fur: "#efab57",
    mark: "#a35332",
    bib: "#fff0c7",
    eye: "#40fff4",
  },
  {
    name: "Korat",
    fur: "#393951",
    mark: "#232437",
    bib: "#d6d6e6",
    eye: "#a4edff",
  },
  {
    name: "Somali",
    fur: "#c2733e",
    mark: "#52333a",
    bib: "#ffe4b6",
    eye: "#73deed",
  },
];
export const validBreed = (i) =>
  Number.isInteger(i) && i >= 0 && i < breeds.length;
export const appearance = (i) => (validBreed(i) ? i : 0);
export const identities = [
  ["Maré", "Paciente, espera a hora de virar a luta."],
  ["Pavio", "Esquentado, põe fogo até na própria cauda."],
  ["Clara", "Cuida primeiro de quem ficou pra trás."],
  ["Vésper", "Calculista, desgasta a presa à distância."],
  ["Zíper", "Adora provocar e sumir antes do troco."],
  ["Bento", "Um gigante tranquilo até mexerem com a turma."],
  ["Amora", "Cultiva amizades que mordem."],
  ["Farrapo", "Brigão de beco, nunca larga a presa."],
  ["Geada", "Fria, metódica e dona do ritmo."],
  ["Rebite", "Cavaleiro teimoso, sempre na linha de frente."],
  ["Lira", "Toca flauta até os rivais perderem o passo."],
  ["Faísca", "Impaciente, dispara antes do primeiro trovão."],
  ["Piche", "Um acidente por vez. Tudo sob controle."],
  ["Tique", "Chega amanhã, mas nunca se atrasa."],
  ["Duna", "Paciente como uma pedra ao sol."],
  ["Sakat", "Calmo no passo, veloz no bastão."],
  ["Saruske", "Silencioso. Espera a esquiva e ataca num clarão."],
  ["Batuto", "Impulsivo. Uma sombra nunca vem sozinha."],
  ["Benedita", "Altiva. Uma rainha nunca recua."],
  ["Boku", "Coração de sol. A energia vem da turma."],
];
export const mageLooks = (roster) => roster.map((id) => signatureCats[id]);
export function portrait(i) {
  const { fur, mark, eye = "#91e6fa", bib = "#fff5d3" } = breeds[i];
  const ear =
    i === 2
      ? "M11 29Q-1 15 4 4L21 18H39L56 4Q61 15 49 29"
      : "M9 32L8 9L24 19H36L52 9L51 32";
  const pattern = [
    '<path d="M30 16L34 23L30 29L26 23Z" fill="#ffe18d"/>',
    '<path d="M9 17L5 3L16 15M51 17L55 3L44 15M7 32L1 40L12 41L8 48L23 48H37L52 48L48 41L59 40L53 32" fill="#97715b"/>',
    '<path d="M21 20Q30 24 39 20M23 25Q30 28 37 25" fill="none" stroke="#ad7375" stroke-width="1.6"/>',
    '<path d="M14 45Q26 40 30 27Q34 41 46 45Q30 56 14 45" fill="#fff4de"/><path d="M11 27L17 38" stroke="#eea894" stroke-width="2"/>',
    "",
    "",
    "",
    '<ellipse cx="30" cy="34" rx="17" ry="14" fill="#574049"/>',
    '<path fill="#f79843" d="M10 34Q13 13 31 16Q33 30 10 39"/><path fill="#383748" d="M34 16Q52 20 51 35L39 31Z"/>',
    '<path d="M11 27Q30 6 49 27L40 21L30 26L20 21Z" fill="#657c99"/>',
    '<path fill="#ba805f" d="M7 14L23 17L11 28ZM53 14L37 17L49 28Z"/><path d="M22 16Q30 28 38 16" fill="#fff2dc"/>',
    '<path fill="#603127" d="M22 16L29 24L27 15L35 23L37 16ZM9 30l7 2-6 4ZM51 30l-7 2 6 4Z"/><circle cx="14" cy="41" r="2" fill="#633333"/>',
    '<path fill="#fff0dc" d="M12 43Q27 39 30 21Q36 40 49 44Q30 55 12 43"/>',
    '<path fill="#776785" d="M10 29L27 20L30 34L35 20L51 29L42 39L30 36L16 40Z"/>',
    '<path fill="#943729" d="M19 19L28 25L30 16L33 25L41 18L30 31Z"/>',
    '<path fill="#583b30" d="M8 29l10 2-9 3m42-5-9 2 9 3M10 37l8 1-6 3m38-4-8 1 6 3"/><path fill="#e9b65e" stroke="#773e30" stroke-width="2" d="M2 22Q16 15 30 3Q42 14 58 22Q31 29 2 22Z"/><path fill="#18645a" d="M5 21Q30 25 55 21L58 24Q30 29 2 24Z"/><path stroke="#ad3925" stroke-width="3" d="M50 23L54 36"/>',
    ...["M25 22l5 3 5-3-5 5Z", "M26 22l8 5m0-5-8 5"].map(
      (symbol, k) =>
        (k ? '<path fill="#fff2c4" d="M12 43L30 30L48 43Q30 58 12 43"/>' : "") +
        `<path fill="${k ? "#ffb239" : "#242039"}" d="M16 21Q18 14 13 11L25 16Q23 10 29 6L34 15L44 11L41 21Z"/><path fill="${k ? "#144884" : "#352748"}" d="M6 18Q30 22 54 18L52 28H8Z"/><rect x="16" y="20" width="28" height="9" rx="2" fill="#cfdeeb" stroke="#28364f"/><path stroke="#233650" stroke-width="1.7" fill="none" d="${symbol}M19 24h2m18 0h2"/>`,
    ),
    '<path fill="#222336" d="M15 19Q18 13 13 8L24 14Q24 7 32 2L36 14Q40 8 49 8L42 20L30 28Z"/><path fill="#f9cf77" d="M15 22L30 25L45 22L30 28Z"/>',
    '<path fill="#4d3133" d="M10 20L21 15Q18 10 14 6Q23 5 32 13Q33 7 43 4L39 15L53 18L31 24L22 19L12 25Z"/><path fill="#ffe5b2" d="M12 42L30 29L48 42Q30 59 12 42"/>',
  ][i];
  return `<svg viewBox="0 0 60 56" aria-hidden="true"><path d="${ear}" fill="${i === 7 ? mark : fur}" stroke="#452e35" stroke-width="2"/><path fill="#e78780" d="M11 14L14 26L20 21ZM49 14L46 26L40 21Z"/><ellipse cx="30" cy="33" rx="${i === 2 ? 19 : i === 5 ? 25 : 23}" ry="18" fill="${fur}"/>${pattern}
 ${[1, 4].includes(i) ? `<path fill="${mark}" d="M19 18L25 16L25 26ZM27 15H33L30 27ZM35 16L41 18L35 26ZM7 31L15 34L7 36ZM53 31L45 34L53 36Z"/>` : ""}
 <ellipse cx="30" cy="42" rx="10" ry="6" fill="${bib}"/>
 ${[19, 41].map((x) => `<ellipse cx="${x}" cy="33" rx="4.3" ry="5.6" fill="#251f30" stroke="${i === 6 && x === 41 ? "#e49c3d" : eye}" stroke-width="1.7"/><circle cx="${x - 1}" cy="31" r="1.5" fill="white"/>`).join("")}
 ${i >= 16 ? `<path d="M12 27L23 30M48 27L37 30" stroke="#302138" stroke-width="2" stroke-linecap="round"/><path fill="${["#504064", "#f98e30", "#fff1db", "#fa732c"][i - 16]}" stroke="${["#ad3050", "#18386e", "#e9b34d", "#184992"][i - 16]}" stroke-width="2" d="M7 52L13 46Q30 56 47 46L53 52Q30 59 7 52Z"/>` : ""}
 <path d="M26 38H34L30 42Z" fill="${i === 5 ? "#363642" : "#88434b"}"/><path d="M25 43Q27 45 30 42Q33 45 35 43" fill="none" stroke="#56333e" stroke-width="1.4"/></svg>`;
}

// Index by mage. An explicit zero keeps the original class-colored coat.
export const signatureCats = [
  7, 4, 6, 2, 9, 1, 8, 3, 0, 5, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19,
];
export function magePortrait(id, coat, fur, icon) {
  const face = portrait(id).replace(
    "viewBox=",
    'x="1" y="4" width="58" height="54" viewBox=',
  );
  return `<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="29" fill="${coat}" stroke="#f9d695" stroke-width="2"/>${id ? face : face.replaceAll("#97c9e8", fur)}<circle cx="48" cy="48" r="11" fill="#15313d" stroke="#ffdb91" stroke-width="2"/><g color="#fff0b9">${icon.replace("viewBox=", 'x="40" y="40" width="16" height="16" viewBox=')}</g></svg>`;
}
