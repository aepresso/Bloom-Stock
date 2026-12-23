import { caretAfterFormat, formatPhone } from '@/lib/phone';

describe('formatPhone', () => {
  it('adds dashes as a number is typed', () => {
    const typed = ['5', '555', '5551', '5551234', '55512345', '5551234567'];
    expect(typed.map(formatPhone)).toEqual([
      '5',
      '555',
      '555-1',
      '555-1234',
      '555-123-45',
      '555-123-4567',
    ]);
  });

  it('leaves no trailing dash, so backspace never gets stuck on one', () => {
    expect(formatPhone('555-')).toBe('555');
    expect(formatPhone('555-123-')).toBe('555-123');
  });

  it('cleans up pasted formats', () => {
    expect(formatPhone('(555) 123-4567')).toBe('555-123-4567');
    expect(formatPhone('555.123.4567')).toBe('555-123-4567');
  });

  it('keeps a leading 1 as its own group', () => {
    expect(formatPhone('15551234567')).toBe('1-555-123-4567');
  });

  it('never drops digits from numbers it does not recognize', () => {
    expect(formatPhone('+44 20 7946 0958')).toBe('+442079460958');
    expect(formatPhone('442079460958')).toBe('442079460958');
    expect(formatPhone('')).toBe('');
  });

  it('gives the same result when run on its own output', () => {
    for (const n of ['555-1234', '555-123-4567', '1-555-123-4567', '+442079460958']) {
      expect(formatPhone(n)).toBe(n);
    }
  });
});

describe('caretAfterFormat', () => {
  it('moves past a dash that was just added', () => {
    expect(caretAfterFormat('5551', 4, '555-1')).toBe(5);
  });

  it('stays put when a digit is inserted or deleted in the middle', () => {
    // 555-|23-4567 with a 9 typed at the cursor
    expect(caretAfterFormat('555-923-4567', 5, '555-923-4567')).toBe(5);
    // 555-1|23-4567 with the 1 deleted
    expect(caretAfterFormat('555-23-4567', 4, '555-23-4567')).toBe(3);
  });

  it('steps in front of a dash when backspacing over it', () => {
    expect(caretAfterFormat('555123-4567', 3, '555-123-4567')).toBe(3);
  });
});
