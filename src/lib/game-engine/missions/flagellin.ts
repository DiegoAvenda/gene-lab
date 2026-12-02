/**
 * Verified flagellin reference data.
 *
 * Sequence: UniProt P06179 (FLIC_SALTY), reviewed entry, 495 aa precursor.
 * Structure: RCSB PDB 1UCU (Salmonella typhimurium, 4.0 Å X-ray model of an
 * R-type straight flagellar filament made of full-length flagellin; one chain,
 * 494 modelled residues — the mature protein without the initiator methionine).
 *
 * Do not substitute an invented sequence or present the schematic filament as
 * an experimentally determined structure.
 */

export interface ScientificSource {
	label: string;
	url: string;
	publisher: string;
}

export interface FlagellinReference {
	gene: string;
	name: string;
	uniprotId: string;
	organism: string;
	precursorLength: number;
	massDa: number;
	sequence: string;
	pdbId: string;
	pdbTitle: string;
	pdbResolutionAngstrom: number;
	pdbChainLength: number;
	function: string;
	notTheMotor: string;
	sources: ScientificSource[];
}

const FLIC_SEQUENCE_CHUNKS = [
	'MAQVINTNSLSLLTQNNLNKSQSALGTAIERLSSGLRINSAKDDAAGQAIANRFTANIKG',
	'LTQASRNANDGISIAQTTEGALNEINNNLQRVRELAVQSANSTNSQSDLDSIQAEITQRL',
	'NEIDRVSGQTQFNGVKVLAQDNTLTIQVGANDGETIDIDLKQINSQTLGLDTLNVQQKYK',
	'VSDTAATVTGYADTTIALDNSTFKASATGLGGTDQKIDGDLKFDDTTGKYYAKVTVTGGT',
	'GKDGYYEVSVDKTNGEVTLAGGATSPLTGGLPATATEDVKNVQVANADLTEAKAALTAAG',
	'VTGTASVVKMSYTDNNGKTIDGGLAVKVGDDYYSATQNKDGSISINTTKYTADDGTSKTA',
	'LNKLGGADGKTEVVSIGGKTYAASKAEGHNFKAQPDLAEAAATTTENPLQKIDAALAQVD',
	'TLRSDLGAVQNRFNSAITNLGNTVNNLTSARSRIEDSDYATEVSNMSRAQILQQAGTSVL',
	'AQANQVPQNVLSLLR'
];

export const FLIC_SEQUENCE = FLIC_SEQUENCE_CHUNKS.join('');

export const FLAGELLIN: Readonly<FlagellinReference> = Object.freeze({
	gene: 'fliC',
	name: 'Flagellin (FliC)',
	uniprotId: 'P06179',
	organism: 'Salmonella enterica subsp. enterica serovar Typhimurium str. LT2',
	precursorLength: 495,
	massDa: 51612,
	sequence: FLIC_SEQUENCE,
	pdbId: '1UCU',
	pdbTitle: 'R-type straight flagellar filament made of full-length flagellin',
	pdbResolutionAngstrom: 4.0,
	pdbChainLength: 494,
	function:
		'Flagellin is the subunit protein that polymerizes to form the filament of the bacterial flagellum. Thousands of FliC subunits assemble into a long helical tube that acts as the propeller.',
	notTheMotor:
		'The rotary motor at the base of the flagellum is a separate multisubunit complex. Flagellin does not generate torque and does not, by itself, build or power the motor.',
	sources: [
		{
			label: 'UniProtKB P06179 — FLIC_SALTY',
			url: 'https://www.uniprot.org/uniprotkb/P06179/entry',
			publisher: 'UniProt Consortium'
		},
		{
			label: 'RCSB PDB 1UCU — flagellar filament',
			url: 'https://www.rcsb.org/structure/1UCU',
			publisher: 'Research Collaboratory for Structural Bioinformatics'
		},
		{
			label: 'OpenStax Biology 2e — Structure of Prokaryotes',
			url: 'https://openstax.org/books/biology-2e/pages/22-2-structure-of-prokaryotes',
			publisher: 'OpenStax, Rice University'
		}
	]
});

export interface FlagellumComponent {
	id: 'export-apparatus' | 'motor' | 'hook' | 'filament';
	name: string;
	role: string;
	detail: string;
	moduleNote: string;
}

/**
 * Simplified component list for the final discovery mission. The motor is
 * intentionally kept schematic; Module 02 will examine its subunits.
 */
export const FLAGELLUM_COMPONENTS: readonly FlagellumComponent[] = Object.freeze([
	{
		id: 'export-apparatus',
		name: 'Export apparatus',
		role: 'Exports flagellar proteins across the membrane',
		detail:
			'A specialised type III-like secretion system moves most flagellar subunits out of the cell so they can assemble in the correct order.',
		moduleNote: 'The molecular details of the export gate belong to a later module.'
	},
	{
		id: 'motor',
		name: 'Rotary motor',
		role: 'Generates torque using the proton motive force',
		detail:
			'The motor spans the cell envelope. Its stator and rotor rings convert an ion gradient into rotation. It is a multisubunit machine, not flagellin.',
		moduleNote: 'Module 02 — Molecular Machines will dissect this machine.'
	},
	{
		id: 'hook',
		name: 'Hook',
		role: 'Transmits torque from the motor to the filament',
		detail:
			'The curved hook (built mainly from FlgE) acts as a flexible universal joint between the motor and the long filament.',
		moduleNote: 'The hook is assembled before the filament.'
	},
	{
		id: 'filament',
		name: 'Filament (FliC)',
		role: 'Acts as the propeller that pushes the cell forward',
		detail:
			'The filament is a helical polymer of flagellin. Its shape converts motor rotation into thrust against the surrounding fluid.',
		moduleNote: 'Flagellin is the protein you synthesised. It is one component of the machine.'
	}
]);

export const FLAGELLUM_ASSEMBLY_ORDER: readonly FlagellumComponent['id'][] = [
	'export-apparatus',
	'motor',
	'hook',
	'filament'
];

export function isCorrectAssemblyOrder(order: readonly string[]): boolean {
	return (
		order.length === FLAGELLUM_ASSEMBLY_ORDER.length &&
		order.every((id, index) => id === FLAGELLUM_ASSEMBLY_ORDER[index])
	);
}

export function getFlagellumComponent(id: string): FlagellumComponent {
	const component = FLAGELLUM_COMPONENTS.find((entry) => entry.id === id);
	if (!component) throw new Error(`Unknown flagellum component: ${id}`);
	return component;
}

export const FLAGELLIN_FACTS = Object.freeze([
	'FliC is encoded by the fliC gene.',
	'The UniProt reference precursor is 495 amino acids long; the mature exported protein lacks the initiator methionine.',
	'The flagellar filament is a helical polymer, roughly 20 nm wide, built from many thousands of flagellin subunits.',
	'The filament is attached to a hook, which connects to a rotary motor embedded in the cell envelope.',
	'Flagellin is the structural subunit of the filament — not the motor, and not the energy source.'
]);
