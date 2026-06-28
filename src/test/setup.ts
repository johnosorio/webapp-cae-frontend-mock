/**
 * Setup global para Vitest. Cargado una vez antes de cualquier test
 * (referenciado por `setupFiles` en `vitest.config.ts`).
 *
 * Importa los matchers de `@testing-library/jest-dom` para que estén
 * disponibles en cualquier `*.test.tsx` (toBeInTheDocument, toHaveTextContent, ...).
 */
import '@testing-library/jest-dom';
