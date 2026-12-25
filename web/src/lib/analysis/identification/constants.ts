export const MAX_ZIP_ENTRIES = 10_000;
export const MAX_ZIP_CENTRAL_DIRECTORY_BYTES = 8 * 1024 * 1024; // 8 MiB
export const MAGIC_HEADER_BYTES = 64;
export const MAX_ZIP_EOCD_SEARCH_BYTES = 65_557; // EOCD 22 byte + komentar maks. 65535 byte
export const MAX_ZIP_EOCD = 22;
export const ZIP_LOCAL_HEADER_MIN = 30;
export const ZIP_CENTRAL_HEADER_MIN = 46;
export const EXE_PE_OFFSET_BYTES = 0x3c;
