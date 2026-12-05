// The Vowel Thief word bank: common English words the thief has stripped. Every entry
// carries its category tag (shown on screen as the player's only hint besides the
// skeleton) and holds at least two vowels, so every word is a real puzzle. Lengths run
// 4 to 9 letters; a run of ten words climbs that ladder from short to long.

export const VOWELS = ['A', 'E', 'I', 'O', 'U'];

export function isVowel(letter) {
  return VOWELS.includes(letter);
}

/** The vowel letters of a word, in the order the player must restore them. */
export function vowelsOf(word) {
  return [...word].filter(isVowel);
}

const bank = (category, words) => words.map((w) => ({ w, c: category }));

export const WORDS = [
  ...bank('ANIMAL', [
    'LION', 'BEAR', 'MULE', 'TOAD', 'SEAL', 'ORCA', 'IBEX', 'DEER', 'GOAT',
    'TIGER', 'ZEBRA', 'HORSE', 'SNAKE', 'MOUSE', 'EAGLE', 'WHALE', 'OTTER',
    'PANDA', 'KOALA', 'CAMEL', 'MONKEY', 'RABBIT', 'TURTLE', 'JAGUAR',
    'COUGAR', 'WALRUS', 'BEAVER', 'DONKEY', 'DOLPHIN', 'GIRAFFE', 'PENGUIN',
    'OCTOPUS', 'BUFFALO', 'ELEPHANT', 'KANGAROO', 'PLATYPUS', 'ALLIGATOR',
    'CROCODILE', 'BUTTERFLY',
  ]),
  ...bank('FOOD', [
    'CAKE', 'RICE', 'SOUP', 'PEAR', 'KIWI', 'LIME', 'APPLE', 'BREAD', 'PIZZA',
    'PASTA', 'LEMON', 'MELON', 'MANGO', 'GRAPE', 'PEACH', 'ONION', 'SUSHI',
    'TACOS', 'BANANA', 'ORANGE', 'COFFEE', 'CHEESE', 'BUTTER', 'CARROT',
    'POTATO', 'TOMATO', 'WAFFLE', 'PANCAKE', 'POPCORN', 'AVOCADO', 'SPINACH',
    'CABBAGE', 'CHICKEN', 'SANDWICH', 'BROCCOLI', 'MUSHROOM', 'CUCUMBER',
    'PINEAPPLE',
  ]),
  ...bank('CITY', [
    'OSLO', 'LIMA', 'ROME', 'PARIS', 'TOKYO', 'CAIRO', 'QUITO', 'DELHI',
    'HANOI', 'SEOUL', 'LONDON', 'MADRID', 'BERLIN', 'VIENNA', 'LISBON',
    'ATHENS', 'DUBLIN',
  ]),
  ...bank('NATURE', [
    'RAIN', 'LEAF', 'TREE', 'WAVE', 'DUNE', 'LAKE', 'REEF', 'RIVER', 'OCEAN',
    'CLOUD', 'BEACH', 'CORAL', 'PEARL', 'FOREST', 'JUNGLE', 'DESERT',
    'ISLAND', 'RAINBOW', 'THUNDER', 'VOLCANO', 'GLACIER', 'MOUNTAIN',
    'FIREWORK', 'WATERFALL', 'SUNFLOWER',
  ]),
  ...bank('OBJECT', [
    'VASE', 'BOOK', 'OVEN', 'KITE', 'ROPE', 'SOAP', 'TABLE', 'CHAIR', 'PHONE',
    'RADIO', 'PIANO', 'BRIDGE', 'CASTLE', 'GUITAR', 'VIOLIN', 'KITCHEN',
    'BALCONY', 'NOTEBOOK', 'BACKPACK', 'UMBRELLA', 'TELESCOPE',
  ]),
  ...bank('SPORT', [
    'JUDO', 'POLO', 'YOGA', 'DIVE', 'RACE', 'SAIL', 'TENNIS', 'SOCCER',
    'SKATE', 'BOXING', 'ROWING', 'DIVING', 'SAILING', 'FISHING', 'HUNTING',
    'JOGGING', 'BASEBALL', 'FOOTBALL', 'SWIMMING',
  ]),
];

/** Words of one exact length, in bank order. */
export function wordsOfLength(length) {
  return WORDS.filter((entry) => entry.w.length === length);
}
