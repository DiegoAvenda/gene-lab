/**
 * Derives a compact CA-only backbone asset from a PDB file for the
 * Protein Foundry final mission. Run:
 *   node scripts/build-flagellin-asset.mjs path/to/1ucu.pdb static/assets/flagellin-1ucu-ca.json
 *
 * Source: RCSB PDB 1UCU (Salmonella typhimurium FliC, 4.0 Å).
 * PDB data is freely available under CC0 1.0.
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const [, , input, output] = process.argv;
if (!input || !output) {
	console.error('Usage: node scripts/build-flagellin-asset.mjs <input.pdb> <output.json>');
	process.exit(1);
}

const THREE_TO_ONE = {
	ALA: 'A',
	ARG: 'R',
	ASN: 'N',
	ASP: 'D',
	CYS: 'C',
	GLN: 'Q',
	GLU: 'E',
	GLY: 'G',
	HIS: 'H',
	ILE: 'I',
	LEU: 'L',
	LYS: 'K',
	MET: 'M',
	PHE: 'F',
	PRO: 'P',
	SER: 'S',
	THR: 'T',
	TRP: 'W',
	TYR: 'Y',
	VAL: 'V',
	MSE: 'M'
};

const text = await readFile(input, 'utf8');
const lines = text.split(/\r?\n/);

const residues = [];
const seqres = [];
const mutations = [];
let title = '';
let resolution = null;

for (const line of lines) {
	if (line.startsWith('TITLE')) {
		title += ` ${line.slice(10).trim()}`;
	} else if (line.startsWith('REMARK   2 RESOLUTION')) {
		const m = line.match(/([\d.]+)\s+ANGSTROM/);
		if (m) resolution = Number(m[1]);
	} else if (line.startsWith('SEQADV')) {
		const mutant = THREE_TO_ONE[line.slice(12, 15).trim()];
		const pdbPosition = Number(line.slice(18, 22));
		const from = THREE_TO_ONE[line.slice(39, 42).trim()];
		const dbPosition = Number(line.slice(43, 48));
		if (mutant && from && Number.isFinite(pdbPosition)) {
			mutations.push({ pdbPosition, from, to: mutant, dbPosition });
		}
	} else if (line.startsWith('SEQRES')) {
		const names = line.slice(19).trim().split(/\s+/);
		for (const n of names) {
			if (THREE_TO_ONE[n]) seqres.push(THREE_TO_ONE[n]);
		}
	} else if (line.startsWith('ATOM')) {
		const atom = line.slice(12, 16).trim();
		if (atom !== 'CA') continue;
		const aa = THREE_TO_ONE[line.slice(17, 20).trim()];
		if (!aa) continue;
		residues.push({
			i: Number(line.slice(22, 26)),
			aa,
			x: Number(line.slice(30, 38)),
			y: Number(line.slice(38, 46)),
			z: Number(line.slice(46, 54))
		});
	}
}

const asset = {
	pdbId: '1UCU',
	title: title.trim() || 'R-type straight flagellar filament made of full-length flagellin',
	source: 'RCSB Protein Data Bank',
	organism: 'Salmonella typhimurium',
	uniprot: 'P06179',
	resolution,
	method: 'X-ray diffraction',
	note: 'CA-only backbone coordinates. The deposited model is a straight-filament mutant (4.0 Å) and contains a single A→V substitution relative to UniProt P06179; it is a representative experimental structure, not a high-resolution atomic model of a native filament.',
	sequence: seqres.join(''),
	mutations,
	residues
};

await writeFile(output, JSON.stringify(asset));
console.log(
	`Wrote ${output}: ${residues.length} CA atoms, ${seqres.length} sequence residues, resolution ${resolution} Å`
);
console.log(path.basename(input));
