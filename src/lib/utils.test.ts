/**
 * Tests para `cn()` — utility classnames con dedupe vía tailwind-merge.
 *
 * Cubre los casos canónicos de uso en el codebase:
 *   - Sin args → cadena vacía.
 *   - Strings simples concatenados con espacio.
 *   - Condicionales falsy (undefined, null, false) → ignorados.
 *   - Objeto de clases condicionales → solo se incluyen las truthy.
 *   - tailwind-merge gana ante conflicto de utilidades Tailwind.
 */
import { describe, expect, it } from 'vitest';
import { cn } from './utils';

describe('cn', () => {
  it('devuelve cadena vacía sin argumentos', () => {
    expect(cn()).toBe('');
  });

  it('devuelve la clase tal cual con un único string', () => {
    expect(cn('foo')).toBe('foo');
  });

  it('concatena múltiples strings separados por espacio', () => {
    expect(cn('foo', 'bar', 'baz')).toBe('foo bar baz');
  });

  it('ignora condicionales falsy: undefined, null, false', () => {
    expect(cn('foo', undefined, null, false, 'bar')).toBe('foo bar');
  });

  it('soporta objeto de clases condicionales', () => {
    expect(cn({ foo: true, bar: false, baz: true })).toBe('foo baz');
  });

  it('combina strings y objetos condicionales', () => {
    expect(cn('always', { active: true, disabled: false })).toBe('always active');
  });

  it('aplica tailwind-merge para resolver conflicto de utilidades Tailwind', () => {
    // px-2 y px-4 son conflictivos: tailwind-merge debe quedarse con el último.
    expect(cn('px-2', 'px-4')).toBe('px-4');
  });

  it('preserva clases no conflictivas', () => {
    expect(cn('text-red-500', 'bg-white', 'rounded-md'))
      .toBe('text-red-500 bg-white rounded-md');
  });
});
