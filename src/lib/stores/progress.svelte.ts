import { browser } from '$app/environment';
import {
	applyLessonCompletion,
	defaultProgress,
	isLessonUnlocked,
	isModuleComplete,
	mergeProgress,
	progressPercent,
	playerRank,
	type CompletionUpdate,
	type GameProgress,
	type LessonId,
	type LessonResult
} from '$lib/game-engine/progression/progress';
import { gameProgressSchema, PROGRESS_STORAGE_KEY } from '$lib/shared/schemas/progress';

export interface ProgressUser {
	id: string;
	name: string;
	email: string;
	image?: string | null;
}

export interface LessonSessionStats {
	hintsUsed: number;
	mistakes: number;
	durationMs: number;
}

function readJson(key: string): unknown {
	if (!browser) return null;
	try {
		const raw = localStorage.getItem(key);
		return raw ? JSON.parse(raw) : null;
	} catch {
		return null;
	}
}

function readProgressKey(key: string): GameProgress | null {
	const value = readJson(key);
	const parsed = gameProgressSchema.safeParse(value);
	return parsed.success ? parsed.data : null;
}

function writeProgressKey(key: string, progress: GameProgress): void {
	if (!browser) return;
	try {
		localStorage.setItem(key, JSON.stringify(progress));
	} catch {
		/* storage may be full or blocked; gameplay continues in memory */
	}
}

function removeKey(key: string): void {
	if (!browser) return;
	try {
		localStorage.removeItem(key);
	} catch {
		/* ignore */
	}
}

const backupKey = (userId: string) => `genome-forge:progress-backup:${userId}`;

class ProgressStore {
	progress = $state<GameProgress>(defaultProgress());
	user = $state<ProgressUser | null>(null);
	mode = $state<'guest' | 'authenticated'>('guest');
	ready = $state(false);
	saving = $state(false);
	sync = $state<'idle' | 'saved' | 'local' | 'error'>('idle');
	persistenceUnavailable = $state(false);

	private identity: string | null = null;
	private merging = false;

	get isAuthenticated(): boolean {
		return this.mode === 'authenticated';
	}

	get percent(): number {
		return progressPercent(this.progress);
	}

	get moduleComplete(): boolean {
		return isModuleComplete(this.progress);
	}

	get rank(): string {
		return playerRank(this.progress.xp).name;
	}

	get completedCount(): number {
		return new Set(this.progress.completedLessons).size;
	}

	isUnlocked(lessonId: LessonId): boolean {
		return isLessonUnlocked(lessonId, this.progress);
	}

	isCompleted(lessonId: LessonId): boolean {
		return this.progress.completedLessons.includes(lessonId);
	}

	resultFor(lessonId: LessonId): LessonResult | undefined {
		return this.progress.lessonResults.find((result) => result.lessonId === lessonId);
	}

	/** Called from the root layout whenever the authenticated identity changes. */
	hydrate(serverProgress: GameProgress | null, user: ProgressUser | null): void {
		const identity = user?.id ?? null;
		const changed = this.identity !== identity;
		this.identity = identity;
		this.user = user;
		this.mode = user ? 'authenticated' : 'guest';
		this.ready = true;

		if (!user) {
			const local = readProgressKey(PROGRESS_STORAGE_KEY);
			this.progress = local ?? defaultProgress();
			this.sync = local ? 'local' : 'idle';
			return;
		}

		const parsedServer = (() => {
			if (!serverProgress) return null;
			const parsed = gameProgressSchema.safeParse(serverProgress);
			return parsed.success ? parsed.data : null;
		})();
		const backup = readProgressKey(backupKey(user.id));

		if (parsedServer) {
			const mergedWithBackup =
				backup &&
				(backup.xp > parsedServer.xp ||
					backup.completedLessons.length > parsedServer.completedLessons.length)
					? mergeProgress(parsedServer, backup)
					: parsedServer;
			this.progress = mergedWithBackup;
			this.persistenceUnavailable = false;
			if (mergedWithBackup !== parsedServer) void this.pushProgress(mergedWithBackup);
		} else {
			this.progress = backup ?? defaultProgress();
			this.persistenceUnavailable = true;
			if (backup) this.sync = 'error';
		}

		if (changed) {
			const guest = readProgressKey(PROGRESS_STORAGE_KEY);
			if (guest && (guest.completedLessons.length > 0 || guest.xp > 0)) {
				void this.mergeGuestIntoAccount();
			}
		}
	}

	async completeLesson(
		lessonId: LessonId,
		stats: LessonSessionStats,
		now = new Date().toISOString()
	): Promise<CompletionUpdate> {
		const update = applyLessonCompletion(
			this.progress,
			{
				lessonId,
				hintsUsed: stats.hintsUsed,
				mistakes: stats.mistakes,
				durationMs: stats.durationMs
			},
			now
		);
		this.progress = update.progress;

		if (this.mode === 'guest') {
			writeProgressKey(PROGRESS_STORAGE_KEY, update.progress);
			this.sync = 'local';
		} else {
			await this.pushProgress(update.progress, lessonId, stats.durationMs);
		}
		return update;
	}

	private async pushProgress(
		progress: GameProgress,
		attemptLessonId?: LessonId,
		durationMs?: number
	): Promise<void> {
		if (!browser || this.mode !== 'authenticated' || !this.user) return;
		this.saving = true;
		try {
			const response = await fetch('/api/progress', {
				method: 'PUT',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					progress,
					attempt: attemptLessonId ? { lessonId: attemptLessonId, durationMs } : undefined
				})
			});
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const data = (await response.json()) as { progress?: unknown };
			const parsed = gameProgressSchema.safeParse(data.progress);
			if (parsed.success) this.progress = parsed.data;
			removeKey(backupKey(this.user.id));
			this.sync = 'saved';
			this.persistenceUnavailable = false;
		} catch (error) {
			console.error('[genome-forge] progress sync failed', error);
			if (this.user) writeProgressKey(backupKey(this.user.id), progress);
			this.sync = 'error';
		} finally {
			this.saving = false;
		}
	}

	/** Merge local guest progress after sign-in. Safe to call more than once. */
	async mergeGuestIntoAccount(force = false): Promise<boolean> {
		if (!browser || (this.mode !== 'authenticated' && !force) || this.merging) return false;
		const guest = readProgressKey(PROGRESS_STORAGE_KEY);
		if (!guest) return false;
		if (guest.completedLessons.length === 0 && guest.xp === 0) {
			removeKey(PROGRESS_STORAGE_KEY);
			return false;
		}
		this.merging = true;
		try {
			const response = await fetch('/api/progress/merge', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ progress: guest })
			});
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const data = (await response.json()) as { progress?: unknown };
			const parsed = gameProgressSchema.safeParse(data.progress);
			if (parsed.success) this.progress = parsed.data;
			removeKey(PROGRESS_STORAGE_KEY);
			this.sync = 'saved';
			return true;
		} catch (error) {
			console.error('[genome-forge] guest progress merge failed', error);
			this.sync = 'error';
			return false;
		} finally {
			this.merging = false;
		}
	}

	/** Persist the current in-memory progress (used after hydration recovery). */
	async flush(): Promise<void> {
		if (this.mode === 'guest') {
			writeProgressKey(PROGRESS_STORAGE_KEY, this.progress);
			return;
		}
		await this.pushProgress(this.progress);
	}

	guestReset(): void {
		if (this.mode !== 'guest') return;
		removeKey(PROGRESS_STORAGE_KEY);
		this.progress = defaultProgress();
		this.sync = 'idle';
	}
}

export const progressStore = new ProgressStore();
