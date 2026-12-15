// Audition page for the fight sounds, so Emma can hear each one. Owner: unassigned (DESIGN.md O-8).
import { playFightSfx, playSfx, type SfxId, type SfxOptions, setSfxMuted, setSfxVolume } from './sfx';

interface Row {
  readonly label: string;
  readonly note: string;
  readonly play: () => void;
}

const sound = (label: string, note: string, id: SfxId, opts?: SfxOptions): Row => ({
  label,
  note: `${id}${opts?.amount === undefined ? '' : ` (amount ${opts.amount})`}. ${note}`,
  play: () => playSfx(id, opts),
});

const GROUPS: readonly (readonly [string, readonly Row[]])[] = [
  [
    'Fight',
    [
      sound('Play a card', 'A card goes onto the stage.', 'play-card'),
      sound('Hit', 'A normal hit.', 'hit'),
      sound('Hit, weak spot x2', 'Double damage: two hits and a bright chime.', 'hit-weak'),
      sound('Hit, resisted', 'Half damage: dull and short.', 'hit-resist'),
      sound('Enemy shield up', 'The enemy gains a shield.', 'shield-up'),
      sound('Detect, 7 seconds', 'Small alarm.', 'detect', { amount: 7 }),
      sound('Detect, 10 seconds', 'Medium alarm.', 'detect', { amount: 10 }),
      sound('Detect, 14 seconds', 'Biggest alarm.', 'detect', { amount: 14 }),
      sound('Cover low, 10 seconds left', 'First warning.', 'cover-low', { amount: 10 }),
      sound('Cover low, 3 seconds left', 'Urgent, higher.', 'cover-low', { amount: 3 }),
      sound('Enemy defeated', 'The enemy crumbles.', 'enemy-defeated'),
      sound('Battle won', 'Short fanfare, a little after the defeat.', 'battle-won'),
      sound('Battle lost', 'Falling notes.', 'battle-lost'),
    ],
  ],
  [
    'Final boss',
    [
      sound('Stage change glitch', 'He turns into a machine.', 'boss-glitch'),
      sound('Laser charge', 'Half a second before the eyes fire.', 'laser-charge'),
      sound('Laser fire', 'The sweep lasts 1.3 seconds.', 'laser-fire'),
      {
        label: 'Laser, charge then fire',
        note: 'laser-charge, then laser-fire half a second later.',
        play: () => {
          playSfx('laser-charge');
          playSfx('laser-fire', { delaySec: 0.5 });
        },
      },
      sound('Honey game over', 'Drips for 3.5 seconds, then a low sting when GAME OVER shows.', 'honey-drip'),
      sound('Ending fanfare', 'The win screen. It should not feel like winning.', 'ending-fanfare'),
    ],
  ],
  [
    'As the game plays them',
    [
      {
        label: 'Win a fight',
        note: 'Hit, then enemy-defeated and battle-won, from the won event.',
        play: () => {
          playFightSfx({ kind: 'hit', matchup: 'normal' });
          playFightSfx({ kind: 'won' });
        },
      },
      {
        label: 'Lose to the final boss',
        note: 'Detect, then battle-lost and honey-drip, from the lost event.',
        play: () => {
          playFightSfx({ kind: 'cover', amount: 14 });
          playFightSfx({ kind: 'lost' }, true);
        },
      },
    ],
  ],
];

function element<T extends HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`${selector} missing`);
  return found;
}

const list = element<HTMLElement>('#groups');
const status = element<HTMLParagraphElement>('#status');
const volume = element<HTMLInputElement>('#volume');
const mute = element<HTMLButtonElement>('#mute');
let muted = false;

for (const [title, rows] of GROUPS) {
  const section = document.createElement('section');
  const heading = document.createElement('h2');
  heading.textContent = title;
  const grid = document.createElement('div');
  grid.className = 'grid';
  for (const row of rows) {
    const button = document.createElement('button');
    button.type = 'button';
    const label = document.createElement('strong');
    label.textContent = row.label;
    const note = document.createElement('small');
    note.textContent = row.note;
    button.append(label, note);
    button.addEventListener('click', () => {
      row.play();
      status.textContent = `Played: ${row.label}`;
    });
    grid.append(button);
  }
  section.append(heading, grid);
  list.append(section);
}

setSfxVolume(Number(volume.value));
volume.addEventListener('input', () => setSfxVolume(Number(volume.value)));
mute.addEventListener('click', () => {
  muted = !muted;
  setSfxMuted(muted);
  mute.textContent = muted ? 'Sound off' : 'Mute';
  mute.setAttribute('aria-pressed', String(muted));
});
