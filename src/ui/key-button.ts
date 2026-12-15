// The raised key: the button of the fight screen. Its colored bevel and its lip set it apart from the grey bevel of a panel (DESIGN.md, D-67). Owner: Cameron (lead).
import tokens from '../../design/tokens.json';
import { fillPanel, fillRect } from './components';
import { F } from './fight-theme';
import type { Rect } from './layout';
import { drawText, lineHeight } from './text';

export type KeyState = 'idle' | 'hover' | 'pressed' | 'disabled';

const LIP = tokens.shadow.lip;
const BEVEL = 2;

// Draws the key and returns its face, which moves down by the lip while the key is pressed.
export function drawKey(ctx: CanvasRenderingContext2D, r: Rect, state: KeyState): Rect {
  const down = state === 'pressed' ? LIP : 0;
  const face = { x: r.x, y: r.y + down, w: r.w, h: r.h };
  const hover = state === 'hover' || state === 'pressed';
  const off = state === 'disabled';
  const lit = off ? F.frame.edge : hover ? F.key.hoverLit : F.key.lit;
  const edge = off ? F.frame.edge : hover ? F.key.hoverEdge : F.key.edge;
  fillRect(ctx, { x: r.x - 1, y: r.y - 1, w: r.w + 2, h: r.h + 2 + LIP }, F.ink);
  fillPanel(ctx, face, off ? F.key.off : hover ? F.key.hoverFill : F.key.fill);
  fillRect(ctx, { x: face.x, y: face.y + face.h - BEVEL, w: face.w, h: BEVEL }, edge);
  fillRect(ctx, { x: face.x + face.w - BEVEL, y: face.y, w: BEVEL, h: face.h }, edge);
  fillRect(ctx, { x: face.x, y: face.y, w: face.w - BEVEL, h: BEVEL }, lit);
  fillRect(ctx, { x: face.x, y: face.y, w: BEVEL, h: face.h - BEVEL }, lit);
  return face;
}

export function drawTextKey(ctx: CanvasRenderingContext2D, r: Rect, label: string, state: KeyState): Rect {
  const face = drawKey(ctx, r, state);
  const top = face.y + Math.round((face.h - lineHeight('body')) / 2);
  const color = state === 'disabled' ? F.key.offText : F.key.text;
  drawText(ctx, label.toUpperCase(), face.x + face.w / 2, top, 'body', color, 'center');
  return face;
}
