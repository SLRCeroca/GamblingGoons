import * as THREE from 'three';

import { createWorld } from './world/World.js';
import { Player1 } from './players/Player1.js';
import { SplitScreen } from './camera/SplitScreen.js';
import { IntroSequence } from './cutscenes/IntroSequence.js';
import { NPCManager } from './npcs/NPCManager.js';
import { NPCSpawner } from './npcs/NPCSpawner.js';
import { Blackjack } from './minigames/blackjack/Blackjack.js';
import { SlotMachine } from './minigames/slots/SlotMachine.js';
import { Craps } from './minigames/dice/Craps.js';
import { GameOverSequence } from './cutscenes/GameOverSequence.js';
import { FinalSequence } from './cutscenes/FinalSequence.js';
import { SecretEndingSequence } from './cutscenes/SecretEndingSequence.js';
import { AudioManager } from './audio/AudioManager.js';
import {
  getSecretSkin,
  getSecretSkinName
} from './players/SecretSkins.js';

/* ==============================
   PRONOMBRES DISPONIBLES
   Puedes añadir más opciones aquí.
================================ */

const pronounOptions = [
  { value: 'él', label: 'Él/Ellos' },
  { value: 'ella', label: 'Ella/Ellas' },
  { value: 'all in', label: 'All/In' },
  { value: 'jackpot', label: 'Jack/Pot' },
];

/* ==============================
   FRASES ALEATORIAS
================================ */

const splashTexts = [
  "La casa siempre gana... probablemente.",
  "Los verdaderos gooners no apuestan.",
  "El 99% de los apostadores se rinden antes de ganar.",
  "Se el 1% que GANA.",
  "TODO AL NEGRO!!!!!!",
  "TODO AL ROJO!!!!!!!",
  "TODO AL VERDE!!!!!!",
  "Coche. Alcohol. Cartas.",
  "Doble o Nada.",
  "Luigi estaria orgulloso de ti.",
  "Apuesto a que no puedes dejar tu adiccion.",
  "Juego para ganar. Gano para jugar. Pierdo Siempre.",
  "Apuesto por diversion. Lloro por deporte.",
  "Amo la pasión. Pasión es apostar y apostar es vida. - 'Restless Gambler'",
  "Pasion, Amor y Apuestas.",
  "El gobierno es como el casino cuando ganas dinero te lo quitan.",
  "Admiring You.",
  "Goku no le gana a la casa.",
  "🤑🤑🤑🤑🤑",
  "GAMBLING GAMBLING! GOONING GOONING!",
  "Es una pena terrible, a Rojo le cayo un meteorito mientras apostaba en el blackjack.",
  "Es una pena terrible, a Negro le pillaron robando todas las fichas en el poker.",
  "Vamos! Vas a ver mi apuesta o te vas a retirar? Es hora de decidir! Sueltalo de una vez, D'Arby!",
  "Go AHEAD! ★Mr. Joestar★!",
  "Si no puedes descubrir las trampas de una persona, no podrás ver su derrota.",
  "Eres el hombre con la suerte de 1 en 5,000,000,000!",
];

const secretSplashTexts = [
  "Porque no pruebas el nombre: GOON1?",
  "Porque no pruebas el nombre: GOON2?",
  "Porque no pruebas el nombre: DICE?",
  "Porque no pruebas el nombre: OHYEAH?",
  "Porque no pruebas el nombre: BOSSMAN?",
  "Porque no pruebas el nombre: GAMBLER?",
  "Porque no pruebas el nombre: PLACEHOLDER?",
  "Porque no pruebas el nombre: SPIN?",
  "Porque no pruebas el nombre: UNSCREW?",
  "Porque no pruebas el nombre: ALCOHOL?",
  "Porque no pruebas el nombre: PRESIDENTE?",
  "Algun dia me encontraran muerto en un casino.",
];

// Probabilidad de mostrar una pista secreta: 10 %
const showSecretHint = Math.random() < 0.1;

const splashPool = showSecretHint
  ? secretSplashTexts
  : splashTexts;

document.getElementById('splash-text').textContent =
  splashPool[Math.floor(Math.random() * splashPool.length)];

/* ==============================
   RELLENAR SELECTORES
================================ */

