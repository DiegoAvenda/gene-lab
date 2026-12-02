/**
 * Framework-agnostic typed event bus. The biological engine emits domain
 * events; the renderer and UI subscribe. No DOM, Svelte or Three.js here.
 */
export type EventMap = { [key: string]: unknown };
export type EventListener<T> = (payload: T) => void;

export class GameEventBus<Events extends object = Record<string, unknown>> {
	private listeners = new Map<keyof Events, Set<EventListener<unknown>>>();

	on<K extends keyof Events>(event: K, listener: EventListener<Events[K]>): () => void {
		const set = this.listeners.get(event) ?? new Set<EventListener<unknown>>();
		set.add(listener as EventListener<unknown>);
		this.listeners.set(event, set);
		return () => this.off(event, listener);
	}

	off<K extends keyof Events>(event: K, listener: EventListener<Events[K]>): void {
		const set = this.listeners.get(event);
		if (!set) return;
		set.delete(listener as EventListener<unknown>);
		if (set.size === 0) this.listeners.delete(event);
	}

	emit<K extends keyof Events>(event: K, payload: Events[K]): void {
		const set = this.listeners.get(event);
		if (!set) return;
		for (const listener of [...set]) {
			try {
				listener(payload);
			} catch (error) {
				console.error(`[genome-forge] listener failed for "${String(event)}"`, error);
			}
		}
	}

	clear(): void {
		this.listeners.clear();
	}

	listenerCount(event?: keyof Events): number {
		if (event !== undefined) return this.listeners.get(event)?.size ?? 0;
		let total = 0;
		for (const set of this.listeners.values()) total += set.size;
		return total;
	}
}

export interface ProteinFoundryEvents {
	'codon:matched': { codon: string; anticodon: string; aminoAcid: string | null };
	'peptide:bond': { position: number; residue: string };
	'ribosome:translocate': { codonIndex: number };
	'translation:terminated': { stopCodon: string; peptide: string };
	'transcription:complete': { mrna: string };
	'lesson:completed': { lessonId: number; score: number; xpEarned: number };
	'molecule:error': { kind: string; message: string };
}

export const gameEvents = new GameEventBus<ProteinFoundryEvents>();
