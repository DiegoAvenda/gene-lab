import type { LessonId } from '../missions/types';

export interface EncyclopediaEntry {
	id: string;
	title: string;
	category:
		'Foundations' | 'Information flow' | 'The code' | 'Translation' | 'Protein' | 'Component';
	lessonId: LessonId;
	summary: string;
	body: string[];
	sources: { label: string; url: string }[];
}

export const ENCYCLOPEDIA: readonly EncyclopediaEntry[] = Object.freeze([
	{
		id: 'nucleotides',
		title: 'Nucleotides',
		category: 'Foundations',
		lessonId: 1,
		summary: 'The four building blocks of DNA and RNA.',
		body: [
			'A nucleotide has three parts: a phosphate group, a five-carbon sugar, and a nitrogenous base. In DNA the sugar is deoxyribose and the bases are A, T, C and G. In RNA the sugar is ribose and uracil (U) replaces thymine.',
			'Nucleotides are joined into a polymer by phosphodiester bonds. The order of bases along that polymer is what carries genetic information.'
		],
		sources: [
			{
				label: 'OpenStax Biology 2e — DNA Structure and Function',
				url: 'https://openstax.org/books/biology-2e/pages/14-2-dna-structure-and-function'
			}
		]
	},
	{
		id: 'base-pairing',
		title: 'Complementary base pairing',
		category: 'Foundations',
		lessonId: 1,
		summary: 'A pairs with T (or U), and C pairs with G.',
		body: [
			'In DNA, adenine pairs with thymine through two hydrogen bonds, and cytosine pairs with guanine through three. In RNA, adenine pairs with uracil instead.',
			'DNA strands are antiparallel: one runs 5′ → 3′ and its partner runs 3′ → 5′. Complementary pairing is what allows one strand to act as a template for copying the other.'
		],
		sources: [
			{
				label: 'OpenStax Biology 2e — DNA Structure and Function',
				url: 'https://openstax.org/books/biology-2e/pages/14-2-dna-structure-and-function'
			}
		]
	},
	{
		id: 'transcription',
		title: 'Transcription',
		category: 'Information flow',
		lessonId: 2,
		summary: 'RNA polymerase copies a DNA template into mRNA.',
		body: [
			'RNA polymerase reads the DNA template strand 3′ → 5′ and synthesises RNA 5′ → 3′. The enzyme uses complementary base pairing: template A becomes U, T becomes A, C becomes G, and G becomes C.',
			'The coding strand is the DNA strand antiparallel to the template. Its sequence matches the mRNA except that T replaces U. Only the template strand is read during transcription.'
		],
		sources: [
			{
				label: 'OpenStax Biology 2e — Prokaryotic Transcription',
				url: 'https://openstax.org/books/biology-2e/pages/15-2-prokaryotic-transcription'
			}
		]
	},
	{
		id: 'mrna',
		title: 'Messenger RNA',
		category: 'Information flow',
		lessonId: 2,
		summary: 'A portable RNA copy of a gene’s protein-coding information.',
		body: [
			'Messenger RNA carries a sequence of codons from DNA to the ribosome. In bacteria, transcription and translation can occur in the same cellular compartment and can even be coupled.',
			'The mRNA sequence is read in the 5′ → 3′ direction by the ribosome, three nucleotides at a time.'
		],
		sources: [
			{
				label: 'OpenStax Biology 2e — Prokaryotic Transcription',
				url: 'https://openstax.org/books/biology-2e/pages/15-2-prokaryotic-transcription'
			}
		]
	},
	{
		id: 'codon',
		title: 'Codons',
		category: 'The code',
		lessonId: 3,
		summary: 'Three consecutive mRNA nucleotides: one instruction.',
		body: [
			'A codon is exactly three consecutive mRNA nucleotides. It is not an amino acid. It is an instruction that specifies an amino acid or a stop signal.',
			'If translation starts at the first AUG in the teaching fragment 5′-AUG GGC UUU UAA-3′, the codons are AUG, GGC, UUU and UAA.'
		],
		sources: [
			{
				label: 'NCBI — The Genetic Codes',
				url: 'https://www.ncbi.nlm.nih.gov/Taxonomy/Utils/wprintgc.cgi#SG1'
			}
		]
	},
	{
		id: 'genetic-code',
		title: 'The genetic code',
		category: 'The code',
		lessonId: 3,
		summary: '64 codons: 61 specify amino acids and 3 stop translation.',
		body: [
			'The standard genetic code maps all 64 codons. 61 codons specify the 20 standard amino acids. UAA, UAG and UGA are stop codons and do not encode an amino acid.',
			'The code is degenerate: most amino acids are specified by more than one codon. For example, glycine is specified by GGU, GGC, GGA and GGG. AUG is the standard initiation codon in this introductory model.'
		],
		sources: [
			{
				label: 'NCBI — The Genetic Codes',
				url: 'https://www.ncbi.nlm.nih.gov/Taxonomy/Utils/wprintgc.cgi#SG1'
			}
		]
	},
	{
		id: 'amino-acids',
		title: 'Amino acids',
		category: 'The code',
		lessonId: 3,
		summary: 'The 20 standard building blocks of ordinary proteins.',
		body: [
			'Amino acids share a common backbone and differ in their side chains. Their chemical properties — nonpolar, polar, acidic, basic — influence how a chain folds and what it can do.',
			'The 20 standard amino acids are linked by peptide bonds. Their order is the primary structure encoded by the mRNA.'
		],
		sources: [
			{
				label: 'OpenStax Biology 2e — Proteins',
				url: 'https://openstax.org/books/biology-2e/pages/3-4-proteins'
			}
		]
	},
	{
		id: 'ribosome',
		title: 'The ribosome',
		category: 'Translation',
		lessonId: 4,
		summary: 'A two-subunit machine that reads mRNA and makes peptide bonds.',
		body: [
			'The ribosome has a small subunit that binds mRNA and a large subunit that contains the catalytic site for peptide-bond formation. In bacteria these are the 30S and 50S subunits, together forming the 70S ribosome.',
			'The ribosome has three tRNA sites: the A (aminoacyl) site, the P (peptidyl) site and the E (exit) site. It moves along the mRNA one codon at a time.'
		],
		sources: [
			{
				label: 'OpenStax Biology 2e — Ribosomes and Protein Synthesis',
				url: 'https://openstax.org/books/biology-2e/pages/15-5-ribosomes-and-protein-synthesis'
			}
		]
	},
	{
		id: 'trna',
		title: 'Transfer RNA and anticodons',
		category: 'Translation',
		lessonId: 4,
		summary: 'tRNA delivers an amino acid and reads the codon with its anticodon.',
		body: [
			'A transfer RNA is folded into a compact L-like shape. One end carries an amino acid; the anticodon loop contains three nucleotides that pair with the mRNA codon.',
			'The anticodon is antiparallel and complementary to the codon. For the codon 5′-AUG-3′, the matching anticodon is 3′-UAC-5′.',
			'Module 01 uses strict Watson–Crick pairing. Real cells also use wobble pairing, which lets some tRNAs recognise more than one codon.'
		],
		sources: [
			{
				label: 'OpenStax Biology 2e — Ribosomes and Protein Synthesis',
				url: 'https://openstax.org/books/biology-2e/pages/15-5-ribosomes-and-protein-synthesis'
			}
		]
	},
	{
		id: 'translation',
		title: 'Translation',
		category: 'Translation',
		lessonId: 4,
		summary: 'Initiation, elongation, peptide bonds and termination.',
		body: [
			'Translation begins at a start codon. A charged tRNA enters the A site, its anticodon pairs with the codon, and the ribosome catalyses a peptide bond between the growing chain and the new amino acid.',
			'After peptide-bond formation, the ribosome translocates. Elongation repeats until a stop codon enters the A site. A release factor recognises the stop codon, the polypeptide is released, and the ribosome disassembles.',
			'Bacterial initiation uses N-formylmethionine and initiation factors; the animated laboratory simplifies this to methionine and AUG.'
		],
		sources: [
			{
				label: 'OpenStax Biology 2e — Ribosomes and Protein Synthesis',
				url: 'https://openstax.org/books/biology-2e/pages/15-5-ribosomes-and-protein-synthesis'
			}
		]
	},
	{
		id: 'protein-structure',
		title: 'Protein structure',
		category: 'Protein',
		lessonId: 5,
		summary: 'Primary, secondary, tertiary and quaternary levels.',
		body: [
			'Primary structure is the amino acid sequence. Secondary structure is local folding such as α-helices and β-sheets. Tertiary structure is the overall shape of one chain. Quaternary structure is the assembly of multiple chains.',
			'Structure is shaped by the sequence and by interactions with the cellular environment. Newly made polypeptides may be cleaved, modified, bound by chaperones or transported before they become mature.'
		],
		sources: [
			{
				label: 'OpenStax Biology 2e — Proteins',
				url: 'https://openstax.org/books/biology-2e/pages/3-4-proteins'
			}
		]
	},
	{
		id: 'protein-function',
		title: 'Sequence, shape and function',
		category: 'Protein',
		lessonId: 5,
		summary: 'Function depends on structure, interactions and context.',
		body: [
			'A protein’s shape is closely related to what it can do. Enzymes position chemical groups, structural proteins bear force, and binding proteins present specific surfaces.',
			'However, a sequence alone does not guarantee a functional protein. Folding, stability, localisation, modifications, binding partners and the cellular environment all matter.'
		],
		sources: [
			{
				label: 'OpenStax Biology 2e — Proteins',
				url: 'https://openstax.org/books/biology-2e/pages/3-4-proteins'
			}
		]
	},
	{
		id: 'flagellin',
		title: 'Flagellin (FliC)',
		category: 'Component',
		lessonId: 6,
		summary: 'The subunit protein of the bacterial flagellar filament.',
		body: [
			'Flagellin is encoded by fliC and polymerizes into the helical filament that acts as the bacterial propeller. The UniProt reference entry P06179 describes a 495-amino-acid precursor; the mature exported protein lacks the initiator methionine.',
			'Flagellin is a structural component, not the motor. The rotary motor is a separate multisubunit complex embedded in the cell envelope. The filament connects to the hook, which connects to the motor.',
			'The 3D backbone in Module 01 comes from RCSB PDB 1UCU, a 4.0 Å X-ray structure of a straight-filament mutant with 494 modelled residues. It is a representative experimental structure, not a high-resolution model of a native filament.'
		],
		sources: [
			{ label: 'UniProtKB P06179', url: 'https://www.uniprot.org/uniprotkb/P06179/entry' },
			{ label: 'RCSB PDB 1UCU', url: 'https://www.rcsb.org/structure/1UCU' }
		]
	},
	{
		id: 'flagellum',
		title: 'The bacterial flagellum',
		category: 'Component',
		lessonId: 6,
		summary: 'A multi-component rotary machine, not a single protein.',
		body: [
			'A bacterial flagellum is assembled from a rotary motor, a curved hook and a long helical filament. An export apparatus moves components through the membrane and out of the cell in a defined order.',
			'The motor converts the proton motive force into rotation. The hook transmits torque, and the filament converts rotation into thrust. Flagellin is only the filament subunit.'
		],
		sources: [
			{
				label: 'OpenStax Biology 2e — Structure of Prokaryotes',
				url: 'https://openstax.org/books/biology-2e/pages/22-2-structure-of-prokaryotes'
			}
		]
	}
]);

export const ENCYCLOPEDIA_BY_ID: Readonly<Record<string, EncyclopediaEntry>> = Object.freeze(
	Object.fromEntries(ENCYCLOPEDIA.map((entry) => [entry.id, entry]))
);

export function entriesForLesson(lessonId: LessonId): EncyclopediaEntry[] {
	return ENCYCLOPEDIA.filter((entry) => entry.lessonId === lessonId);
}

export function isEncyclopediaComplete(unlocked: readonly string[]): boolean {
	return ENCYCLOPEDIA.every((entry) => unlocked.includes(entry.id));
}
