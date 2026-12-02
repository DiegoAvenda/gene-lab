import { expect, test, type Page } from '@playwright/test';
import { PROGRESS_STORAGE_KEY } from '../../src/lib/shared/schemas/progress';

const XP_TOTAL = 670;

async function waitForWorkbench(page: Page, testId: string) {
	await expect(page.getByTestId(testId)).toBeVisible({ timeout: 30_000 });
}

async function waitForCompletion(page: Page) {
	const dialog = page.getByTestId('completion-dialog');
	await expect(dialog).toBeVisible({ timeout: 20_000 });
	return dialog;
}

async function continueToNext(page: Page) {
	await page.getByTestId('completion-next').click();
}

async function completeLessonOne(page: Page) {
	await waitForWorkbench(page, 'lesson-dna-workbench');
	const partner = 'ATGGGCTT';

	for (let index = 0; index < partner.length; index += 1) {
		await page.getByTestId(`partner-slot-${index}`).click();
		await page.getByTestId(`base-palette-${partner[index]}`).click();
	}

	await waitForCompletion(page);
}

async function completeLessonTwo(page: Page) {
	await waitForWorkbench(page, 'lesson-transcription-workbench');
	const mrna = 'AUGGGCUUUUAA';

	for (let index = 0; index < mrna.length; index += 1) {
		await page.getByTestId(`mrna-slot-${index}`).click();
		await page.getByTestId(`rna-palette-${mrna[index]}`).click();
	}

	await page.getByTestId('release-mrna').click();
	await waitForCompletion(page);
}

async function completeLessonThree(page: Page) {
	await waitForWorkbench(page, 'lesson-codon-workbench');

	for (const boundary of [3, 6, 9]) {
		await page.getByTestId(`boundary-${boundary}`).click();
	}

	await expect(page.getByTestId('codon-cards')).toBeVisible();

	await page.getByTestId('codon-select-AUG').selectOption('M');
	await page.getByTestId('codon-select-GGC').selectOption('G');
	await page.getByTestId('codon-select-UUU').selectOption('F');
	await page.getByTestId('codon-select-UAA').selectOption('STOP');

	await expect(page.getByTestId('synonym-step')).toBeVisible();
	await page.getByTestId('synonym-GGU').click();
	await waitForCompletion(page);
}

async function completeLessonFour(page: Page) {
	await waitForWorkbench(page, 'lesson-ribosome-workbench');
	await page.getByTestId('load-mrna').click();

	for (const anticodon of ['UAC', 'CCG', 'AAA']) {
		const trna = page.getByTestId(`trna-${anticodon}`);
		await expect(trna).toBeVisible({ timeout: 10_000 });
		await trna.click();
		await page.getByTestId('dock-trna').click();
		await page.getByTestId('form-bond').click();
		await page.getByTestId('translocate').click();
	}

	await expect(page.getByTestId('stop-codon-panel')).toBeVisible({ timeout: 10_000 });
	await page.getByTestId('release-factor').click();
	await waitForCompletion(page);
}

async function completeLessonFive(page: Page) {
	await waitForWorkbench(page, 'lesson-protein-workbench');

	for (const level of ['primary', 'secondary', 'tertiary', 'quaternary']) {
		await page.getByTestId(`structure-level-${level}`).click();
	}

	for (const level of ['primary', 'secondary', 'tertiary', 'quaternary']) {
		await page.getByTestId(`explore-${level}`).click();
	}

	await expect(page.getByTestId('function-question')).toBeVisible();
	await page.getByTestId('function-context').click();
	await waitForCompletion(page);
}

async function completeLessonSix(page: Page) {
	await waitForWorkbench(page, 'lesson-flagellin-workbench');
	await page.getByTestId('inspect-structure').click();

	for (const component of ['export-apparatus', 'motor', 'hook', 'filament']) {
		await page.getByTestId(`component-${component}`).click();
	}

	await expect(page.getByTestId('distinguish-question')).toBeVisible();
	await page.getByTestId('distinguish-motor-torque').click();
	await waitForCompletion(page);
}

