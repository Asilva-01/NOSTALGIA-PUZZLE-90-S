export { LICENSE_ORIGIN_PHRASE as LICENSE_ORIGIN } from '../packages/content-manager/src/schema.ts';

/**
 * Lote 4 (Fliperama pelo mundo) — só Nostalgia. Cenários originais em pixel art 16-bit, no clima de
 * cenário de fliperama dos anos 90: sem personagens, sem texto, sem HUD e sem marca, franquia ou
 * composição de jogo existente. Descrições escritas a partir das imagens.
 */
export type Lote4Entry = {
  id: string;
  file: string;
  name: string;
  description: string;
};

export const LICENSE_DATE = '2026-12-07';
export const COLLECTION = 'Fliperama pelo mundo';
/** Primeira fase do lote (97–108 com 64 peças; 109–120 repetem as artes com 100). */
export const FIRST_PHASE = 97;
export const ID_PREFIX = 'arcade-';

export const LOTE4_ENTRIES: Lote4Entry[] = [
  { id: 'arcade-templo-cerejeiras', file: '01-templo-cerejeiras.jpg', name: 'Templo com cerejeiras', description: 'Pagode vermelho no alto da escadaria, portal torii, lanternas de pedra e pétalas rosa caindo com uma montanha nevada ao fundo no pôr do sol.' },
  { id: 'arcade-mercado-noturno', file: '02-mercado-noturno.jpg', name: 'Mercado noturno de lanternas', description: 'Rua de pedra molhada sob fios de lanternas vermelhas e douradas, barracas com panelas fumegando, cestos de bolinhos e um dragão dourado no telhado.' },
  { id: 'arcade-porto-entardecer', file: '03-porto-entardecer.jpg', name: 'Porto ao entardecer', description: 'Cais de madeira com caixotes, barris e cordas, barcos de pesca e um veleiro na água laranja, guindaste ao fundo e gaivotas sob um sol gigante.' },
  { id: 'arcade-cassinos-neon', file: '04-cassinos-neon.jpg', name: 'Avenida de neon no deserto', description: 'Cassinos inventados com neon rosa, ciano e amarelo em formas de estrela, dado e cartas, palmeiras na avenida e montanhas sob um céu estrelado. Sem nome de lugar nem marca.' },
  { id: 'arcade-vila-india', file: '05-vila-india.jpg', name: 'Vila com elefante enfeitado', description: 'Praça de vila ao fim da tarde: elefante com manta colorida e pinturas, templinho branco com guirlandas de flores, casas de barro, potes e uma figueira gigante.' },
  { id: 'arcade-praia-cachoeira', file: '06-praia-cachoeira.jpg', name: 'Praia tropical com cachoeira', description: 'Enseada de água turquesa com uma cachoeira despencando do penhasco, canoa colorida na areia branca, coqueiros, hibiscos e céu azul cheio de nuvens.' },
  { id: 'arcade-palacio-dourado', file: '07-palacio-dourado.jpg', name: 'Palácio dourado', description: 'Pátio real com torres douradas em camadas, telhados vermelhos, mosaicos azuis, leões dourados de guarda e lagoa de flores de lótus cor-de-rosa.' },
  { id: 'arcade-vila-neve', file: '08-vila-neve.jpg', name: 'Vila na neve', description: 'Chalés de madeira com janelas acesas, pinheiros cobertos de neve, lago congelado, boneco de neve e aurora boreal sobre montanhas pontiagudas.' },
  { id: 'arcade-hangar', file: '09-hangar.jpg', name: 'Hangar ao pôr do sol', description: 'Hangar enorme aberto para a pista, com dois aviões de hélice e um jato sem marca, carrinho de ferramentas, pneus, barris e o céu laranja e magenta lá fora.' },
  { id: 'arcade-ruinas', file: '10-ruinas.jpg', name: 'Ruínas à beira-mar', description: 'Colunas de mármore quebradas, degraus de um anfiteatro, oliveiras e buganvílias roxas num penhasco sobre o mar azul com veleiros brancos.' },
  { id: 'arcade-feira-brasileira', file: '11-feira-brasileira.jpg', name: 'Feira de rua brasileira', description: 'Barracas de lona listrada com caixotes de manga, mamão, banana, abacaxi e melancia, bandeirinhas coloridas e casarões antigos de fachada colorida.' },
  { id: 'arcade-terraco-metropole', file: '12-terraco-metropole.jpg', name: 'Terraço da metrópole', description: 'Terraço à noite com varal de luzes, caixas-d’água, espreguiçadeiras e um pergolado de neon diante de arranha-céus iluminados, ponte e lua cheia.' },
];