function populatePronouns(selectElement) {
  pronounOptions.forEach((pronoun) => {
    const option = document.createElement('option');

    option.value = pronoun.value;
    option.textContent = pronoun.label;

    selectElement.appendChild(option);
  });
}

populatePronouns(document.getElementById('goon1-pronouns'));
populatePronouns(document.getElementById('goon2-pronouns'));

/* ==============================
   DATOS DE LOS GOONS
================================ */

// Estos objetos podrán utilizarse más adelante
// para mostrar nombres, pronombres y skins.

const goonSettings = [
  {
    player: 1,
    name: '',
    pronouns: 'he/him',
    color: 'red',
    secretSkin: null
  },
  {
    player: 2,
    name: '',
    pronouns: 'they/them',
    color: 'black',
    secretSkin: null
  }
];

/* ==============================
   CONFIGURACIÓN THREE.JS
================================ */

const renderer = new THREE.WebGLRenderer({
  antialias: true
});

const audioManager = new AudioManager();

let musicStarted = false;

async function startMainMenuMusic() {
    if (musicStarted) return;

    musicStarted = true;

    audioManager.playMusic('/audio/music/mainScreenTheme.mp3', 0.3);

    // Eliminar los listeners después del primer intento.
    window.removeEventListener('pointerdown', startMainMenuMusic);
    window.removeEventListener('keydown', startMainMenuMusic);
}

window.addEventListener('pointerdown', startMainMenuMusic);
window.addEventListener('keydown', startMainMenuMusic);

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

document.body.appendChild(renderer.domElement);

const scene = await createWorld();

/* ==============================
   JUGADORES
================================ */

const player1 = new Player1(
  scene,
  '/models/Personajes/Rojo.glb',
  new THREE.Vector3(-2, 0, 0),
  {
    forward: 'w',
    backward: 's',
    left: 'a',
    right: 'd',
    confirm: 'e',
    cancel: 'q'
  }
);

const player2 = new Player1(
  scene,
  '/models/Personajes/Negro.glb',
  new THREE.Vector3(2, 0, 0),
  {
    forward: 'arrowup',
    backward: 'arrowdown',
    left: 'arrowleft',
    right: 'arrowright',
    confirm: 'i',
    cancel: 'o'
  }
);

const clock = new THREE.Clock();

let splitScreen = null;
let npcManager = null;
let blackjackTables = [];
let slotMachinesLoaded = [];
let crapsTables = [];
let gameStarted = false;

/* ==============================
   ESTADO GLOBAL DE LA PARTIDA
================================ */

function createStats() {
  return {
    blackjack: {
      gamesPlayed: 0,
      wagered: 0,
      returned: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      biggestBet: 0,
      biggestPrize: 0
    },

    slots: {
      spins: 0,
      wagered: 0,
      returned: 0,
      wins: 0,
      losses: 0,
      jackpots: 0,
      jackpotWon: 0,
      freeSpinsAwarded: 0,
      freeSpinsUsed: 0,
      biggestBet: 0,
      biggestPrize: 0
    }
  };
}


