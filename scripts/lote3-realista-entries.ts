export { LICENSE_ORIGIN_PHRASE as LICENSE_ORIGIN } from '../packages/content-manager/src/schema.ts';

/** Lote 3 (realista retrô) — só Nostalgia. Títulos de LISTA.txt; descrições escritas a partir das imagens. */
export type Lote3Entry = {
  id: string;
  file: string;
  name: string;
  description: string;
};

export const LICENSE_DATE = '2026-11-29';
export const COLLECTION = "Retrô realista";
/** Primeira fase do lote (fases 51–73 com 64 peças; 74–96 repetem com 100). */
export const FIRST_PHASE = 51;

export const LOTE3_ENTRIES: Lote3Entry[] = [
  { id: 'realista-varzea', file: '00a-varzea-anos-90.jpg', name: 'Várzea anos 90', description: 'Fim de tarde no campo de terra: traves de madeira, caixa-d’água ao fundo, casas simples e a pelada correndo solta. Sem escudo de time, só poeira dourada.' },
  { id: 'realista-quarto-videogame', file: '00b-quarto-videogame.jpg', name: 'Quarto com videogame', description: 'TV de tubo ligada no quarto, console e cartuchos no tapete, beliche e pôsteres genéricos na parede. Sábado de manhã em versão fotográfica.' },
  { id: 'realista-esquina-padaria', file: '00c-esquina-padaria-fliperama.jpg', name: 'Esquina com padaria e fliperama', description: 'Balcão de padaria com doces na vitrine, neon de fliperama ao lado e um sedã quadradão estacionado. Esquina de bairro, nenhuma marca real.' },
  { id: 'realista-vestiario', file: '01-vestiario-retro.jpg', name: 'Vestiário retrô', description: 'Camisas listradas no cabide, bolas de couro gastas, banco de madeira e azulejo antigo. O cheiro de vestiário de clube de bairro.' },
  { id: 'realista-arquibancada', file: '02-arquibancada-estadio.jpg', name: 'Arquibancada de estádio lotado', description: 'Bandeirinhas coloridas, torcida espremida no cimento e o jogo lá embaixo. Estádio inventado, sem escudo nem patrocinador.' },
  { id: 'realista-pelada-rua', file: '03-pelada-na-rua.jpg', name: 'Pelada na rua', description: 'Rua de paralelepípedo, casinhas coloridas e a molecada disputando a bola entre os carros que não passam. Gol de chinelo, claro.' },
  { id: 'realista-album-figurinhas', file: '04-album-figurinhas.jpg', name: 'Álbum de figurinhas genérico', description: 'Mesa da cozinha, álbum aberto, pacotinhos e a concentração de quem procura a figurinha que falta. Figurinhas inventadas, sem time nem jogador real.' },
  { id: 'realista-fliperama', file: '05-fliperama-interior.jpg', name: 'Fliperama por dentro', description: 'Fileira de gabinetes com telas acesas, piso xadrez, fichas no balcão e bicicletas encostadas. Jogos genéricos, nenhum personagem famoso.' },
  { id: 'realista-locadora', file: '06-locadora-de-video.jpg', name: 'Locadora de vídeo', description: 'Prateleiras de fitas do chão ao teto, TV no balcão e a escolha do filme do fim de semana. Capas inventadas, sem título real.' },
  { id: 'realista-festa-junina', file: '07-festa-junina.jpg', name: 'Festa junina de rua', description: 'Bandeirinhas cruzando a rua, barracas iluminadas, fogueira e gente fantasiada de caipira. Noite de quentão e pescaria.' },
  { id: 'realista-sala-tv', file: '08-sala-tv-familia.jpg', name: 'Sala com TV de tubo e família', description: 'Família no sofá de tecido, TV de tubo com antena, estante de madeira e pipoca na mesinha. Programa inventado na tela.' },
  { id: 'realista-cozinha-vo', file: '09-cozinha-de-vo.jpg', name: 'Cozinha de vó', description: 'Toalha xadrez, potes no armário, geladeira antiga e bolo saindo do forno. A vó mexendo a panela, o gato esperando a sobra.' },
  { id: 'realista-praia', file: '10-praia-lotada-anos-90.jpg', name: 'Praia lotada anos 90', description: 'Guarda-sóis coloridos até o horizonte, frescobol, vendedor ambulante e o sol se pondo. Domingo de praia cheia, sem marca nos guarda-sóis.' },
  { id: 'realista-feira-livre', file: '11-feira-livre.jpg', name: 'Feira livre', description: 'Lonas listradas, caixotes de frutas e verduras, balança de feirante e o movimento da manhã. Pastel ao fundo, preço no papelão.' },
  { id: 'realista-quintal-pipa', file: '12-quintal-pipa-gude.jpg', name: 'Quintal com pipa e bolinha de gude', description: 'Terreiro de terra batida, varal de roupa, pipa no céu e a roda de bolinha de gude no chão. Tarde de férias sem pressa.' },
  { id: 'realista-sala-aula', file: '13-sala-de-aula-anos-80.jpg', name: 'Escola / sala de aula anos 80', description: 'Carteiras de madeira, quadro-negro com giz, janelas basculantes e a professora corrigindo caderno. Escola pública de antigamente.' },
  { id: 'realista-parque-noite', file: '14-parque-diversoes-noite.jpg', name: 'Parque de diversões à noite', description: 'Carrossel iluminado, barracas de prenda, algodão-doce e a multidão sob as luzes. Parque itinerante inventado, sem marca.' },
  { id: 'realista-ponto-onibus', file: '15-ponto-de-onibus.jpg', name: 'Ponto de ônibus', description: 'Abrigo de concreto com placa de ponto, gente esperando e o ônibus antigo chegando na avenida. Linha e empresa inventadas.' },
  { id: 'realista-pipoca-algodao', file: '16-carrinho-pipoca-algodao.jpg', name: 'Carrinho de pipoca e algodão-doce', description: 'Carrinho de pipoca na praça ao entardecer, algodão-doce colorido e crianças em volta. Pracinha com coreto e postes acesos.' },
  { id: 'realista-lanchonete', file: '17-lanchonete-balcao.jpg', name: 'Lanchonete com balcão', description: 'Banquetas giratórias, balcão de fórmica, chapa quente e TV no alto passando futebol. Cardápio de parede, nenhum logo de refrigerante.' },
  { id: 'realista-mercadinho', file: '18-mercadinho-bairro.jpg', name: 'Mercadinho de bairro', description: 'Prateleiras de madeira lotadas, sacos de farinha, balança no balcão e o dono anotando fiado na caderneta. Embalagens genéricas.' },
  { id: 'realista-toca-discos', file: '19-quarto-toca-discos.jpg', name: 'Quarto com toca-discos e vinis', description: 'Toca-discos na estante, pilhas de vinil, caixas de som e pôsteres sem artista real. Domingo de ouvir o lado B.' },
  { id: 'realista-cinema-bairro', file: '20-cinema-bairro.jpg', name: 'Cinema de bairro', description: 'Bilheteria iluminada, cartazes emoldurados, tapete vermelho e a pipoqueira no saguão. Filme inventado no letreiro.' },
];
