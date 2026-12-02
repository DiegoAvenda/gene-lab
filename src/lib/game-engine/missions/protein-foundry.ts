import type { LessonDefinition, LessonId } from './types';
import { MODULE_ID, MODULE_TITLE } from './types';

const OPENSTAX_DNA = {
	label: 'OpenStax Biology 2e — DNA Structure and Function',
	url: 'https://openstax.org/books/biology-2e/pages/14-2-dna-structure-and-function'
};
const OPENSTAX_TRANSCRIPTION = {
	label: 'OpenStax Biology 2e — Transcription',
	url: 'https://openstax.org/books/biology-2e/pages/15-2-prokaryotic-transcription'
};
const OPENSTAX_TRANSLATION = {
	label: 'OpenStax Biology 2e — Translation',
	url: 'https://openstax.org/books/biology-2e/pages/15-5-ribosomes-and-protein-synthesis'
};
const OPENSTAX_PROTEIN = {
	label: 'OpenStax Biology 2e — Protein structure',
	url: 'https://openstax.org/books/biology-2e/pages/3-4-proteins'
};
const NCBI_GENETIC_CODE = {
	label: 'NCBI — The Genetic Codes',
	url: 'https://www.ncbi.nlm.nih.gov/Taxonomy/Utils/wprintgc.cgi#SG1'
};

