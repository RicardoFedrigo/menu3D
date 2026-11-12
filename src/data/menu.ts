import type { DishId } from '../three/models';

export type Category = 'Entradas' | 'Principais' | 'Sobremesas' | 'Bebidas';

export interface DishView {
  azimuth: number;
  elevation: number;
  fov?: number;
  zoom?: number;
}

export interface Dish {
  id: DishId;
  name: string;
  category: Category;
  price: number;
  tagline: string;
  description: string;
  ingredients: string[];
  pairing: string;
  prepTime: string;
  serves: string;
  realSize: string;
  badge?: string;
  view: DishView;
  palette: { glow: string; plate: string };
}

export const categories: Category[] = ['Entradas', 'Principais', 'Sobremesas', 'Bebidas'];

export const dishes: Dish[] = [
  {
    id: 'bruschetta',
    name: 'Bruschetta di Pomodoro',
    category: 'Entradas',
    price: 38,
    tagline: 'Pão de fermentação natural, tomate confitado e burrata',
    description:
      'Fatias de pão de fermentação natural de 48 horas, tostadas na brasa e esfregadas com alho. Recebem tomate-cereja confitado, burrata cremosa, manjericão fresco e um fio generoso de azeite extravirgem.',
    ingredients: ['Pão de fermentação natural', 'Tomate-cereja confitado', 'Burrata', 'Manjericão', 'Azeite extravirgem', 'Alho'],
    pairing: 'Espumante méthode champenoise ou água tônica artesanal.',
    prepTime: '12 min',
    serves: '2 pessoas',
    realSize: 'Tábua de 24 cm · 2 fatias',
    badge: 'Para dividir',
    view: { azimuth: 34, elevation: 31, fov: 32, zoom: 0.98 },
    palette: { glow: 'rgba(196, 132, 74, 0.3)', plate: '#19130d' },
  },
  {
    id: 'burger',
    name: 'Smash da Casa',
    category: 'Principais',
    price: 56,
    tagline: 'Blend bovino 180 g, queijo maturado e pão brioche',
    description:
      'Dois discos de blend bovino de 180 g selados na chapa, queijo maturado derretido, tomate, cebola roxa, alface e molho da casa no pão brioche tostado na manteiga.',
    ingredients: ['Blend bovino 180 g', 'Queijo maturado', 'Pão brioche', 'Tomate', 'Cebola roxa', 'Alface', 'Molho da casa'],
    pairing: 'Pilsen gelada ou um malbec jovem.',
    prepTime: '18 min',
    serves: '1 pessoa',
    realSize: 'Ø 11 cm · 8 cm de altura',
    badge: 'Mais pedido',
    view: { azimuth: 30, elevation: 16, fov: 30, zoom: 0.98 },
    palette: { glow: 'rgba(214, 143, 72, 0.36)', plate: '#1a130c' },
  },
  {
    id: 'pizza',
    name: 'Margherita di Bufala',
    category: 'Principais',
    price: 72,
    tagline: 'Massa de 48 h, mozzarella de búfala e basílico',
    description:
      'Massa de fermentação lenta, molho de tomate italiano, mozzarella de búfala e folhas de basílico. Finalizada com azeite extravirgem e uma borda alta, crocante e aerada.',
    ingredients: ['Massa de 48 h', 'Molho de tomate italiano', 'Mozzarella de búfala', 'Basílico', 'Azeite extravirgem'],
    pairing: 'Chianti Classico ou uma limonada siciliana.',
    prepTime: '20 min',
    serves: '2–3 pessoas',
    realSize: 'Ø 30 cm · 6 fatias',
    view: { azimuth: 24, elevation: 37, fov: 32, zoom: 0.98 },
    palette: { glow: 'rgba(199, 78, 48, 0.32)', plate: '#1b110d' },
  },
  {
    id: 'ramen',
    name: 'Tonkotsu Ramen',
    category: 'Principais',
    price: 64,
    tagline: 'Caldo de porco 12 h, chashu e ovo marinado',
    description:
      'Caldo tonkotsu cozido por 12 horas, noodles frescos, duas fatias de chashu, ovo marinado, cebolinha e nori. Servido bem quente, com óleo aromático de alho.',
    ingredients: ['Caldo tonkotsu 12 h', 'Noodles frescos', 'Chashu de porco', 'Ovo marinado', 'Cebolinha', 'Nori'],
    pairing: 'Saquê junmai ou chá gelado de cevada.',
    prepTime: '15 min',
    serves: '1 pessoa',
    realSize: 'Ø 18 cm · 700 ml',
    view: { azimuth: 30, elevation: 30, fov: 32, zoom: 0.98 },
    palette: { glow: 'rgba(190, 111, 58, 0.3)', plate: '#1a120c' },
  },
  {
    id: 'sushi',
    name: 'Sushi do Chef',
    category: 'Principais',
    price: 88,
    tagline: 'Seleção do dia: niguiri, maki e acompanhamentos',
    description:
      'Uma seleção de seis peças montadas na hora pelo chef: três niguiris de salmão, três maki de atum e pepino, wasabi fresco, gari e shoyu da casa.',
    ingredients: ['Salmão', 'Atum', 'Arroz koshihikari', 'Nori', 'Pepino', 'Wasabi fresco', 'Gari'],
    pairing: 'Saquê nigori ou chá verde sencha.',
    prepTime: '20 min',
    serves: '1–2 pessoas',
    realSize: 'Ø 22 cm · 6 peças',
    badge: 'Do chef',
    view: { azimuth: 28, elevation: 38, fov: 32, zoom: 0.98 },
    palette: { glow: 'rgba(96, 128, 108, 0.24)', plate: '#101513' },
  },
  {
    id: 'pasta',
    name: 'Fettuccine al Pesto',
    category: 'Principais',
    price: 58,
    tagline: 'Massa fresca, pesto de basílico e tomate-cereja',
    description:
      'Fettuccine fresca enrolada à mão, pesto de basílico com pinoli e parmesão de 24 meses, tomate-cereja assado e lascas de parmesão. Simples, verde e vibrante.',
    ingredients: ['Fettuccine fresca', 'Pesto de basílico', 'Pinoli', 'Parmesão 24 meses', 'Tomate-cereja', 'Azeite extravirgem'],
    pairing: 'Vermentino ou um chá de capim-limão gelado.',
    prepTime: '16 min',
    serves: '1 pessoa',
    realSize: 'Ø 26 cm',
    view: { azimuth: 26, elevation: 38, fov: 31, zoom: 0.98 },
    palette: { glow: 'rgba(150, 164, 92, 0.25)', plate: '#14150e' },
  },
  {
    id: 'brownie',
    name: 'Brownie & Baunilha',
    category: 'Sobremesas',
    price: 32,
    tagline: 'Chocolate 70%, sorvete de baunilha e flor de sal',
    description:
      'Brownie denso de chocolate 70%, servido morno com sorvete de baunilha bourbon, calda de chocolate meio amargo, folhas de hortelã e flor de sal.',
    ingredients: ['Chocolate 70%', 'Sorvete de baunilha bourbon', 'Calda de chocolate', 'Manteiga', 'Ovos caipiras', 'Flor de sal'],
    pairing: 'Café coado ou um whisky de malte.',
    prepTime: '10 min',
    serves: '1 pessoa',
    realSize: 'Prato de 18 cm',
    badge: 'Feito na hora',
    view: { azimuth: 34, elevation: 20, fov: 30, zoom: 0.98 },
    palette: { glow: 'rgba(138, 86, 54, 0.3)', plate: '#17110d' },
  },
  {
    id: 'lemonade',
    name: 'Limonada Siciliana',
    category: 'Bebidas',
    price: 18,
    tagline: 'Limão-siciliano, hortelã e água com gás',
    description:
      'Limões sicilianos espremidos na hora, xarope de açúcar demerara, hortelã fresca e água com gás. Servida em copo alto, com gelo e uma rodela de limão.',
    ingredients: ['Limão-siciliano', 'Hortelã', 'Açúcar demerara', 'Água com gás', 'Gelo'],
    pairing: 'Perfeita para limpar o paladar entre os pratos.',
    prepTime: '5 min',
    serves: '1 pessoa',
    realSize: '350 ml · 16 cm de altura',
    badge: 'Sem álcool',
    view: { azimuth: 24, elevation: 17, fov: 30, zoom: 0.97 },
    palette: { glow: 'rgba(220, 192, 92, 0.27)', plate: '#17150c' },
  },
];

export function dishById(id: string): Dish | undefined {
  return dishes.find((dish) => dish.id === id);
}

export function formatPrice(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(value);
}