const gameState = {
  MAX_DAYS: 7,

  day: 1,
  money: 500,

  dailyStats: createStats(),
  totalStats: createStats(),

  updateHUD() {
    document.getElementById('hud-day-value').textContent = this.day;

    document.getElementById('hud-money-value').textContent =
      `${this.money.toLocaleString('es-ES')}$ / ${this.getDailyQuota().toLocaleString('es-ES')}$`;
  },

  addMoney(amount) {
    this.money += amount;
    this.updateHUD();
  },

  setMoney(amount) {
    this.money = amount;
    this.updateHUD();
  },

  setDay(day) {
    const previousDay = this.day;

    this.day = Math.min(this.MAX_DAYS, Math.max(1, day));
    this.updateHUD();

    // Cambiar la música únicamente al entrar en el día 7.
    if (this.day === 7 && previousDay !== 7) {
      audioManager.playMusic(
        '/audio/music/finalDayTheme.mp3',
        0.35
      );
    }
  },

  getDailyQuota() {
    const baseQuota = 750;
    const growth = 1.35;

    return Math.ceil(
      (baseQuota * Math.pow(growth, this.day - 1)) / 50
    ) * 50;
  },

  // El resto de tus métodos de estadísticas permanece igual.


  // =====================================
  // REGISTRO DE ESTADÍSTICAS
  // =====================================

  updateStats(callback) {
    callback(this.dailyStats);
    callback(this.totalStats);
  },

  recordBlackjackStart(bet) {
    this.updateStats(stats => {
      const blackjack = stats.blackjack;

      blackjack.gamesPlayed++;
      blackjack.wagered += bet;
      blackjack.biggestBet = Math.max(
        blackjack.biggestBet,
        bet
      );
    });
  },

  recordBlackjackResult(result, bet, payout) {
    this.updateStats(stats => {
      const blackjack = stats.blackjack;

      blackjack.returned += payout;
      blackjack.biggestPrize = Math.max(
        blackjack.biggestPrize,
        payout
      );

      if (result === 'player' || result === 'blackjack') {
        blackjack.wins++;
      } else if (result === 'draw') {
        blackjack.draws++;
      } else {
        blackjack.losses++;
      }
    });
  },

  recordSlotSpinStart({ bet, isFreeSpin }) {
    this.updateStats(stats => {
      const slots = stats.slots;

      slots.spins++;

      if (isFreeSpin) {
        slots.freeSpinsUsed++;
      } else {
        slots.wagered += bet;
        slots.biggestBet = Math.max(
          slots.biggestBet,
          bet
        );
      }
    });
  },

  recordSlotSpinResult(result) {
    this.updateStats(stats => {
      const slots = stats.slots;

      slots.returned += result.winAmount;

      if (result.winAmount > 0) {
        slots.wins++;
      } else {
        slots.losses++;
      }

      slots.jackpots += result.jackpotHit ? 1 : 0;
      slots.jackpotWon += result.jackpotWon;

      slots.freeSpinsAwarded += result.freeSpinsAwarded;

      slots.biggestPrize = Math.max(
        slots.biggestPrize,
        result.winAmount
      );
    });
  },

  resetDailyStats() {
    this.dailyStats = createStats();
  }
};

gameState.updateHUD();

/* ==============================
   REFERENCIAS DEL MENÚ
================================ */

const mainMenu = document.getElementById('main-menu');
const customizationScreen = document.getElementById('customization-screen');

const playButton = document.getElementById('play-button');
const backButton = document.getElementById('back-button');
const startGameButton = document.getElementById('start-game-button');
const soloButton = document.getElementById('solo-button');

const name1Input = document.getElementById('goon1-name');
const name2Input = document.getElementById('goon2-name');

const pronouns1Select = document.getElementById('goon1-pronouns');
const pronouns2Select = document.getElementById('goon2-pronouns');

const errorMessage = document.getElementById('customization-error');

let npcSpawner = null;


/* ==============================
   ABRIR PERSONALIZACIÓN
================================ */

playButton.addEventListener('click', () => {

  mainMenu.classList.add('hidden');
  customizationScreen.classList.remove('screen-hidden');

  name1Input.focus();
});

/* ==============================
   VOLVER AL MENÚ
================================ */

backButton.addEventListener('click', () => {
  customizationScreen.classList.add('screen-hidden');
  mainMenu.classList.remove('hidden');

  audioManager.playMusic(
    '/audio/music/mainScreenTheme.mp3',
    0.35
  );

  errorMessage.textContent = '';
});


let introSequence = null;
let gameOverSequence = null;
let finalSequence = null;
let secretEndingSequence = null;
/* ==============================
   CINEMÁTICA INICIAL
================================ */

function beginIntro(solo = false) {
  if (gameStarted || introSequence) return;

  startGameButton.disabled = true;
  soloButton.disabled = true;

  startGameButton.textContent = 'CARGANDO CINEMÁTICA...';
  soloButton.textContent = 'CARGANDO CINEMÁTICA...';

  customizationScreen.classList.add('screen-hidden');

  audioManager.playMusic(
    '/audio/music/cutsceneTheme.mp3',
    0.4
  );

  introSequence = new IntroSequence(renderer, () => {
    introSequence = null;

    // Tras la cinemática, iniciar el juego normal.
    startGame(solo);
  });

  introSequence.run();
}

/* ==============================
   CINEMÁTICA GAME OVER
================================ */

