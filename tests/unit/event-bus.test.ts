import { describe, expect, it, vi } from 'vitest';
import { GameEventBus } from '$lib/game-engine/events/event-bus';

interface TestEvents extends Record<string, unknown> {
	'codon:matched': { codon: string; anticodon: string };
	'peptide:bond': { position: number };
}

describe('GameEventBus', () => {
	it('emits typed payloads to subscribers', () => {
		const bus = new GameEventBus<TestEvents>();
		const listener = vi.fn();
		const unsubscribe = bus.on('codon:matched', listener);
		bus.emit('codon:matched', { codon: 'AUG', anticodon: 'UAC' });
		expect(listener).toHaveBeenCalledWith({ codon: 'AUG', anticodon: 'UAC' });
		unsubscribe();
		bus.emit('codon:matched', { codon: 'GGC', anticodon: 'CCG' });
		expect(listener).toHaveBeenCalledTimes(1);
		expect(bus.listenerCount()).toBe(0);
	});

	it('isolates listener failures', () => {
		const bus = new GameEventBus<TestEvents>();
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		bus.on('peptide:bond', () => {
			throw new Error('renderer failed');
		});
		expect(() => bus.emit('peptide:bond', { position: 1 })).not.toThrow();
		expect(error).toHaveBeenCalled();
		error.mockRestore();
	});
});
