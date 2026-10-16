/** El acento de una familia en el tema actual. Vive aparte para que main.ts y la paleta lo compartan. */
import { familiaPorId } from './contenido';
import { temaActual } from './tema';

export const acentoDe = (familiaId: string): string => familiaPorId(familiaId)?.color_acento[temaActual()] ?? 'currentColor';