function startGameOver() {
  if (!gameStarted || gameOverSequence) return;

  // Detener el bucle del casino.
  gameStarted = false;

  audioManager.playMusic(
    '/audio/music/cutsceneTheme.mp3',
    0.4
  );

  // Limpiar todos los diálogos, prompts y menús.
  npcManager?.shutdown();

  // Bloquear ambos jugadores por seguridad.
  player1.clearActions();
  player1.setMovementEnabled(false);

  player2.clearActions();
  player2.setMovementEnabled(false);

  // Ocultar el HUD.
  document.getElementById('game-hud')
    .classList.add('hud-hidden');

  // Crear y ejecutar la cinemática.
  gameOverSequence = new GameOverSequence(
    renderer,
    () => {
      gameOverSequence = null;



      // Eliminar los personajes de la partida anterior.
      player1.unload();
      player2.unload();

      // Limpiar referencias de cámara y managers.
      player1.setCamera(null);
      player2.setCamera(null);

      player1.npcManager = null;
      player2.npcManager = null;

      splitScreen = null;
      npcManager = null;
      npcSpawner = null;

      blackjackTables = [];
      slotMachinesLoaded = [];
      crapsTables = [];

      audioManager.playMusic(
        '/audio/music/mainScreenTheme.mp3',
        0.35
      );

      mainMenu.classList.remove('hidden');
      customizationScreen.classList.add('screen-hidden');

      startGameButton.disabled = false;
      startGameButton.textContent = 'ENTRAR AL CASINO';

      soloButton.disabled = false;
      soloButton.textContent = 'JUGAR EN SOLITARIO';

      errorMessage.textContent = '';
    }
  );

  gameOverSequence.run();
}



/* ==============================
   LIMPIAR PARTIDA ANTERIOR
================================ */

function cleanupPreviousGame() {
  // Eliminar los personajes.
  player1.unload();
  player2.unload();

  // Limpiar referencias de cámara y managers.
  player1.setCamera(null);
  player2.setCamera(null);

  player1.npcManager = null;
  player2.npcManager = null;

  // Liberar referencias de los sistemas de juego.
  splitScreen = null;
  npcManager = null;
  npcSpawner = null;

  blackjackTables = [];
  slotMachinesLoaded = [];
  crapsTables = [];
}

/* ==============================
   FINAL NORMAL
================================ */

function startGoodEnding() {
  if (!gameStarted || finalSequence) return;

  gameStarted = false;

  audioManager.playMusic(
    '/audio/music/normalWinTheme.mp3',
    0.4
  );

  npcManager?.shutdown();

  player1.clearActions();
  player1.setMovementEnabled(false);

  player2.clearActions();
  player2.setMovementEnabled(false);

  document.getElementById('game-hud')
    .classList.add('hud-hidden');

  finalSequence = new FinalSequence(renderer, () => {
    finalSequence = null;

    cleanupPreviousGame();

    audioManager.playMusic(
      '/audio/music/mainScreenTheme.mp3',
      0.35
    );

    mainMenu.classList.remove('hidden');
    customizationScreen.classList.add('screen-hidden');

    startGameButton.disabled = false;
    startGameButton.textContent = 'ENTRAR AL CASINO';

    soloButton.disabled = false;
    soloButton.textContent = 'JUGAR EN SOLITARIO';

    errorMessage.textContent = '';
  });

  finalSequence.run();
}

/* ==============================
   FINAL SECRETO
================================ */

function startSecretEnding() {
  if (!gameStarted || secretEndingSequence) return;

  gameStarted = false;

  audioManager.playMusic(
    '/audio/music/cutsceneTheme.mp3',
    0.35
  );

  npcManager?.shutdown();

  player1.clearActions();
  player1.setMovementEnabled(false);

  player2.clearActions();
  player2.setMovementEnabled(false);

  document.getElementById('game-hud')
    .classList.add('hud-hidden');

  secretEndingSequence = new SecretEndingSequence(renderer, () => {
    secretEndingSequence = null;

    cleanupPreviousGame();

    audioManager.playMusic(
      '/audio/music/mainScreenTheme.mp3',
      0.35
    );

    mainMenu.classList.remove('hidden');
    customizationScreen.classList.add('screen-hidden');

    startGameButton.disabled = false;
    startGameButton.textContent = 'ENTRAR AL CASINO';

    soloButton.disabled = false;
    soloButton.textContent = 'JUGAR EN SOLITARIO';

    errorMessage.textContent = '';
  });

  secretEndingSequence.run();
}



/* ==============================
   INICIAR PARTIDA
================================ */

