// The run as one screen: the world map, the fight screen of src/ui for each stop, and over them the deck and the pause menu (DESIGN.md, D-80). It keeps where the player is on the path. Owner: Tony.
import { effectsVolume, musicVolume, playFightMusic, playMapMusic, setEffectsVolume, setMusicVolume } from '../audio';
import { createWinScreen, FINAL_BOSS_ID } from '../boss';
import rules from '../cards/card-rules.json';
import cardsFile from '../cards/cards.json';
import { cardById, deckOfRun, type EnemyDef, enemyById, inventoryOf, tuneEnemy, wavesAt } from '../combat';
import { type DifficultyId, difficultyOf } from '../economy/difficulty';
import { createQuizPopup, isTier, overOrb, type Tier } from '../quiz';
import {
  createShopScreen,
  deckOf,
  drawMerchantShip,
  MERCHANT_SHIP,
  merchantShipSpot,
  mulberry32,
  newState,
  overMerchantShip,
  payWin,
  type ShopState,
} from '../shop';
import {
  device,
  firstTelling,
  keepRunId,
  keptRunId,
  newRunId,
  pageState,
  setTelemetryOff,
  submit,
  submitPicture,
  telemetryOff,
  track,
} from '../telemetry';
import {
  type Announcer,
  type BattleReport,
  createBattleScreen,
  createCreditsScreen,
  createDeckView,
  createDifficultyScreen,
  createNotice,
  createPauseMenu,
  createSaveStore,
  createScreenWipe,
  createTutorialScreen,
  type DeckView,
  drawFocusRing,
  GRID_H,
  GRID_W,
  type Progress,
  reducedMotion,
  type Screen,
  type WipeTone,
  wipeLook,
} from '../ui';
import { backdropOf } from './backdrops';
import { createReportPopup, type ReportKind } from './report-popup';
import { LEVELS, runPath, type Stop } from './run';
import { createWorldMap } from './world-map';
import mapFile from './world-map.json';

export interface RunOptions {
  readonly announcer: Announcer;
  readonly startAt?: number;
  // Every stop can be entered from the map. The default is on in the dev server and off in the built game, where
  // only the next fight and the won stops can (D-101).
  readonly unlockAll?: boolean;
  // The strength of the screen glow, 0 to 1, and how the pause menu changes it.
  readonly glow?: number;
  readonly setGlow?: (strength: number) => void;
}

// The player owns the proposed starter deck (docs/CARDS.md) and every card bought in the shop. A fight uses the
// cards of these that the player chose for the deck (docs/COMBAT.md, The deck and the inventory).
const STARTER_DECK = rules.starterDeckProposal.cards.flatMap((entry) => Array<string>(entry.count).fill(entry.id));

const PLAY_DATA = 'The game sends us how runs go, with no name or account. Turn it off in the menu.';
const NOT_LOADED = 'Your save could not be loaded. A new run starts.';
const NOT_SAVED = 'This browser cannot save your progress.';
const NOTICE_AT = { x: GRID_W - 8, y: mapFile.area.y + 8 };
const CARDS = new Map(cardsFile.cards.map((card) => [card.id, card]));

// The waves of a fight: enemies drawn from the pools of the level (docs/COMBAT.md, Waves); the world boss fights Hsiawen Hull.
// A stop with no enemy yet borrows the numbers of a stand-in enemy and keeps its own name.
function wavesOf(stop: Stop, random: () => number, difficulty?: DifficultyId): readonly [EnemyDef, ...EnemyDef[]] {
  const [first, ...next] = stop.kind === 'boss' ? [enemyById(FINAL_BOSS_ID)] : wavesAt(stop.id, random);
  const tuned = (enemy: EnemyDef) =>
    tuneEnemy(enemy, difficulty, { kind: stop.kind, level: stop.level ?? LEVELS.length });
  return [
    tuned(first ?? { ...enemyById('stand-in-packet-filter'), id: stop.id, name: stop.name, placeholder: true }),
    ...next.map(tuned),
  ];
}

// The screen before the map while the save loads: the background of the screens that may follow it.
const WAITING: Screen = {
  draw(ctx) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, GRID_W, 360);
  },
  needsFrame: () => false,
};

