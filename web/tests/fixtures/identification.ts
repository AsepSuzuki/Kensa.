export const unknownText = {
	identification: { format: 'unknown', status: 'unknown', evidence: 'unknown' },
	extensionAnalysis: {
		originalExtension: 'txt',
		normalizedExtension: 'txt',
		comparison: 'not_comparable',
		misleadingDoubleExtension: false,
		finding: null
	}
};

// ZIP tanpa kompresi dengan entri kosong. Komentar mengisi ukuran direktori
// yang diminta tanpa memalsukan panjang di EOCD.
export function archive(names: string[], directorySize?: number) {
	const locals: Buffer[] = [],
		directory: Buffer[] = [];
	let offset = 0;
	let padding =
		(directorySize ?? 0) - names.reduce((n, name) => n + 46 + Buffer.byteLength(name), 0);
	for (const name of names) {
		const path = Buffer.from(name);
		const local = Buffer.alloc(30);
		local.writeUInt32LE(0x04034b50);
		local.writeUInt16LE(20, 4);
		local.writeUInt16LE(path.length, 26);
		locals.push(local, path);
		const comment = Math.max(0, Math.min(65535, padding));
		padding -= comment;
		const central = Buffer.alloc(46);
		central.writeUInt32LE(0x02014b50);
		central.writeUInt16LE(20, 4);
		central.writeUInt16LE(20, 6);
		central.writeUInt16LE(path.length, 28);
		central.writeUInt16LE(comment, 32);
		central.writeUInt32LE(offset, 42);
		directory.push(central, path, Buffer.alloc(comment));
		offset += local.length + path.length;
	}
	if (directorySize !== undefined && padding !== 0)
		throw Error('Ukuran direktori tidak dapat dibuat.');
	const end = Buffer.alloc(22);
	end.writeUInt32LE(0x06054b50);
	end.writeUInt16LE(names.length, 8);
	end.writeUInt16LE(names.length, 10);
	end.writeUInt32LE(
		directory.reduce((n, part) => n + part.length, 0),
		12
	);
	end.writeUInt32LE(offset, 16);
	return Buffer.concat([...locals, ...directory, end]);
}