async function startGame(solo = false) {
  if (gameStarted) return;

  // Validar y guardar nombres y 
  const name1 = document.getElementById('goon1-name').value.trim()
    || 'Rojo';

  const name2 = document.getElementById('goon2-name').value.trim()
    || 'Negro';

  goonSettings[0].name = getSecretSkinName(name1);
  goonSettings[1].name = getSecretSkinName(name2);

  // Activar las skins secretas según el nombre de cada jugador.
  goonSettings[0].secretSkin = getSecretSkin(name1);
  goonSettings[1].secretSkin = getSecretSkin(name2);

  errorMessage.textContent = '';
  startGameButton.disabled = true;
  startGameButton.textContent = 'CARGANDO...';

  try {
    player1.setSkin(
      goonSettings[0].secretSkin || '/models/Personajes/Rojo.glb'
    );

    player2.setSkin(
      goonSettings[1].secretSkin || '/models/Personajes/Negro.glb'
    );
    // En solitario solo se carga el Goon rojo.
    if (solo) {
      await player1.load();
    } else {
      await Promise.all([
        player1.load(),
        player2.load()
      ]);
    }

    // Restablecer el movimiento en ambos modos.
    player1.clearActions();
    player2.clearActions();

    player1.setMovementEnabled(true);
    player2.setMovementEnabled(true);

    splitScreen = new SplitScreen(
      renderer,
      scene,
      player1,
      player2
    );

    player1.setCamera(splitScreen.camera1);

    if (solo) {
      // La cámara 1 ocupa toda la pantalla.
      splitScreen.renderSolo = true;
      splitScreen.resize();
    } else {
      player2.setCamera(splitScreen.camera2);
    }

    console.log('Goon settings:', goonSettings);

    customizationScreen.classList.add('screen-hidden');

    gameState.day = 1;
    gameState.money = 500;
    gameState.updateHUD();


    /* ==============================
       DEBUG: AÑADIR DINERO (F10)
    ================================ */

    window.addEventListener('keydown', (event) => {
      if (event.code !== 'F10' || event.repeat) return;

      // No activar el debug mientras se escribe en un campo.
      const element = document.activeElement;

      if (
        element instanceof HTMLInputElement ||
        element instanceof HTMLTextAreaElement ||
        element instanceof HTMLSelectElement
      ) {
        return;
      }

      event.preventDefault();

      if (!gameStarted) return;

      const input = window.prompt(
        'DEBUG: ¿Cuánto dinero quieres añadir?'
      );

      if (input === null || input.trim() === '') return;

      const amount = Number(input);

      if (!Number.isFinite(amount) || !Number.isInteger(amount) || amount <= 0) {
        window.alert('Introduce una cantidad positiva válida.');
        return;
      }

      gameState.addMoney(amount);

      console.log(
        `[DEBUG] Se han añadido ${amount}$ al dinero. Total: ${gameState.money}$`
      );
    });


    npcManager = new NPCManager({
      renderer,
      splitScreen,
      players: [player1, player2],
      playerSettings: goonSettings,
      gameState,
      onGameOver: startGameOver,
      onGoodEnding: startGoodEnding,
      onSecretEnding: startSecretEnding
    });

    player1.npcManager = npcManager;
    player2.npcManager = npcManager;

    npcSpawner = new NPCSpawner(npcManager);

    npcManager.setDaySystem({
      gameState,
      npcSpawner
    });

    await npcSpawner.spawnDay(1);

    blackjackTables = [];

    const blackjackPositions = [
      new THREE.Vector3(5.5, 0, -12),
      new THREE.Vector3(5.5, 0, -8.5),
      new THREE.Vector3(5.5, 0, -5)
    ];

    for (const position of blackjackPositions) {
      const table = new Blackjack({
        scene,
        splitScreen,
        players: [player1, player2],
        npcManager,
        gameState,

        position,
        rotation: 0,
        scale: 0.03,

        // El jugador interactúa desde el lado +X.
        interactionFront: new THREE.Vector3(1, 0, 0),

        interactionWidth: 1.5,
        interactionDepth: 1.2,
        interactionGap: 0.15,

        dealerModelPath: '/models/Personajes/crupieres.glb',
        dealerOffset: 0.35,

        debugHitbox: true
      });

      await table.load();
      blackjackTables.push(table);
    }

    slotMachinesLoaded = [];

    const slotColors = [
      { color: 'Amarillo', model: 'Tragaperrasamarilla.glb' },
      { color: 'Morado', model: 'Tragaperrasmorada.glb' },
      { color: 'Verde', model: 'Tragaperrasverde.glb' },
      { color: 'Rojo', model: 'Tragaperrasroja.glb' },
      { color: 'Amarillo', model: 'Tragaperrasamarilla.glb' }
    ];

    const slotMachines = [];

    // Primera fila: delante.
    slotColors.forEach((slot, index) => {
      slotMachines.push({
        ...slot,
        position: new THREE.Vector3(-3.3 + index * 1.9, 2, 12),
        rotation: 0
      });
    });

    // Segunda fila: detrás, mirando en sentido contrario.
    slotColors.forEach((slot, index) => {
      slotMachines.push({
        ...slot,
        position: new THREE.Vector3(-3.3 + index * 1.9, 2, 9.2),
        rotation: Math.PI
      });
    });

    for (const config of slotMachines) {
      const machine = new SlotMachine({
        scene,
        splitScreen,
        players: [player1, player2],
        npcManager,
        gameState,

        modelPath: `/models/Juegos/slots/${config.model}`,
        machineColor: config.color,

        position: config.position,
        rotation: config.rotation,
        scale: 0.05,

        interactionWidth: 1.5,
        interactionDepth: 1.2,

        debugHitbox: true,

        cameraDistance: 1.7,
        cameraHeightOffset: 0.15,
        cameraHorizontalOffset: 0,
        cameraVerticalOffset: 0
      });

      await machine.load();
      slotMachinesLoaded.push(machine);
    }

    crapsTables = [
      new Craps({
        scene,
        splitScreen,
        players: [player1, player2],
        npcManager,
        gameState,
        position: new THREE.Vector3(-3.756, 0.295, -14.42),
        rotation: 0,
        scale: 0.10
      }),

      new Craps({
        scene,
        splitScreen,
        players: [player1, player2],
        npcManager,
        gameState,
        position: new THREE.Vector3(-8, 0.295, -14.42),
        rotation: 0,
        scale: 0.10
      })
    ];

    for (const table of crapsTables) {
      await table.load();
    }

    // Mostrar la interfaz.
    document.getElementById('game-hud')
      .classList.remove('hud-hidden');

    clock.getDelta();

    audioManager.playMusic(
      '/audio/music/casinoTheme.mp3',
      0.3
    );

    gameStarted = true;

    animate();

  } catch (error) {

    audioManager.playMusic(
      '/audio/music/mainScreenTheme.mp3',
      0.35
    );
    
    console.error('Error al iniciar la partida:', error);

    errorMessage.textContent =
      'No se pudieron cargar los personajes. Revisa la consola.';

    startGameButton.disabled = false;
    startGameButton.textContent = 'ENTRAR AL CASINO';

    soloButton.disabled = false;
    soloButton.textContent = 'JUGAR EN SOLITARIO';
  }
}

