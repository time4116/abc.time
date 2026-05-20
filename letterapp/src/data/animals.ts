export interface AnimalData {
  emoji: string;
  name: string;
}

export const ANIMALS: Record<string, Record<string, AnimalData>> = {
  en: {
    A: { emoji: '🐊', name: 'Alligator'   },
    B: { emoji: '🐻', name: 'Bear'        },
    C: { emoji: '🐱', name: 'Cat'         },
    D: { emoji: '🐶', name: 'Dog'         },
    E: { emoji: '🐘', name: 'Elephant'    },
    F: { emoji: '🦊', name: 'Fox'         },
    G: { emoji: '🦒', name: 'Giraffe'     },
    H: { emoji: '🦛', name: 'Hippo'       },
    I: { emoji: '🦎', name: 'Iguana'      },
    J: { emoji: '🪼', name: 'Jellyfish'   },
    K: { emoji: '🦘', name: 'Kangaroo'    },
    L: { emoji: '🦁', name: 'Lion'        },
    M: { emoji: '🐒', name: 'Monkey'      },
    N: { emoji: '🦩', name: 'Nightingale' },
    O: { emoji: '🐙', name: 'Octopus'     },
    P: { emoji: '🐧', name: 'Penguin'     },
    Q: { emoji: '🦜', name: 'Quetzal'     },
    R: { emoji: '🐰', name: 'Rabbit'      },
    S: { emoji: '🐍', name: 'Snake'       },
    T: { emoji: '🐯', name: 'Tiger'       },
    U: { emoji: '🦄', name: 'Unicorn'     },
    V: { emoji: '🦅', name: 'Vulture'     },
    W: { emoji: '🐋', name: 'Whale'       },
    X: { emoji: '🐠', name: 'X-ray Fish'  },
    Y: { emoji: '🦙', name: 'Yak'         },
    Z: { emoji: '🦓', name: 'Zebra'       },
  },

  es: {
    // Each animal's Spanish name starts with that letter
    A:   { emoji: '🦅', name: 'Águila'       },  // eagle
    B:   { emoji: '🐋', name: 'Ballena'      },  // whale
    C:   { emoji: '🦘', name: 'Canguro'      },  // kangaroo
    D:   { emoji: '🐬', name: 'Delfín'       },  // dolphin
    E:   { emoji: '🐘', name: 'Elefante'     },  // elephant
    F:   { emoji: '🦩', name: 'Flamenco'     },  // flamingo
    G:   { emoji: '🦍', name: 'Gorila'       },  // gorilla
    H:   { emoji: '🦛', name: 'Hipopótamo'   },  // hippo
    I:   { emoji: '🦎', name: 'Iguana'       },  // iguana
    J:   { emoji: '🐆', name: 'Jaguar'       },  // jaguar
    K:   { emoji: '🐨', name: 'Koala'        },  // koala
    L:   { emoji: '🦁', name: 'León'         },  // lion
    M:   { emoji: '🐒', name: 'Mono'         },  // monkey
    N:   { emoji: '🦦', name: 'Nutria'       },  // otter
    'Ñ': { emoji: '🦤', name: 'Ñandú'        },  // rhea
    O:   { emoji: '🐻', name: 'Oso'          },  // bear
    P:   { emoji: '🐼', name: 'Panda'        },  // panda
    Q:   { emoji: '🦜', name: 'Quetzal'      },  // quetzal
    R:   { emoji: '🐸', name: 'Rana'         },  // frog
    S:   { emoji: '🐍', name: 'Serpiente'    },  // snake
    T:   { emoji: '🐯', name: 'Tigre'        },  // tiger
    U:   { emoji: '🦄', name: 'Unicornio'    },  // unicorn
    V:   { emoji: '🐄', name: 'Vaca'         },  // cow
    W:   { emoji: '🦌', name: 'Wapití'       },  // wapiti/elk
    X:   { emoji: '🐕', name: 'Xolo'         },  // xoloitzcuintli (Mexican hairless dog)
    Y:   { emoji: '🦙', name: 'Yak'          },  // yak
    Z:   { emoji: '🦊', name: 'Zorro'        },  // fox
  },

  fr: {
    // Each animal's French name starts with that letter
    A: { emoji: '🦅', name: 'Aigle'        },  // eagle
    B: { emoji: '🐋', name: 'Baleine'      },  // whale
    C: { emoji: '🐊', name: 'Crocodile'    },  // crocodile
    D: { emoji: '🐬', name: 'Dauphin'      },  // dolphin
    E: { emoji: '🐘', name: 'Éléphant'     },  // elephant
    F: { emoji: '🦩', name: 'Flamant'      },  // flamingo
    G: { emoji: '🦒', name: 'Girafe'       },  // giraffe
    H: { emoji: '🦛', name: 'Hippopotame'  },  // hippo
    I: { emoji: '🦎', name: 'Iguane'       },  // iguana
    J: { emoji: '🐆', name: 'Jaguar'       },  // jaguar
    K: { emoji: '🦘', name: 'Kangourou'    },  // kangaroo
    L: { emoji: '🦁', name: 'Lion'         },  // lion
    M: { emoji: '🦭', name: 'Morse'        },  // walrus
    N: { emoji: '🐳', name: 'Narval'       },  // narwhal
    O: { emoji: '🐻', name: 'Ours'         },  // bear
    P: { emoji: '🐼', name: 'Panda'        },  // panda
    Q: { emoji: '🦜', name: 'Quetzal'      },  // quetzal
    R: { emoji: '🦊', name: 'Renard'       },  // fox
    S: { emoji: '🐍', name: 'Serpent'      },  // snake
    T: { emoji: '🐯', name: 'Tigre'        },  // tiger
    U: { emoji: '🦅', name: 'Urubu'        },  // black vulture
    V: { emoji: '🐄', name: 'Vache'        },  // cow
    W: { emoji: '🦌', name: 'Wapiti'       },  // wapiti/elk
    X: { emoji: '🐸', name: 'Xénope'       },  // African clawed frog
    Y: { emoji: '🦙', name: 'Yak'          },  // yak
    Z: { emoji: '🦓', name: 'Zèbre'        },  // zebra
  },
};
