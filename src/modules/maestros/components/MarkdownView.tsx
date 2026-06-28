/**
 * MarkdownView — renderizador markdown minimal sin dependencias externas.
 *
 * Diseñado para mostrar documentación técnica del Portal CAE (chapters de
 * arquitectura, integraciones, reglas de negocio, etc.) servida por
 * core-api como markdown crudo.
 *
 * Decisión: implementar inline en vez de instalar `react-markdown` para:
 *   - Evitar nueva dependencia npm en el bundle (CLAUDE.md: "no instales
 *     nuevas librerías de UI sin justificación").
 *   - Controlar el HTML producido (zero `dangerouslySetInnerHTML`, todo JSX).
 *   - Mantener la superficie de seguridad pequeña: el contenido proviene del
 *     classpath de core-api (no de input de usuario), pero igual evitamos
 *     inyección de HTML.
 *
 * Bloques soportados:
 *   - Encabezados:     # H1, ## H2, ### H3, #### H4
 *   - Listas:          `- item` y `1. item`
 *   - Code fences:     ```...```
 *   - Tablas:          | col | col |  con separador  | --- | --- |
 *   - Citas:           > texto
 *   - Líneas en blanco como separador de bloques
 *
 * Inline soportado:
 *   - **bold**, *italic* (excluye `**` ya consumido por bold)
 *   - `code inline`
 *   - [texto](url) — links externos abren en nueva pestaña con rel=noopener
 *
 * No soporta (y es intencional para mantener el componente acotado):
 *   - HTML embebido, imágenes, footnotes, autolinks, task lists, GFM strikethrough.
 *
 * Si en el futuro se necesita soporte completo (p. ej. mermaid, KaTeX),
 * migrar a `react-markdown` + plugins en lugar de extender este renderer.
 */
import { type JSX } from 'react';

interface MarkdownViewProps {
  /** Contenido markdown crudo a renderizar. */
  content: string;
  /** Clase CSS adicional para el contenedor raíz. */
  className?: string;
}

// ---------------------------------------------------------------------------
// Helpers de tokenización
// ---------------------------------------------------------------------------

/**
 * Convierte una línea con marcas inline (**bold**, *italic*, `code`, [link](url))
 * en un array de nodos React. Implementación basada en regex global con
 * reconstrucción incremental — evita un parser completo manteniéndose legible.
 */
function renderInline(line: string, keyPrefix: string): JSX.Element[] {
  // Pattern global combinado: orden importa — code primero (no se transforma
  // dentro), luego bold antes que italic, finalmente links.
  const pattern = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*]+\*)|(\[[^\]]+\]\([^)]+\))/g;
  const parts: JSX.Element[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = pattern.exec(line)) !== null) {
    // Texto plano antes del match
    if (match.index > lastIndex) {
      parts.push(
        <span key={`${keyPrefix}-t${idx++}`}>{line.slice(lastIndex, match.index)}</span>,
      );
    }
    const token = match[0];

    if (token.startsWith('`')) {
      parts.push(
        <code
          key={`${keyPrefix}-c${idx++}`}
          className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('**')) {
      parts.push(
        <strong key={`${keyPrefix}-b${idx++}`} className="font-semibold">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('*')) {
      parts.push(
        <em key={`${keyPrefix}-i${idx++}`} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    } else if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch) {
        parts.push(
          <a
            key={`${keyPrefix}-l${idx++}`}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline-offset-2 hover:underline"
          >
            {linkMatch[1]}
          </a>,
        );
      }
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < line.length) {
    parts.push(<span key={`${keyPrefix}-t${idx++}`}>{line.slice(lastIndex)}</span>);
  }
  return parts.length > 0 ? parts : [<span key={`${keyPrefix}-t0`}>{line}</span>];
}

/**
 * Detecta si un par de líneas consecutivas forma una tabla markdown:
 *
 *     | col1 | col2 |
 *     | --- | --- |
 */
function isTableSeparator(line: string): boolean {
  // Acepta `| --- |`, `|---|`, `| :-- |`, `| --: |`, etc.
  return /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)+\|?\s*$/.test(line);
}

/**
 * Divide una fila tipo `| a | b | c |` en celdas, ignorando los pipes
 * delimitadores externos vacíos.
 */
function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

// ---------------------------------------------------------------------------
// Renderer principal por bloques
// ---------------------------------------------------------------------------

/**
 * Renderiza el contenido markdown como JSX. El parsing es line-by-line con
 * lookahead limitado para code fences y tablas (los únicos bloques que ocupan
 * múltiples líneas).
 *
 * Complejidad O(n) sobre el número de líneas; para documentos hasta ~5000
 * líneas (tamaño típico de los chapters CAE) el coste es despreciable.
 */