startGameButton.addEventListener('click', () => {
  beginIntro(false);
});

soloButton.addEventListener('click', () => {
  beginIntro(true);
});

/* ==============================
   BUCLE DEL JUEGO
================================ */

function animate() {
  if (!gameStarted || !splitScreen) return;

  requestAnimationFrame(animate);

  const deltaTime = Math.min(clock.getDelta(), 0.05);

  // Actualizar movimiento de los jugadores.
  player1.update(deltaTime);

  if (!splitScreen.renderSolo) {
    player2.update(deltaTime);
  }

  // Los juegos tiene prioridad al comprobar la interacción.
  blackjackTables.forEach(table => {
    table.update(deltaTime);
  });
  slotMachinesLoaded.forEach(machine => {
    machine.update(deltaTime);
  });
  for (const table of crapsTables) {
    table.update(deltaTime);
  }

  // Después se actualizan los NPCs.
  npcManager?.update();

  // Renderizar al final, con las cámaras ya actualizadas.
  splitScreen.render();
}

/* ==============================
   REDIMENSIONAR VENTANA
================================ */

function resizeGame() {
  renderer.setSize(window.innerWidth, window.innerHeight);

  if (splitScreen) {
    splitScreen.resize();
  }
}

window.addEventListener('resize', resizeGame);

resizeGame();