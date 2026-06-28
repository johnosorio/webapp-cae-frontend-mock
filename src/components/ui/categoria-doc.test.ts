/**
 * Tests para `categoriaDocLabel` — etiqueta humana de una categoría documental.
 *
 * Nota: el dominio de `CaeCategoriaDoc` es CERTIFICADO / TRABAJADOR / VEHICULO
 * (no estados como CADUCADO / FALTANTE / RECHAZADO, que pertenecen al estado
 * documental y se renderizan inline en `ProveedorDetailPage`). Estos tests
 * cubren cada categoría conocida más la lista canónica `CATEGORIAS_DOC`.
 */
import { describe, expect, it } from 'vitest';
import { categoriaDocLabel, CATEGORIAS_DOC } from './categoria-doc';

describe('categoriaDocLabel', () => {
  it('CERTIFICADO → "Certificado"', () => {
    expect(categoriaDocLabel('CERTIFICADO')).toBe('Certificado');
  });

  it('TRABAJADOR → "Trabajador"', () => {
    expect(categoriaDocLabel('TRABAJADOR')).toBe('Trabajador');
  });

  it('VEHICULO → "Vehículo" (con tilde)', () => {
    expect(categoriaDocLabel('VEHICULO')).toBe('Vehículo');
  });
});

describe('CATEGORIAS_DOC', () => {
  it('contiene exactamente las tres categorías Oracle en el orden canónico', () => {
    expect(CATEGORIAS_DOC).toEqual(['CERTIFICADO', 'TRABAJADOR', 'VEHICULO']);
  });

  it('tiene exactamente 3 elementos — no se ha añadido categoría sin actualizar el helper', () => {
    expect(CATEGORIAS_DOC).toHaveLength(3);
  });

  it('todas las categorías de la lista canónica tienen etiqueta legible no vacía', () => {
    for (const cat of CATEGORIAS_DOC) {
      const label = categoriaDocLabel(cat);
      expect(label).toBeTruthy();
      expect(label.length).toBeGreaterThan(0);
    }
  });
});
