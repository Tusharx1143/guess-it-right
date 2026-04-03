export type Category = 'animals' | 'plants' | 'fruits' | 'vegetables' | 'bollywood';
export type Difficulty = 'easy' | 'medium' | 'hard';

export interface WordEntry {
  word: string;
  hint: string;
}

const wordBank: Record<Category, Record<Difficulty, WordEntry[]>> = {
  animals: {
    easy: [
      { word: 'CAT', hint: 'A popular household pet that purrs' },
      { word: 'DOG', hint: 'Man\'s best friend' },
      { word: 'COW', hint: 'Gives us milk' },
      { word: 'HEN', hint: 'Lays eggs on a farm' },
      { word: 'BEE', hint: 'Makes honey and pollinates flowers' },
      { word: 'OWL', hint: 'A nocturnal bird known for wisdom' },
      { word: 'FOX', hint: 'Clever red wild animal' },
      { word: 'RAT', hint: 'Small rodent that lives in cities' },
    ],
    medium: [
      { word: 'TIGER', hint: 'Largest big cat, lives in jungles' },
      { word: 'HORSE', hint: 'Used for riding and racing' },
      { word: 'SHARK', hint: 'Apex predator of the ocean' },
      { word: 'EAGLE', hint: 'National bird of many countries, soars high' },
      { word: 'ZEBRA', hint: 'Black and white striped African animal' },
      { word: 'KOALA', hint: 'Australian marsupial that eats eucalyptus' },
      { word: 'PANDA', hint: 'Black and white bear from China' },
      { word: 'BISON', hint: 'Large horned animal of North American plains' },
    ],
    hard: [
      { word: 'CHEETAH', hint: 'Fastest land animal on earth' },
      { word: 'PLATYPUS', hint: 'Egg-laying mammal with a duck bill' },
      { word: 'FLAMINGO', hint: 'Pink bird that stands on one leg' },
      { word: 'PANGOLIN', hint: 'Scaly mammal that rolls into a ball' },
      { word: 'PELICAN', hint: 'Seabird with a large throat pouch' },
      { word: 'MONGOOSE', hint: 'Famous for fighting cobras in India' },
      { word: 'ANACONDA', hint: 'World\'s largest snake by weight' },
      { word: 'ALBATROSS', hint: 'Seabird with the longest wingspan' },
    ],
  },
  plants: {
    easy: [
      { word: 'ROSE', hint: 'Red flower given on Valentine\'s Day' },
      { word: 'FERN', hint: 'Leafy plant found in forests, no flowers' },
      { word: 'PALM', hint: 'Tropical tree found on beaches' },
      { word: 'MINT', hint: 'Herb used in chutney and tea' },
      { word: 'ALOE', hint: 'Succulent plant used for skin burns' },
    ],
    medium: [
      { word: 'CACTUS', hint: 'Desert plant with sharp spines' },
      { word: 'ORCHID', hint: 'Exotic flower prized for its beauty' },
      { word: 'BAMBOO', hint: 'Fast-growing grass pandas love to eat' },
      { word: 'BONSAI', hint: 'Miniature tree grown in a pot' },
      { word: 'WILLOW', hint: 'Tree with long drooping branches near water' },
      { word: 'CLOVER', hint: 'Three-leafed plant, lucky with four leaves' },
    ],
    hard: [
      { word: 'SEQUOIA', hint: 'World\'s tallest and largest trees' },
      { word: 'LAVENDER', hint: 'Purple aromatic flower used in perfumes' },
      { word: 'MAGNOLIA', hint: 'Tree that blooms large white or pink flowers' },
      { word: 'DAFFODIL', hint: 'Yellow trumpet-shaped spring flower' },
      { word: 'WISTERIA', hint: 'Climbing plant with purple hanging flowers' },
      { word: 'MARIGOLD', hint: 'Bright orange flower used in Indian festivals' },
    ],
  },
  fruits: {
    easy: [
      { word: 'APPLE', hint: 'Red or green fruit, keeps the doctor away' },
      { word: 'MANGO', hint: 'King of fruits, loved in India' },
      { word: 'PLUM', hint: 'Small purple fruit with a stone inside' },
      { word: 'LIME', hint: 'Sour green citrus fruit' },
      { word: 'PEAR', hint: 'Bell-shaped sweet fruit' },
      { word: 'KIWI', hint: 'Small brown fuzzy fruit, green inside' },
    ],
    medium: [
      { word: 'BANANA', hint: 'Yellow curved fruit, monkeys love it' },
      { word: 'PAPAYA', hint: 'Orange tropical fruit rich in enzymes' },
      { word: 'LYCHEE', hint: 'Sweet white fruit inside a pink shell' },
      { word: 'CHERRY', hint: 'Small red fruit on a long stem' },
      { word: 'GUAVA', hint: 'Pink-fleshed tropical fruit high in Vitamin C' },
      { word: 'ORANGE', hint: 'Citrus fruit named after its color' },
    ],
    hard: [
      { word: 'DRAGONFRUIT', hint: 'Pink-skinned fruit with white spotted flesh' },
      { word: 'JACKFRUIT', hint: 'World\'s largest tree-borne fruit' },
      { word: 'TAMARIND', hint: 'Sour brown pod used in Indian cooking' },
      { word: 'STARFRUIT', hint: 'Yellow fruit that looks like a star when sliced' },
      { word: 'RAMBUTAN', hint: 'Red spiky tropical fruit similar to lychee' },
      { word: 'PERSIMMON', hint: 'Orange fruit eaten when very ripe and soft' },
    ],
  },
  vegetables: {
    easy: [
      { word: 'CORN', hint: 'Yellow vegetable on a cob' },
      { word: 'BEET', hint: 'Deep red root vegetable' },
      { word: 'PEAS', hint: 'Small round green vegetables in a pod' },
      { word: 'KALE', hint: 'Dark leafy green superfood' },
      { word: 'LEEK', hint: 'Long white and green vegetable, related to onion' },
    ],
    medium: [
      { word: 'CARROT', hint: 'Orange root vegetable that improves eyesight' },
      { word: 'POTATO', hint: 'Most popular vegetable, used to make chips' },
      { word: 'RADISH', hint: 'Spicy red root vegetable eaten raw in salads' },
      { word: 'TURNIP', hint: 'White and purple root vegetable' },
      { word: 'SPINACH', hint: 'Popeye\'s favourite leafy green vegetable' },
      { word: 'BROCCOLI', hint: 'Green vegetable that looks like a little tree' },
    ],
    hard: [
      { word: 'ARTICHOKE', hint: 'Thistle vegetable where you eat the heart' },
      { word: 'ASPARAGUS', hint: 'Long green stalks served with butter or hollandaise' },
      { word: 'EGGPLANT', hint: 'Purple vegetable used to make baingan bharta' },
      { word: 'ZUCCHINI', hint: 'Green summer squash often used in pasta' },
      { word: 'KOHLRABI', hint: 'Alien-looking stem vegetable related to cabbage' },
      { word: 'COURGETTE', hint: 'Another name for zucchini, used in UK cooking' },
    ],
  },
  bollywood: {
    easy: [
      { word: 'AAMIR', hint: 'Khan known for perfectionist roles and Dangal' },
      { word: 'REKHA', hint: 'Legendary actress famous for Umrao Jaan' },
      { word: 'KAJOL', hint: 'Actress known for DDLJ opposite Shah Rukh' },
    ],
    medium: [
      { word: 'SALMANKHAN', hint: 'Bhai of Bollywood, Dabangg star' },
      { word: 'DEEPIKA', hint: 'Padukone — from Om Shanti Om to Pathaan' },
      { word: 'RANVEER', hint: 'Singh — known for energetic roles and Gully Boy' },
      { word: 'HRITHIK', hint: 'Roshan — Greek god of Bollywood, Krrish star' },
      { word: 'PRIYANKA', hint: 'Chopra — global star, started in Andaaz' },
    ],
    hard: [
      { word: 'AMITABH', hint: 'Bachchan — The Angry Young Man of Bollywood' },
      { word: 'SHAHRUKHKHAN', hint: 'King Khan — from DDLJ to Pathaan' },
      { word: 'VIDYABALAN', hint: 'National Award winner, queen of content cinema' },
      { word: 'NAWAZUDDIN', hint: 'Siddiqui — known for Gangs of Wasseypur' },
      { word: 'KANGANARANAUT', hint: 'Queen actress known for powerful solo roles' },
    ],
  },
};

export function getWord(category: Category, difficulty: Difficulty): WordEntry {
  const pool = wordBank[category][difficulty];
  return pool[Math.floor(Math.random() * pool.length)];
}

export const CATEGORY_LABELS: Record<Category, string> = {
  animals: 'Animals 🐾',
  plants: 'Plants 🌿',
  fruits: 'Fruits 🍎',
  vegetables: 'Vegetables 🥕',
  bollywood: 'Bollywood 🎬',
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};
