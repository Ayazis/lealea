// The moon and the planets, in the order the rocket flies past them. Add a new one here.
// `gravity` and `jump`: how light you are; `slippery`: you slide on; `bouncy`: the ground throws you back up.
// `friend` and `treat`: who lives there and what you can taste, with `at` = where.
import { createMoonScenery, moonHeight } from '../moon/scenery.js';
import { candyHeight, createCandyPlanet } from './candy-planet.js';
import { createIcePlanet, iceHeight } from './ice-planet.js';
import { createMars, marsHeight } from './mars.js';

export const WORLDS = [
  {
    id: 'moon', icon: '🌙', name: 'de maan', create: createMoonScenery, height: moonHeight, gravity: 3.2, jump: 6,
    welcome: '🌙 Je bent op de MAAN! Spring maar eens! 🚀',
    friend: {
      at: { x: 4, z: -10 }, hop: 0.9, name: 'Zoep', prompt: 'praten met Zoep 👽', icon: '👽', met: '👽 Zoep is nu je maanvriendje! 💚', find: '👽 Zoek Zoep, je maanvriendje',
      chatter: [
        'Zoep zoep! Hallo, aardbewoner! Wil je mijn vriendje zijn? 💚',
        'Spring eens heel hoog! Joepieee!',
        'Zie je die blauwe bal? Daar woon jij! 🌍',
        'Wist je dat je raket nog verder kan vliegen? Naar andere planeten! 🪐',
        'De maan is niet van kaas... behalve dat ene stukje. 🧀',
        'Zoep zoep! Neem je de volgende keer een kokosnoot mee? 🥥',
      ],
    },
    treat: { at: { x: -24, z: 18 }, prompt: 'de maankaas proeven 🧀', said: '🧀 Maankaas! Hij smaakt naar... sterretjes! ✨' },
  },
  {
    id: 'mars', icon: '🔴', name: 'Mars', create: createMars, height: marsHeight, gravity: 6.5, jump: 7,
    welcome: '🔴 Je bent op MARS! Alles is hier rood! 🚀',
    friend: {
      at: { x: -5, z: -12 }, hop: 0, name: 'Robbie', prompt: 'praten met Robbie 🤖', icon: '🤖', met: '🤖 Robbie is nu je robotvriendje! 💚', find: '🤖 Zoek Robbie de robot',
      chatter: [
        'Piep piep! Een MENS! Ik rijd hier al duizend dagen alleen rond!',
        'Ik tel stenen. Dit is steen nummer 48.302. Een mooie!',
        'Blieb! Mijn batterij wordt helemaal warm van jou.',
        'Die berg daar is een vulkaan. Hij slaapt. Ssst!',
      ],
    },
    treat: { at: { x: 22, z: -20 }, prompt: 'de marschocolade proeven 🍫', said: '🍫 Chocolade! Dus dáárom is Mars roodbruin!' },
  },
  {
    id: 'ice', icon: '❄️', name: 'de ijsplaneet', create: createIcePlanet, height: iceHeight, gravity: 13, jump: 8, slippery: true,
    welcome: '❄️ Brrr! De IJSPLANEET! Pas op, het is glad! ⛸️',
    friend: {
      at: { x: 5, z: -13 }, hop: 0.12, name: 'Pim', prompt: 'praten met Pim 🐧', icon: '🐧', met: '🐧 Pim is nu je ijsvriendje! 💚', find: '🐧 Zoek Pim de pinguïn',
      chatter: [
        'Kwek! Glij je mee? Wieeeee!',
        'Die grote planeet met de ring? Dat is mijn nachtlampje.',
        'Ik heb mijn sjaal zelf gebreid. Met mijn voeten!',
        'Wat zegt een pinguïn als hij valt? Oeps, ijs-kwek!',
      ],
    },
    treat: { at: { x: -20, z: -16 }, prompt: 'het schaafijs proeven 🍧', said: '🍧 Schaafijs met blauwe bessen! Nu is je tong blauw! 👅' },
  },
  {
    id: 'candy', icon: '🍭', name: 'de snoepplaneet', create: createCandyPlanet, height: candyHeight, gravity: 11, jump: 9, bouncy: true,
    welcome: '🍭 De SNOEPPLANEET! De grond is van pudding: BOING! 🎉',
    friend: {
      at: { x: -4, z: -11 }, hop: 0.5, name: 'Gummie', prompt: 'praten met Gummie 🧸', icon: '🧸', met: '🧸 Gummie is nu je snoepvriendje! 💚', find: '🧸 Zoek Gummie de gombeer',
      chatter: [
        'Boing! Hoi! Niet aan mij likken, hoor!',
        'De lolly\'s groeien hier vanzelf. Je moet ze wel water geven met limonade.',
        'Poets je straks wel je tanden? Beloofd?',
        'Als het regent, regent het hagelslag!',
      ],
    },
    treat: { at: { x: 18, z: -22 }, prompt: 'de reuzenlolly proeven 🍭', said: '🍭 Aardbei! Nee, banaan! Nee... pannenkoek?!' },
  },
];