export function MarkdownView({ content, className }: MarkdownViewProps) {
  const lines = content.split('\n');
  const blocks: JSX.Element[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];

    // ---- Code fence ``` ----
    if (line.trim().startsWith('```')) {
      const lang = line.trim().slice(3);
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      // Saltar el ``` de cierre
      if (i < lines.length) i += 1;
      blocks.push(
        <pre
          key={`block-${blockKey++}`}
          className="my-3 overflow-x-auto rounded-md border border-border bg-muted/40 p-3 text-xs leading-relaxed"
          data-lang={lang || undefined}
        >
          <code className="font-mono">{codeLines.join('\n')}</code>
        </pre>,
      );
      continue;
    }

    // ---- Tabla ----
    if (line.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headerCells = splitTableRow(line);
      const bodyRows: string[][] = [];
      i += 2; // saltar header + separador
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        bodyRows.push(splitTableRow(lines[i]));
        i += 1;
      }
      blocks.push(
        <div key={`block-${blockKey++}`} className="my-3 overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                {headerCells.map((cell, idx) => (
                  <th
                    key={idx}
                    className="px-3 py-2 text-left font-semibold text-foreground"
                  >
                    {renderInline(cell, `th-${blockKey}-${idx}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bodyRows.map((row, rIdx) => (
                <tr key={rIdx} className="border-b border-border/60">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-3 py-2 align-top">
                      {renderInline(cell, `td-${blockKey}-${rIdx}-${cIdx}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // ---- Encabezados ----
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(line);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      const sizes: Record<number, string> = {
        1: 'text-2xl font-bold mt-6 mb-3',
        2: 'text-xl font-semibold mt-5 mb-2',
        3: 'text-lg font-semibold mt-4 mb-2',
        4: 'text-base font-semibold mt-3 mb-1',
      };
      const Tag = (`h${level}` as 'h1' | 'h2' | 'h3' | 'h4');
      blocks.push(
        <Tag key={`block-${blockKey++}`} className={sizes[level]}>
          {renderInline(text, `h${level}-${blockKey}`)}
        </Tag>,
      );
      i += 1;
      continue;
    }

    // ---- Cita ----
    if (line.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].startsWith('>')) {
        quoteLines.push(lines[i].replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`block-${blockKey++}`}
          className="my-3 border-l-4 border-primary/40 bg-muted/30 px-4 py-2 text-sm italic text-muted-foreground"
        >
          {quoteLines.map((q, qIdx) => (
            <p key={qIdx}>{renderInline(q, `q-${blockKey}-${qIdx}`)}</p>
          ))}
        </blockquote>,
      );
      continue;
    }

    // ---- Listas ----
    if (/^\s*[-*+]\s+/.test(line) || /^\s*\d+\.\s+/.test(line)) {
      const ordered = /^\s*\d+\.\s+/.test(line);
      const items: string[] = [];
      const itemPattern = ordered ? /^\s*\d+\.\s+(.+)$/ : /^\s*[-*+]\s+(.+)$/;
      while (i < lines.length && itemPattern.test(lines[i])) {
        const m = itemPattern.exec(lines[i]);
        if (m) items.push(m[1]);
        i += 1;
      }
      const ListTag = ordered ? 'ol' : 'ul';
      blocks.push(
        <ListTag
          key={`block-${blockKey++}`}
          className={
            ordered
              ? 'my-2 list-decimal pl-6 text-sm leading-relaxed'
              : 'my-2 list-disc pl-6 text-sm leading-relaxed'
          }
        >
          {items.map((item, iIdx) => (
            <li key={iIdx} className="my-1">
              {renderInline(item, `li-${blockKey}-${iIdx}`)}
            </li>
          ))}
        </ListTag>,
      );
      continue;
    }

    // ---- Línea en blanco — separador de bloques ----
    if (line.trim() === '') {
      i += 1;
      continue;
    }

    // ---- Párrafo (acumula líneas consecutivas no especiales) ----
    const paraLines: string[] = [line];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('```') &&
      !/^(#{1,4})\s+/.test(lines[i]) &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !lines[i].startsWith('>') &&
      !(lines[i].includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
    ) {
      paraLines.push(lines[i]);
      i += 1;
    }
    blocks.push(
      <p key={`block-${blockKey++}`} className="my-2 text-sm leading-relaxed text-foreground">
        {paraLines.map((pl, pIdx) => (
          <span key={pIdx}>
            {pIdx > 0 && ' '}
            {renderInline(pl, `p-${blockKey}-${pIdx}`)}
          </span>
        ))}
      </p>,
    );
  }

  return <div className={className}>{blocks}</div>;
}
