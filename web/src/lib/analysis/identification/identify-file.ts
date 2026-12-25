import { detectMagicFormat, isZipCandidate, readBlobHeader } from './magic-bytes';
import type { FileIdentification } from './types';
import { inspectZipContainer } from './zip-reader';
import { createZipSubtypeCollector } from './zip-subtypes';

export interface IdentifyFileOptions {
	onInspectingContainer?: () => void;
}

export async function identifyFile(
	file: Blob,
	options: IdentifyFileOptions = {}
): Promise<FileIdentification> {
	const header = await readBlobHeader(file);

	if (isZipCandidate(header)) {
		options.onInspectingContainer?.();
		const collector = createZipSubtypeCollector();
		const inspection = await inspectZipContainer(file, {
			onEntryName: (name) => collector.addEntry(name)
		});

		if (!inspection.ok) {
			return {
				format: 'unknown',
				status: inspection.code === 'unsupported' ? 'unsupported' : 'unknown',
				evidence: inspection.code
			};
		}

		return collector.result();
	}

	return detectMagicFormat(file, header);
}
