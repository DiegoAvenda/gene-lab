export type Easing = (t: number) => number;

export const easeInOutCubic: Easing = (t) =>
	t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const easeOutCubic: Easing = (t) => 1 - Math.pow(1 - t, 3);
export const easeOutBack: Easing = (t) => {
	const c1 = 1.70158;
	const c3 = c1 + 1;
	return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

interface TweenOptions {
	duration: number;
	delay?: number;
	ease?: Easing;
	onUpdate: (t: number) => void;
	onComplete?: () => void;
}

interface Tween extends Required<Omit<TweenOptions, 'onComplete'>> {
	elapsed: number;
	onComplete?: () => void;
	done: boolean;
}

/** Small tween manager driven by the scene's animation loop. */
export class Animator {
	private tweens: Tween[] = [];

	add(options: TweenOptions): () => void {
		const tween: Tween = {
			duration: Math.max(0.001, options.duration),
			delay: options.delay ?? 0,
			ease: options.ease ?? easeInOutCubic,
			onUpdate: options.onUpdate,
			onComplete: options.onComplete,
			elapsed: 0,
			done: false
		};
		this.tweens.push(tween);
		return () => {
			tween.done = true;
			this.tweens = this.tweens.filter((entry) => entry !== tween);
		};
	}

	update(dt: number): void {
		const remaining: Tween[] = [];
		for (const tween of this.tweens) {
			if (tween.done) continue;
			tween.elapsed += dt;
			const local = tween.elapsed - tween.delay;
			if (local < 0) {
				remaining.push(tween);
				continue;
			}
			const progress = Math.min(1, local / tween.duration);
			tween.onUpdate(tween.ease(progress));
			if (progress >= 1) {
				tween.done = true;
				tween.onComplete?.();
			} else {
				remaining.push(tween);
			}
		}
		this.tweens = remaining;
	}

	clear(): void {
		this.tweens = [];
	}

	hasActive(): boolean {
		return this.tweens.length > 0;
	}
}