export const LESSONS: readonly LessonDefinition[] = Object.freeze([
	{
		id: 1,
		slug: 'four-letters',
		order: 1,
		title: 'The Four Letters',
		subtitle: 'Nucleotides and base pairing',
		concept: 'DNA stores information as a sequence of four nucleotide bases.',
		estimatedMinutes: 4,
		xp: 100,
		objectives: [
			'Identify the four DNA bases: A, T, C and G.',
			'Build the complementary strand for a short DNA template.',
			'Explain why the two strands of DNA are antiparallel.'
		],
		steps: [
			{ id: 'inspect', label: 'Inspect the template strand' },
			{ id: 'pair', label: 'Add the eight complementary bases' },
			{ id: 'helix', label: 'Form the double helix' }
		],
		intro: [
			'Every genome is written in a four-letter alphabet. Your first job is to read one strand and build its partner.',
			'The template is displayed 3′ → 5′. The partner you build runs 5′ → 3′ in the opposite direction.'
		],
		science: [
			'DNA is a polymer of nucleotides. Each nucleotide contains deoxyribose, a phosphate group and one nitrogenous base: adenine (A), thymine (T), cytosine (C) or guanine (G).',
			'The two DNA strands are held together by hydrogen bonds between complementary bases: A pairs with T, and C pairs with G. The strands are antiparallel, so one runs 5′ → 3′ while its partner runs 3′ → 5′.',
			'RNA is chemically related but uses ribose instead of deoxyribose and uracil (U) instead of thymine. You will meet RNA in the next lesson.'
		],
		notes: [
			{
				title: 'A teaching fragment, not a gene',
				body: 'The eight-base sequence in this puzzle is an illustration of base pairing. Real genes are thousands of nucleotides long and are embedded in much larger chromosomes.',
				sources: [OPENSTAX_DNA]
			}
		],
		encyclopediaUnlocks: ['nucleotides', 'base-pairing']
	},
	{
		id: 2,
		slug: 'messenger',
		order: 2,
		title: 'The Messenger',
		subtitle: 'Transcription: DNA → mRNA',
		concept: 'RNA polymerase builds a complementary mRNA copy of a DNA template.',
		estimatedMinutes: 5,
		xp: 100,
		objectives: [
			'Transcribe 3′-TAC CCG AAA ATT-5′ into mRNA.',
			'Apply the RNA base-pairing rules.',
			'Distinguish the template strand from the coding strand.'
		],
		steps: [
			{ id: 'read', label: 'Read the DNA template 3′ → 5′' },
			{ id: 'build', label: 'Assemble all twelve mRNA nucleotides' },
			{ id: 'release', label: 'Release the mRNA from the template' }
		],
		intro: [
			'The cell needs a working copy of the gene. RNA polymerase reads the DNA template and builds messenger RNA.',
			'This is the illustrative fragment you will use throughout Module 01. It is not the actual FliC gene.'
		],
		science: [
			'During transcription, RNA polymerase reads the DNA template strand in the 3′ → 5′ direction and synthesises mRNA in the 5′ → 3′ direction.',
			'The base-pairing rules for RNA synthesis are: template A → mRNA U, template T → A, template C → G, and template G → C.',
			'The coding strand is the other DNA strand. It is antiparallel to the template and has the same sequence as the mRNA, except that DNA uses T where RNA uses U.'
		],
		notes: [
			{
				title: 'Template vs coding strand',
				body: 'For the illustrated fragment, the template is 3′-TAC CCG AAA ATT-5′. The coding strand is 5′-ATG GGC TTT TAA-3′ — the same sequence as the mRNA with T in place of U.',
				sources: [OPENSTAX_TRANSCRIPTION]
			},
			{
				title: 'Why the example matters',
				body: 'This 12-nucleotide fragment encodes a three-amino-acid peptide followed by a stop signal. It is deliberately short so you can inspect every base. The real fliC gene is far longer.',
				sources: [OPENSTAX_TRANSLATION]
			}
		],
		encyclopediaUnlocks: ['transcription', 'mrna']
	},
	{
		id: 3,
		slug: 'the-code',
		order: 3,
		title: 'The Code',
		subtitle: 'Codons and the genetic code',
		concept: 'Each three-nucleotide codon is an instruction for an amino acid or a stop signal.',
		estimatedMinutes: 6,
		xp: 100,
		objectives: [
			'Group an mRNA sequence into codons.',
			'Use the full standard genetic code table.',
			'Distinguish codons from amino acids and recognise start and stop signals.'
		],
		steps: [
			{ id: 'group', label: 'Divide the mRNA into triplets' },
			{ id: 'decode', label: 'Decode each codon with the genetic code' },
			{ id: 'synonyms', label: 'Find a synonymous codon' }
		],
		intro: [
			'The ribosome reads mRNA in groups of three. Each group is a codon — an instruction, not an amino acid.',
			'Your task: divide 5′-AUG GGC UUU UAA-3′ into codons, then decode each one with the standard genetic code.'
		],
		science: [
			'A codon is three consecutive mRNA nucleotides. There are 64 possible codons: 61 specify the 20 standard amino acids and three — UAA, UAG and UGA — signal termination.',
			'The genetic code is degenerate: several synonymous codons can specify the same amino acid. For example, GGU, GGC, GGA and GGG all specify glycine.',
			'AUG is the standard initiation codon in this introductory model. A stop codon is not an amino acid and is not added to the polypeptide.'
		],
		notes: [
			{
				title: 'Codon ≠ amino acid',
				body: 'A codon is a three-nucleotide instruction. An amino acid is the chemical building block that the instruction specifies. Saying "the codon glycine" collapses two different levels of the system.',
				sources: [NCBI_GENETIC_CODE]
			},
			{
				title: 'The table is the standard code',
				body: 'Module 01 uses the standard genetic code (NCBI table 1). Some organelles and organisms use variant codes; those are outside this module.',
				sources: [NCBI_GENETIC_CODE]
			}
		],
		encyclopediaUnlocks: ['codon', 'genetic-code', 'amino-acids']
	},
	{
		id: 4,
		slug: 'translator',
		order: 4,
		title: 'The Translator',
		subtitle: 'Ribosome, tRNA and translation',
		concept: 'The ribosome reads mRNA and joins amino acids delivered by tRNA.',
		estimatedMinutes: 8,
		xp: 120,
		objectives: [
			'Identify the AUG start codon.',
			'Select tRNAs whose anticodons pair with each codon.',
			'Build the peptide Met–Gly–Phe and terminate at UAA.'
		],
		steps: [
			{ id: 'start', label: 'Load mRNA and identify AUG' },
			{ id: 'deliver', label: 'Deliver three correct aminoacyl-tRNAs' },
			{ id: 'terminate', label: 'Terminate translation at UAA' }
		],
		intro: [
			'The ribosome is the cell’s protein synthesis machine. It reads mRNA codons and recruits transfer RNAs carrying matching amino acids.',
			'You control the A site. Choose the tRNA whose anticodon pairs with the displayed codon, then deliver it to the ribosome.'
		],
		science: [
			'The ribosome has a small subunit that binds mRNA and a large subunit that catalyses peptide-bond formation. tRNAs carry an amino acid at one end and an anticodon at the other.',
			'The anticodon is antiparallel and complementary to the codon. For the codon 5′-AUG-3′, the matching tRNA anticodon is 3′-UAC-5′.',
			'During elongation, a charged tRNA enters the A site, a peptide bond forms, and the ribosome translocates to the next codon. A stop codon is recognised by a release factor, not by a tRNA, and the completed polypeptide is released.'
		],
		notes: [
			{
				title: 'Introductory simplifications',
				body: 'This model starts translation at AUG and shows methionine. Bacterial initiation actually uses N-formylmethionine (fMet) and additional initiation factors, and the Shine–Dalgarno sequence helps position the ribosome. Wobble pairing is also omitted: the puzzle requires strict Watson–Crick pairing.',
				sources: [OPENSTAX_TRANSLATION]
			},
			{
				title: 'The peptide is a teaching fragment',
				body: 'Met–Gly–Phe is encoded by the illustrative 12-nucleotide mRNA. It is not a fragment of flagellin and would not fold into a functional protein on its own.',
				sources: [OPENSTAX_TRANSLATION]
			}
		],
		encyclopediaUnlocks: ['ribosome', 'trna', 'translation'],
		rewardAchievement: 'ribosome-operator'
	},
	{
		id: 5,
		slug: 'the-protein',
		order: 5,
		title: 'The Protein',
		subtitle: 'From chain to folded structure',
		concept:
			'Amino acid sequence, interactions and cellular context shape a protein and its function.',
		estimatedMinutes: 5,
		xp: 100,
		objectives: [
			'Order the four levels of protein structure.',
			'Explain how sequence relates to structure and function.',
			'Recognise that a newly made polypeptide may need processing.'
		],
		steps: [
			{ id: 'order', label: 'Order the four structure levels' },
			{ id: 'explore', label: 'Explore each representation' },
			{ id: 'function', label: 'Connect shape to function' }
		],
		intro: [
			'Translation produced a short polypeptide. Real proteins fold into precise three-dimensional shapes, and shape is closely tied to function.',
			'Order the four levels of protein structure. Each correct choice changes the molecular view.'
		],
		science: [
			'Primary structure is the amino acid sequence. Secondary structure includes local α-helices and β-sheets. Tertiary structure is the overall shape of one folded chain. Quaternary structure is the assembly of multiple chains.',
			'Folding depends on the sequence and on the surrounding cellular environment. Chaperones, cleavage, disulfide bonds and chemical modifications can all be part of maturation.',
			'Structure is related to function, but a sequence alone does not guarantee a stable, active protein. Localisation, partners, modifications and cellular context also matter.'
		],
		notes: [
			{
				title: 'Conceptual animations',
				body: 'The folding views are educational animations. They are not molecular dynamics simulations and are not experimentally determined atomic models. Real folding is far more complex.',
				sources: [OPENSTAX_PROTEIN]
			},
			{
				title: 'Three amino acids are not a protein',
				body: 'Met–Gly–Phe is a peptide fragment. It is too short to represent a folded functional protein, which is one reason the next mission uses a real, experimentally studied protein.',
				sources: [OPENSTAX_PROTEIN]
			}
		],
		encyclopediaUnlocks: ['protein-structure', 'protein-function']
	},
	{
		id: 6,
		slug: 'first-component',
		order: 6,
		title: 'The First Component',
		subtitle: 'Flagellin and the bacterial flagellum',
		concept:
			'Flagellin is the structural subunit of the flagellar filament — one component of a larger machine.',
		estimatedMinutes: 7,
		xp: 150,
		objectives: [
			'Explore an experimental flagellin structure.',
			'Explain the role of FliC in the flagellar filament.',
			'Distinguish the filament from the rotary motor.',
			'Assemble the flagellum components in order.'
		],
		steps: [
			{ id: 'explore', label: 'Inspect the FliC structure' },
			{ id: 'assemble', label: 'Assemble the flagellum components' },
			{ id: 'distinguish', label: 'Separate filament from motor' }
		],
		intro: [
			'You have built a peptide from a genetic message. Now meet a real protein with a real job: flagellin, the building block of the bacterial flagellar filament.',
			'Explore the experimental structure, then assemble the larger machine from its components.'
		],
		science: [
			'Flagellin (FliC) is the subunit protein that polymerizes into the flagellar filament. Thousands of subunits form a helical tube that acts as the propeller.',
			'The filament attaches to a hook, which connects to a rotary motor embedded in the cell envelope. The motor is a separate multisubunit complex that generates torque, typically using the proton motive force.',
			'A single protein is rarely a machine on its own. The flagellum is an assembly of exported components that must be built in the right order.'
		],
		notes: [
			{
				title: 'Real sequence, real structure',
				body: 'The sequence shown is UniProt P06179 (Salmonella Typhimurium FliC), a 495-amino-acid precursor. The 3D backbone comes from RCSB PDB 1UCU: a 4.0 Å X-ray model of a straight-filament mutant containing 494 modelled residues of mature flagellin. It is not a high-resolution model of a native filament.',
				sources: [
					{ label: 'UniProt P06179', url: 'https://www.uniprot.org/uniprotkb/P06179/entry' },
					{ label: 'RCSB PDB 1UCU', url: 'https://www.rcsb.org/structure/1UCU' }
				]
			},
			{
				title: 'Filament ≠ motor',
				body: 'Flagellin forms the long helical propeller. It does not generate torque. The rotary motor, stator and switch complex are separate proteins and will be explored in Module 02.',
				sources: [
					{
						label: 'OpenStax Biology 2e — Structure of Prokaryotes',
						url: 'https://openstax.org/books/biology-2e/pages/22-2-structure-of-prokaryotes'
					}
				]
			}
		],
		encyclopediaUnlocks: ['flagellin', 'flagellum'],
		rewardAchievement: 'first-molecular-component'
	}
]);

export function getLesson(id: LessonId): LessonDefinition {
	const lesson = LESSONS.find((entry) => entry.id === id);
	if (!lesson) throw new Error(`Unknown lesson: ${id}`);
	return lesson;
}

export function getLessonBySlug(slug: string): LessonDefinition | undefined {
	return LESSONS.find((entry) => entry.slug === slug);
}

export function lessonPath(id: LessonId): string {
	return `/laboratory/${id}`;
}

export { MODULE_ID, MODULE_TITLE };