export function createRunScreens(options: RunOptions): Screen {
  const stops = runPath();
  let position = Math.max(0, Math.min(stops.length, Math.floor(options.startAt ?? 0)));
  let runId = newRunId();
  // The Cookies and the cards of the run. The merchant ship on the map opens the shop on this state.
  const rng = mulberry32(Date.now());
  // The difficulty of the run (D-102). None, on a developer's jump or an older save, plays the numbers of the data files.
  let difficulty: DifficultyId | undefined;
  let wallet = newState(rng);
  let chosen: readonly string[] = [];
  const cardsOwned = () => deckOf(wallet, STARTER_DECK);
  // On easy and medium every card the player owns fights (D-104); on hard the player chooses a deck of twenty.
  const wholeCollection = () => difficultyOf(difficulty)?.wholeCollection === true;
  // On medium the deck is the player's strongest twenty cards until the player chooses one (D-106).
  const autoDeck = () => difficultyOf(difficulty)?.autoDeck === true && chosen.length === 0;
  const deckNow = () => deckOfRun(cardsOwned(), chosen, difficultyOf(difficulty), cardById);
  const paid = new Set<string>();
  const asked = new Set<string>();
  const claimed = new Set<Tier>();
  // The orb gives one try at each tier between battles: a battle that ends, won or lost, empties this.
  const tried = new Set<Tier>();
  // A run that starts at a chosen stop is a developer's jump: it does not read or replace the saved progress.
  const store = options.startAt
    ? null
    : createSaveStore({ stops: stops.map((stop) => stop.id), isCard: (id) => CARDS.has(id) });
  let loaded = false;
  let canSave = true;
  const notice = createNotice();

  function tell(words: string): void {
    notice.show(words);
    options.announcer.say(words);
  }

  function progress(): Progress {
    return {
      position,
      cookies: wallet.cookies,
      pity: wallet.pity,
      owned: structuredClone(wallet.owned),
      shelf: wallet.shelf.map((card) => card?.id ?? null),
      paid: [...paid],
      orb: { claimed: [...claimed], asked: [...asked], tried: [...tried] },
      deck: wholeCollection() || autoDeck() ? [...chosen] : deckNow(),
      ...(difficulty ? { difficulty } : {}),
    };
  }

  function restore(saved: Progress): void {
    position = saved.position;
    difficulty = saved.difficulty;
    wallet = {
      ...(difficulty ? { difficulty } : {}),
      cookies: saved.cookies,
      pity: saved.pity,
      owned: structuredClone(saved.owned) as ShopState['owned'],
      shelf: saved.shelf.map((id) => (id === null ? null : (CARDS.get(id) ?? null))),
    };
    chosen = saved.deck ?? [];
    paid.clear();
    for (const id of saved.paid) paid.add(id);
    asked.clear();
    claimed.clear();
    for (const id of saved.orb?.asked ?? []) asked.add(id);
    for (const id of saved.orb?.claimed ?? []) if (isTier(id)) claimed.add(id);
    tried.clear();
    for (const id of saved.orb?.tried ?? []) if (isTier(id)) tried.add(id);
  }

  function save(): void {
    if (!store || !loaded) return;
    store.save(progress()).then((kept) => {
      if (!kept && canSave) tell(NOT_SAVED);
      canSave = kept;
    });
  }

  // The stop of the fight on the screen, or null on the map and in the shop.
  let fighting: number | null = null;
  let fightStartedAt = 0;
  let shopEnteredWith = { cookies: 0, cards: 0 };
  let paused = false;
  let deckView: DeckView | null = null;
  let reportPopup: Screen | null = null;
  let fightState: (() => BattleReport) | null = null;
  let frame: HTMLCanvasElement | null = null;
  let picture: HTMLCanvasElement | null = null;
  // The wipe into a fight or the shop and out of it (src/ui/screen-wipe.ts). The screens change under its cover.
  const wipe = createScreenWipe();

  function trackFight(ev: 'battle_start' | 'battle_leave' | 'battle_end', index: number, more = {}): void {
    const stop = stops[index];
    if (!stop) return;
    track({
      ev,
      run_id: runId,
      battle: stop.id,
      position: index,
      level: stop.level,
      no: stop.battle,
      kind: stop.kind,
      ...(difficulty ? { difficulty } : {}),
      ...(ev === 'battle_start' ? {} : { seconds: Math.round((Date.now() - fightStartedAt) / 1000) }),
      ...more,
    });
  }

  const cardsInWallet = () => Object.values(wallet.owned).reduce((sum, card) => sum + card.count, 0);

  function leave(from: number, tone: WipeTone): void {
    wipe.start({ look: wipeLook(tone), to: map.spot(from), change: () => toMap(from) });
  }

  function toMap(from: number): void {
    fighting = null;
    paused = false;
    shown = map;
    map.arrive(from);
    mapMusic();
  }

  // The map plays the song of the level of the next stop.
  function mapMusic(): void {
    playMapMusic(stops[Math.min(position, stops.length - 1)]?.level ?? null);
  }

  // The last drawn frame, before a menu or a popup covers it: the picture that goes with a bug report.
  function takePicture(): void {
    picture = null;
    if (!frame) return;
    const copy = document.createElement('canvas');
    copy.width = GRID_W;
    copy.height = GRID_H;
    const ctx = copy.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(frame, 0, 0, GRID_W, GRID_H);
    picture = copy;
  }

  function pause(): void {
    takePicture();
    paused = true;
    menu.open();
  }

  // The deck of the run, over the map or the shop. A card bought in the shop is in its inventory at once.
  function openDeck(): void {
    deckView = createDeckView({
      announcer: options.announcer,
      collection: wholeCollection(),
      deck: deckNow().map(cardById),
      inventory: inventoryOf(cardsOwned(), deckNow()).map(cardById),
      onChange(deck) {
        chosen = deck.map((card) => card.id);
        save();
      },
      onClose() {
        deckView = null;
      },
    });
  }

  function bugState(): Record<string, unknown> {
    return {
      screen: fighting === null ? 'map' : 'fight',
      cookies: wallet.cookies,
      deck: deckNow(),
      settings: { glow: options.glow ?? 1, calm: reducedMotion(), music: musicVolume(), sfx: effectsVolume() },
      ...(fighting === null
        ? {}
        : { seconds: Math.round((Date.now() - fightStartedAt) / 1000), fight: fightState?.() }),
    };
  }

  // Feedback from the map, or a bug report from a fight with what the fight looked like.
  function openReport(kind: ReportKind): void {
    const about = fighting === null ? undefined : stops[fighting];
    const common = {
      run_id: runId,
      report_id: newRunId(),
      position,
      ...(difficulty ? { difficulty } : {}),
      ...(about ? { battle: about.id } : {}),
    };
    if (fighting === null) takePicture();
    const shot = picture;
    const state = { ...pageState(), ...bugState() };
    reportPopup = createReportPopup({
      kind,
      inFight: fighting !== null,
      announcer: options.announcer,
      async send(sent, report) {
        const bug = sent === 'bug';
        const arrived = await submit({
          ev: bug ? 'bug_report' : 'feedback',
          ...common,
          ...(bug ? state : {}),
          ...report,
        });
        if (arrived && bug) shot?.toBlob((blob) => blob && submitPicture(common.report_id, blob), 'image/webp', 0.9);
        return arrived;
      },
      onClose() {
        reportPopup = null;
      },
    });
  }

  const menu = createPauseMenu({
    announcer: options.announcer,
    inFight: () => fighting !== null,
    get glow() {
      return options.glow ?? 1;
    },
    ...(options.setGlow ? { setGlow: options.setGlow } : {}),
    sound: { music: musicVolume, effects: effectsVolume, setMusic: setMusicVolume, setEffects: setEffectsVolume },
    dev: import.meta.env.DEV,
    onResume() {
      paused = false;
    },
    onMap() {
      if (fighting === null) return;
      trackFight('battle_leave', fighting);
      leave(fighting, 'left');
    },
    onReport: () => openReport('bug'),
    playData: { on: () => !telemetryOff(), set: (on) => setTelemetryOff(!on) },
    onCredits() {
      setup = createCreditsScreen({
        announcer: options.announcer,
        onClose() {
          setup = null;
        },
      });
    },
    onStartOver() {
      if (fighting !== null) trackFight('battle_leave', fighting);
      if (difficulty) track({ ev: 'run_end', run_id: runId, reason: 'quit', position, difficulty });
      paused = false;
      fighting = null;
      shown = map;
      chooseDifficulty();
    },
  });

  const map = createWorldMap({
    announcer: options.announcer,
    position: () => position,
    unlocked: options.unlockAll ?? import.meta.env.DEV,
    cookies: () => wallet.cookies,
    onDeck: openDeck,
    onMenu: pause,
    onFeedback: () => openReport('feedback'),
    onShop: openShop,
    onEnter(stop, index) {
      options.announcer.say(`Fight: ${stop.name}.`);
      playFightMusic(stop);
      wipe.start({
        look: wipeLook('fight', stop.field),
        from: map.spot(index),
        change() {
          fighting = index;
          const startFight = () => {
            fightStartedAt = Date.now();
            trackFight('battle_start', index, { cards: deckNow().length, cookies: wallet.cookies });
          };
          startFight();
          const level = stop.level ?? LEVELS.length;
          const [enemy, ...next] = wavesOf(stop, rng, difficulty);
          const battle = createBattleScreen({
            announcer: options.announcer,
            deck: deckNow().map(cardById),
            enemy,
            next,
            field: stop.field,
            backdrop: backdropOf(stop),
            level,
            ...(difficulty ? { bandwidthStart: difficultyOf(difficulty)?.bandwidthStart } : {}),
            pay(result) {
              const receipt = payWin(wallet, stop.kind, level, result, rng, paid.has(stop.id));
              paid.add(stop.id);
              save();
              // Here and not in onWin: the panel can fight the same stop again, or the player can close the game on it.
              trackFight('battle_end', index, { result: 'win', turns: result.turns, cover: result.coverLeft });
              return receipt;
            },
            paused: () => paused,
            onMenu: pause,
            onWin() {
              if (index === position) position = index + 1;
              tried.clear();
              save();
              if (stop.kind === 'boss') {
                track({
                  ev: 'run_end',
                  run_id: runId,
                  reason: 'won',
                  position: index + 1,
                  ...(difficulty ? { difficulty } : {}),
                });
                shown = createWinScreen({ onDone: () => toMap(index) });
              } else leave(index, 'won');
            },
            onLost: () => trackFight('battle_end', index, { result: 'loss' }),
            onRetry: startFight,
            // Only a lost fight comes back this way. Leaving by the pause menu is not a battle played.
            onBack() {
              tried.clear();
              save();
              leave(index, 'lost');
            },
          });
          fightState = battle.report;
          shown = battle;
        },
      });
    },
    onNewRun: chooseDifficulty,
  });
  let shown: Screen = map;
  // The tutorial or the difficulty screen, over everything until the player picks (D-102).
  let setup: Screen | null = store ? WAITING : null;

  function begin(picked: DifficultyId): void {
    difficulty = picked;
    position = 0;
    wallet = newState(rng, picked);
    chosen = [...(difficultyOf(picked)?.bonusCards ?? [])];
    paid.clear();
    asked.clear();
    claimed.clear();
    tried.clear();
    setup = null;
    save();
    runId = newRunId();
    if (store) keepRunId(runId);
    track({ ev: 'run_start', run_id: runId, difficulty: picked });
    toMap(0);
  }

  function chooseDifficulty(): void {
    setup = createDifficultyScreen({
      announcer: options.announcer,
      note: PLAY_DATA,
      onPick: begin,
      onHowToPlay: howToPlay,
      onCredits() {
        setup = createCreditsScreen({ announcer: options.announcer, onClose: chooseDifficulty });
      },
    });
  }

  function howToPlay(): void {
    setup = createTutorialScreen({ announcer: options.announcer, onDone: chooseDifficulty });
  }
  let quiz: Screen | null = null;
  let overShip = false;
  map.arrive(position);
  mapMusic();

  function drawShip(ctx: CanvasRenderingContext2D, timeMs: number): void {
    const focused = map.shopFocused();
    drawMerchantShip(ctx, timeMs, overShip || focused);
    if (!focused) return;
    const { w, h } = MERCHANT_SHIP;
    const middle = merchantShipSpot();
    drawFocusRing(ctx, { x: middle.x - w / 2, y: middle.y - h / 2, w, h });
  }

  function openQuiz(): void {
    options.announcer.say('The orb stirs.');
    quiz = createQuizPopup({
      state: wallet,
      rng,
      used: asked,
      claimed,
      tried,
      changed: save,
      say: (words) => options.announcer.say(words),
      onClose() {
        quiz = null;
        save();
      },
    });
  }

  function openShop(): void {
    options.announcer.say('The merchant ship: the shop.');
    track({ ev: 'shop_visit', run_id: runId, cookies: wallet.cookies, position });
    shopEnteredWith = { cookies: wallet.cookies, cards: cardsInWallet() };
    overShip = false;
    wipe.start({
      look: wipeLook('shop'),
      from: merchantShipSpot(),
      change() {
        shown = createShopScreen({ state: wallet, onLeave: closeShop, onDeck: openDeck, onMenu: pause });
      },
    });
  }

  function closeShop(): void {
    track({
      ev: 'shop_leave',
      run_id: runId,
      cookies: wallet.cookies,
      spent: shopEnteredWith.cookies - wallet.cookies,
      bought: cardsInWallet() - shopEnteredWith.cards,
      position,
    });
    save();
    wipe.start({
      look: wipeLook('left'),
      to: merchantShipSpot(),
      change() {
        shown = map;
        map.arrive(position);
        mapMusic();
      },
    });
  }
  store?.load().then((saved) => {
    loaded = true;
    if (saved.state === 'saved') runId = keptRunId() ?? runId;
    keepRunId(runId);
    track({ ev: 'game_open', run_id: runId, saved: saved.state === 'saved', ...device() });
    if (saved.state === 'unreadable') tell(NOT_LOADED);
    if (saved.state === 'unavailable') {
      canSave = false;
      tell(NOT_SAVED);
    }
    if (saved.state !== 'saved') {
      howToPlay();
      return;
    }
    if (firstTelling()) tell(PLAY_DATA);
    setup = null;
    restore(saved.progress);
    if (shown === map) {
      map.arrive(position);
      mapMusic();
    }
  });

  return {
    draw(ctx, timeMs) {
      frame = ctx.canvas;
      if (setup) {
        setup.draw(ctx, timeMs);
        return;
      }
      shown.draw(ctx, timeMs);
      if (shown === map) drawShip(ctx, timeMs);
      quiz?.draw(ctx, timeMs);
      notice.draw(ctx, timeMs, NOTICE_AT);
      deckView?.draw(ctx, timeMs);
      if (paused && !wipe.active()) menu.draw(ctx);
      reportPopup?.draw(ctx, timeMs);
      wipe.draw(ctx, timeMs);
    },
    // A paused fight is still, and the shop between the steps of its few moving things. The map always moves, and a notice has to go away at its time.
    needsFrame(timeMs) {
      if (setup) return setup.needsFrame?.(timeMs) ?? true;
      if (wipe.active() || quiz || deckView || reportPopup || notice.current(timeMs) !== null) return true;
      return shown.needsFrame?.(timeMs) ?? true;
    },
    pointer(input) {
      if (setup) return setup.pointer?.(input);
      if (wipe.active()) {
        if (input.kind === 'down') wipe.skip();
        return;
      }
      if (reportPopup) return reportPopup.pointer?.(input);
      if (paused) return menu.pointer(input);
      if (deckView) return deckView.pointer(input);
      if (quiz) return quiz.pointer?.(input);
      if (shown === map) {
        overShip = input.kind !== 'leave' && overMerchantShip(input.x, input.y);
        if (overShip && input.kind === 'down') return openShop();
        if (overShip) return;
        if (input.kind === 'down' && overOrb(input.x, input.y)) return openQuiz();
      }
      shown.pointer?.(input);
    },
    key(key) {
      if (setup) return setup.key?.(key) ?? false;
      if (wipe.active()) {
        wipe.skip();
        return true;
      }
      if (reportPopup) return reportPopup.key?.(key) ?? false;
      if (paused) return menu.key(key);
      if (deckView) return deckView.key(key);
      if (quiz && key.toLowerCase() === 'p') {
        pause();
        return true;
      }
      if (quiz) return quiz.key?.(key) ?? false;
      return shown.key?.(key) ?? false;
    },
    scroll(input) {
      if (setup || paused || reportPopup || wipe.active()) return false;
      if (deckView) return deckView.scroll(input.delta);
      if (quiz) return false;
      return shown.scroll?.(input) ?? false;
    },
  };
}
