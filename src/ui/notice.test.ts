// Notice checks. Owner: Cameron (lead).
import { describe, expect, it } from 'vitest';
import { createNotice, NOTICE_MS } from './notice';

describe('a notice', () => {
  it('shows nothing until it is given words', () => {
    expect(createNotice().current(0)).toBeNull();
  });

  it('stays for its time, counted from the first frame that shows it', () => {
    const notice = createNotice();
    notice.show('Your save could not be loaded.');
    expect(notice.current(5000)).toBe('Your save could not be loaded.');
    expect(notice.current(5000 + NOTICE_MS)).toBe('Your save could not be loaded.');
    expect(notice.current(5001 + NOTICE_MS)).toBeNull();
  });

  it('starts its time again for new words', () => {
    const notice = createNotice();
    notice.show('First');
    notice.current(0);
    notice.show('Second');
    expect(notice.current(NOTICE_MS + 1)).toBe('Second');
  });
});
