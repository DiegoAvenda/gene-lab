export type LessonId = 1 | 2 | 3 | 4 | 5 | 6;

export interface MissionStep {
	id: string;
	label: string;
}

export interface ScientificNote {
	title: string;
	body: string;
	sources?: { label: string; url: string }[];
}

export interface LessonDefinition {
	id: LessonId;
	slug: string;
	order: number;
	title: string;
	subtitle: string;
	concept: string;
	estimatedMinutes: number;
	xp: number;
	objectives: string[];
	steps: MissionStep[];
	intro: string[];
	science: string[];
	notes: ScientificNote[];
	encyclopediaUnlocks: string[];
	rewardAchievement?: string;
}

export const MODULE_ID = 'protein-foundry';
export const MODULE_TITLE = 'Protein Foundry';
export const MODULE_NUMBER = '01';
export const MODULE_TAGLINE = 'From four letters to a working molecular component.';
export const MODULE_VERSION = 'protein-foundry/1.0';
