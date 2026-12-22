/** Everything that can fall, and every dish on the menu. Dishes are listed from the plate up. */
export const FOODS = [
  'toast', 'butter', 'egg', 'pancake', 'syrup', 'bun', 'patty', 'cheese', 'buntop', 'vanilla', 'choc', 'cream', 'cherry', 'noodles', 'sauce',
  'meatball', 'basil', 'lettuce', 'tomato', 'onion', 'waffle', 'strawberry', 'blueberry', 'banana', 'cookie', 'chocolate', 'marshmallow',
  'rice', 'salmon', 'avocado',
] as const;
export const SILLY = ['duck', 'sock', 'clock', 'teddy', 'hat', 'cactus'] as const;
export type Food = (typeof FOODS)[number];
export type SillyThing = (typeof SILLY)[number];
export type Kind = Food | SillyThing | 'lid';

/** How the ticket and screen readers name each thing. */
export const NAMES: Record<Kind, string> = {
  toast: 'toast', butter: 'butter', egg: 'fried egg', pancake: 'pancake', syrup: 'syrup', bun: 'bun', patty: 'burger', cheese: 'cheese', buntop: 'top bun',
  vanilla: 'vanilla scoop', choc: 'chocolate scoop', cream: 'whipped cream', cherry: 'cherry', noodles: 'noodles', sauce: 'tomato sauce', meatball: 'meatballs',
  basil: 'basil', lettuce: 'lettuce', tomato: 'tomato', onion: 'onion', waffle: 'waffle', strawberry: 'strawberry', blueberry: 'blueberries',
  banana: 'banana', cookie: 'cookie', chocolate: 'chocolate', marshmallow: 'marshmallow', rice: 'rice', salmon: 'salmon', avocado: 'avocado',
  duck: 'rubber duck', sock: 'sock', clock: 'alarm clock', teddy: 'teddy', hat: 'party hat', cactus: 'cactus', lid: 'silver lid',
};

/** How much each thing raises the pile, in world units. */
export const THICK: Record<Kind, number> = {
  toast: 9, butter: 8, egg: 6, pancake: 9, syrup: 4, bun: 13, patty: 10, cheese: 9, buntop: 24, vanilla: 21, choc: 21, cream: 16, cherry: 14, noodles: 14,
  sauce: 7, meatball: 17, basil: 6, lettuce: 8, tomato: 9, onion: 7, waffle: 9, strawberry: 15, blueberry: 12, banana: 9, cookie: 8, chocolate: 7,
  marshmallow: 16, rice: 14, salmon: 7, avocado: 8, duck: 22, sock: 14, clock: 26, teddy: 26, hat: 26, cactus: 28, lid: 0,
};

export interface Dish { id: string; name: string; tier: 0 | 1 | 2; steps: Food[] }
export const DISHES: Dish[] = [
  { id: 'eggtoast', name: 'Egg on toast', tier: 0, steps: ['toast', 'butter', 'egg'] },
  { id: 'smore', name: "S'more", tier: 0, steps: ['cookie', 'chocolate', 'marshmallow', 'cookie'] },
  { id: 'stack', name: 'Short stack', tier: 0, steps: ['pancake', 'pancake', 'butter', 'syrup'] },
  { id: 'burger', name: 'Cheeseburger', tier: 0, steps: ['bun', 'patty', 'cheese', 'buntop'] },
  { id: 'sundae', name: 'Sundae', tier: 1, steps: ['choc', 'vanilla', 'cream', 'cherry'] },
  { id: 'spaghetti', name: 'Spaghetti', tier: 1, steps: ['noodles', 'sauce', 'meatball', 'basil'] },
  { id: 'rice', name: 'Salmon rice', tier: 1, steps: ['rice', 'salmon', 'avocado', 'egg'] },
  { id: 'waffle', name: 'Berry waffle', tier: 1, steps: ['waffle', 'cream', 'strawberry', 'blueberry'] },
  { id: 'melt', name: 'Tomato melt', tier: 2, steps: ['toast', 'lettuce', 'tomato', 'cheese', 'toast'] },
  { id: 'split', name: 'Banana split', tier: 2, steps: ['banana', 'vanilla', 'choc', 'syrup', 'cherry'] },
  { id: 'brunch', name: 'Brunch tower', tier: 2, steps: ['waffle', 'avocado', 'tomato', 'egg', 'basil'] },
  { id: 'deluxe', name: 'Deluxe burger', tier: 2, steps: ['bun', 'patty', 'lettuce', 'tomato', 'onion', 'buntop'] },
];

/** What a plate that went out wrong is called. The first six match SILLY, in order. */
export const TWISTS = ['duck', 'sock', 'clock', 'teddy', 'hat', 'cactus', 'mixed', 'half'] as const;
export type Twist = (typeof TWISTS)[number];
export const TWIST_NAMES: Record<Twist, string> = {
  duck: 'Quacking', sock: 'Sock-hop', clock: 'Tick-tock', teddy: 'Cuddly', hat: 'Party', cactus: 'Prickly', mixed: 'Muddled', half: 'Half-made',
};
const lower = (n: string) => (n.startsWith("S'") ? "s'more" : n.charAt(0).toLowerCase() + n.slice(1));
export const twistName = (dish: number, t: Twist) => `${TWIST_NAMES[t]} ${lower(DISHES[dish].name)}`;