test.describe('Module 01 — Protein Foundry', () => {
	test('guest can enter the laboratory and later missions stay locked', async ({ page }) => {
		await page.goto('/');

		await expect(page.getByTestId('hero-start')).toBeVisible();
		await expect(page.getByTestId('hero-start')).toContainText('Enter the laboratory');

		await page.goto('/laboratory/2');
		await expect(page.getByText('Mission 02 is locked')).toBeVisible({ timeout: 20_000 });
		await expect(page.getByTestId('lesson-transcription-workbench')).toHaveCount(0);

		await page.goto('/laboratory/1');
		await expect(page.getByTestId('lesson-dna-workbench')).toBeVisible({ timeout: 20_000 });
		await expect(page.getByText('Live molecular view')).toBeVisible();
	});

	test('lesson 01 records guest progress, unlocks lesson 02, and survives reload', async ({
		page
	}) => {
		await page.goto('/laboratory/1');
		await completeLessonOne(page);

		const dialog = page.getByTestId('completion-dialog');
		await expect(dialog).toContainText('The Four Letters');
		await expect(page.getByTestId('completion-score')).toHaveText('100%');

		const stored = await page.evaluate((key) => {
			const raw = localStorage.getItem(key);
			return raw ? JSON.parse(raw) : null;
		}, PROGRESS_STORAGE_KEY);

		expect(stored).not.toBeNull();
		expect(stored.version).toBe(1);
		expect(stored.completedLessons).toEqual([1]);
		expect(stored.xp).toBe(100);
		expect(stored.encyclopedia).toContain('nucleotides');

		await continueToNext(page);
		await expect(page).toHaveURL(/\/laboratory\/2$/);
		await waitForWorkbench(page, 'lesson-transcription-workbench');

		await page.reload();
		await waitForWorkbench(page, 'lesson-transcription-workbench');
	});

	test('shows the 2D schematic when WebGL is unavailable', async ({ page }) => {
		await page.addInitScript(() => {
			const original = HTMLCanvasElement.prototype.getContext;
			HTMLCanvasElement.prototype.getContext = function (
				this: HTMLCanvasElement,
				type: string,
				...args: unknown[]
			) {
				if (String(type).includes('webgl')) return null;
				return Reflect.apply(original, this, [type, ...args]);
			} as typeof HTMLCanvasElement.prototype.getContext;
		});

		await page.goto('/laboratory/1');
		await expect(page.getByTestId('lesson-dna-workbench')).toBeVisible({ timeout: 20_000 });
		await expect(page.getByText('WebGL unavailable — showing 2D schematic')).toBeVisible();
		await expect(page.getByRole('img', { name: /molecular visualization/i })).toBeVisible();

		await page.getByTestId('partner-slot-0').click();
		await page.getByTestId('base-palette-A').click();
		await expect(page.getByTestId('partner-slot-0')).toHaveText('A');
	});

	test('a guest can complete all six missions and reach 100%', async ({ page }) => {
		test.slow();
		await page.goto('/laboratory/1');
		await completeLessonOne(page);
		await continueToNext(page);

		await completeLessonTwo(page);
		await continueToNext(page);

		await completeLessonThree(page);
		await continueToNext(page);

		await completeLessonFour(page);
		await continueToNext(page);

		await completeLessonFive(page);
		await continueToNext(page);

		await completeLessonSix(page);

		const finalDialog = page.getByTestId('completion-dialog');
		await expect(finalDialog).toContainText('Module complete');
		await expect(finalDialog).toContainText('Module 02 — Molecular Machines');

		await continueToNext(page);
		await expect(page).toHaveURL(/\/app$/);
		await expect(page.getByTestId('module-progress')).toHaveText('6 / 6');
		await expect(page.getByTestId('stat-xp')).toHaveText(String(XP_TOTAL));
		await expect(page.getByText('Molecular Architect')).toBeVisible();

		const stored = await page.evaluate((key) => {
			const raw = localStorage.getItem(key);
			return raw ? JSON.parse(raw) : null;
		}, PROGRESS_STORAGE_KEY);

		expect(stored.completedLessons).toEqual([1, 2, 3, 4, 5, 6]);
		expect(stored.xp).toBe(XP_TOTAL);
		expect(stored.encyclopedia.length).toBe(14);
		expect(stored.achievements.length).toBeGreaterThan(0);

		await page.goto('/encyclopedia');
		await expect(page.getByText('14 / 14 unlocked')).toBeVisible();
		await expect(page.getByTestId('encyclopedia-entry-flagellin')).toBeVisible();
	});

	test('a 404 renders the laboratory error page', async ({ page }) => {
		await page.goto('/laboratory/not-a-mission');

		await expect(page.getByText('This specimen is not in the archive.')).toBeVisible();
		await expect(page.getByRole('link', { name: /return home/i })).toBeVisible();
	});

	test('lesson 01 renders 3D double helix, mission briefing, and viewport controls', async ({
		page
	}) => {
		await page.goto('/laboratory/1');
		await expect(page.getByTestId('lesson-dna-workbench')).toBeVisible({ timeout: 20_000 });
		await expect(page.getByTestId('lesson-dna-intro')).toBeVisible();
		await expect(page.getByText('Educational molecular model')).toBeVisible();
		await expect(page.getByText('Pos 1/8')).toBeVisible();

		// Ensure the disclaimer trigger and top-right Pause button never overlap
		const disclaimerBox = await page.getByTestId('model-disclaimer-trigger').boundingBox();
		const pauseBox = await page.getByTestId('toggle-motion').boundingBox();
		expect(disclaimerBox).not.toBeNull();
		expect(pauseBox).not.toBeNull();
		if (disclaimerBox && pauseBox) {
			const overlaps =
				disclaimerBox.x < pauseBox.x + pauseBox.width &&
				disclaimerBox.x + disclaimerBox.width > pauseBox.x &&
				disclaimerBox.y < pauseBox.y + pauseBox.height &&
				disclaimerBox.y + disclaimerBox.height > pauseBox.y;
			expect(overlaps).toBe(false);
		}

		await page.getByTestId('model-disclaimer-trigger').click();
		await expect(
			page.getByText(
				'Educational molecular model — not an experimentally determined atomic structure.'
			)
		).toBeVisible();

		await expect(page.getByTestId('toggle-motion')).toBeVisible();
		await page.getByTestId('toggle-motion').click();
		await expect(page.getByTestId('toggle-motion')).toContainText('Play');
		await page.getByTestId('reset-camera').click();

		await page.getByTestId('begin-synthesis').click();
		await expect(page.getByTestId('lesson-dna-intro')).toHaveCount(0);

		// The top viewer is 3D-only; the 2D control should be gone.
		await expect(page.getByRole('button', { name: '2D' })).toHaveCount(0);
		await expect(page.getByRole('button', { name: '3D' })).toHaveCount(0);
		await expect(page.locator('canvas')).toBeVisible();

		// Place A–T (2 H-bonds) and C–G (3 H-bonds) and verify the live 3D state sync.
		await page.getByTestId('partner-slot-0').click();
		await page.getByTestId('base-palette-A').click();
		await expect(
			page.getByText('T pairs with A (2 H-bonds). 1 of 8 positions paired.')
		).toBeVisible();

		await page.getByTestId('partner-slot-2').click();
		await page.getByTestId('base-palette-G').click();
		await expect(
			page.getByText('C pairs with G (3 H-bonds). 2 of 8 positions paired.')
		).toBeVisible();

		// Both bottom HUD cards share one row and the same baseline/height.
		const slotCard = await page.getByTestId('slot-info-card').boundingBox();
		const cameraCard = await page.getByTestId('camera-controls-card').boundingBox();
		expect(slotCard).not.toBeNull();
		expect(cameraCard).not.toBeNull();
		if (slotCard && cameraCard) {
			expect(Math.abs(slotCard.y - cameraCard.y)).toBeLessThan(1);
			expect(Math.abs(slotCard.height - cameraCard.height)).toBeLessThan(1);
			expect(slotCard.x + slotCard.width).toBeLessThanOrEqual(cameraCard.x);
		}
		await expect(page.getByTestId('camera-controls-card')).toContainText(
			'LEFT-DRAG TO ORBIT · RIGHT-DRAG TO PAN'
		);
		await expect(page.getByTestId('camera-controls-card')).toContainText(
			'SCROLL TO ZOOM · CLICK SLOT TO SELECT'
		);

		await page.getByRole('button', { name: 'Clear' }).click();
		await expect(
			page.getByText('Partner strand cleared. Start again from the left.')
		).toBeVisible();
		await expect(page.locator('canvas')).toBeVisible();
	});
});
