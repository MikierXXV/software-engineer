/** Las piezas para componer HTML con texto del contenido, compartidas por las vistas. */

export const escapar = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Rellena `{clave}` y `{clave|uno|varios}` en una cadena de ui.json. */
export const con = (plantilla: string, datos: Record<string, string | number>): string =>
  plantilla
    .replace(/\{(\w+)\|([^|}]*)\|([^|}]*)\}/g, (_, k: string, uno: string, otros: string) => (Number(datos[k]) === 1 ? uno : otros))
    .replace(/\{(\w+)\}/g, (_, k: string) => String(datos[k] ?? ''));
