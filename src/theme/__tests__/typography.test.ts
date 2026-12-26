import { fonts, typography } from '../typography';

describe('typography', () => {
  it('uses the heavy cut of Gabarito for titles and headings', () => {
    expect(typography.title.fontFamily).toBe('Gabarito_800ExtraBold');
    expect(typography.heading.fontFamily).toBe('Gabarito_800ExtraBold');
  });

  it('uses the lighter cuts for running text', () => {
    expect(typography.body.fontFamily).toBe('Gabarito_500Medium');
    expect(typography.label.fontFamily).toBe('Gabarito_700Bold');
    expect(typography.small.fontFamily).toBe('Gabarito_500Medium');
  });

  it('never sets a font weight, because each weight is its own family', () => {
    for (const style of Object.values(typography)) {
      expect(style).not.toHaveProperty('fontWeight');
    }
  });

  it('names the three cuts that get loaded', () => {
    expect(Object.values(fonts)).toEqual([
      'Gabarito_500Medium',
      'Gabarito_700Bold',
      'Gabarito_800ExtraBold',
    ]);
  });
});
