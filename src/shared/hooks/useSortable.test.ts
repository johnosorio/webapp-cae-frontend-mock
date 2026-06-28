/**
 * Tests para el hook `useSortable`.
 *
 * Cubre: sin clave activa, ordenación de números (asc/desc), strings con
 * localeCompare español, booleanos, nulos siempre al final, toggle de sentido
 * y de columna activa, y no mutación del array de entrada.
 */
import { describe, expect, it } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSortable } from './useSortable';

type Row = { id: number; nombre: string; valor?: number | null; activo?: boolean };

const DATA: Row[] = [
  { id: 1, nombre: 'Empresa C', valor: 30, activo: false },
  { id: 2, nombre: 'empresa a', valor: 10, activo: true },
  { id: 3, nombre: 'Empresa B', valor: null, activo: true },
  { id: 4, nombre: 'EMPRESA b', valor: 20, activo: false },
];

describe('useSortable', () => {
  it('devuelve undefined si data es undefined', () => {
    const { result } = renderHook(() => useSortable<Row>(undefined));
    expect(result.current.sorted).toBeUndefined();
  });

  it('devuelve data sin ordenar cuando no hay clave activa (misma referencia)', () => {
    const { result } = renderHook(() => useSortable(DATA));
    expect(result.current.sorted).toBe(DATA);
    expect(result.current.sort).toEqual({ key: null, dir: 'asc' });
  });

  it('ordena números asc — null/undefined siempre al final', () => {
    const { result } = renderHook(() => useSortable(DATA, { key: 'valor', dir: 'asc' }));
    expect(result.current.sorted!.map((r) => r.valor)).toEqual([10, 20, 30, null]);
  });

  it('ordena números desc — null/undefined sigue al final', () => {
    const { result } = renderHook(() => useSortable(DATA, { key: 'valor', dir: 'desc' }));
    expect(result.current.sorted!.map((r) => r.valor)).toEqual([30, 20, 10, null]);
  });

  it('ordena strings con localeCompare español (tildes/mayúsculas insensibles)', () => {
    const { result } = renderHook(() => useSortable(DATA, { key: 'nombre', dir: 'asc' }));
    const names = result.current.sorted!.map((r) => r.nombre.toLowerCase());
    expect(names[0]).toBe('empresa a');
    expect(names[3]).toBe('empresa c');
    // empresa b y EMPRESA b son equivalentes con sensitivity:'base'
    expect(names[1].replace(/\s+/g, '')).toMatch(/^empresab$/i);
    expect(names[2].replace(/\s+/g, '')).toMatch(/^empresab$/i);
  });

  it('ordena booleanos asc (false < true)', () => {
    const rows = [{ id: 1, activo: true }, { id: 2, activo: false }, { id: 3, activo: true }];
    const { result } = renderHook(() => useSortable(rows, { key: 'activo', dir: 'asc' }));
    expect(result.current.sorted!.map((r) => r.activo)).toEqual([false, true, true]);
  });

  it('ordena booleanos desc (true primero)', () => {
    const rows = [{ id: 1, activo: false }, { id: 2, activo: true }];
    const { result } = renderHook(() => useSortable(rows, { key: 'activo', dir: 'desc' }));
    expect(result.current.sorted![0].activo).toBe(true);
    expect(result.current.sorted![1].activo).toBe(false);
  });

  it('toggle activa una nueva columna en asc', () => {
    const { result } = renderHook(() => useSortable(DATA));
    act(() => { result.current.toggle('nombre'); });
    expect(result.current.sort).toEqual({ key: 'nombre', dir: 'asc' });
  });

  it('toggle sobre la columna activa invierte asc → desc', () => {
    const { result } = renderHook(() => useSortable(DATA));
    act(() => { result.current.toggle('nombre'); });
    act(() => { result.current.toggle('nombre'); });
    expect(result.current.sort).toEqual({ key: 'nombre', dir: 'desc' });
  });

  it('toggle a columna diferente reinicia a asc', () => {
    const { result } = renderHook(() => useSortable(DATA));
    act(() => { result.current.toggle('nombre'); });
    act(() => { result.current.toggle('nombre'); }); // ahora desc
    act(() => { result.current.toggle('valor'); });  // nueva columna → asc
    expect(result.current.sort).toEqual({ key: 'valor', dir: 'asc' });
  });

  it('no muta el array de entrada', () => {
    const snapshot = DATA.map((r) => ({ ...r }));
    const { result } = renderHook(() => useSortable(DATA, { key: 'nombre', dir: 'asc' }));
    expect(result.current.sorted).not.toBe(DATA);
    expect(DATA).toEqual(snapshot);
  });
});
