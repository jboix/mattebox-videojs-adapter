// A zip archive of text files, stored without compression. The files of the
// code panel are a few kilobytes each, so the page writes the archive itself.

export interface ZipEntry {
  /** The path of the file in the archive, with `/` between folders. */
  readonly name: string;
  readonly text: string;
}

/** The CRC-32 of each byte value, which the checksum of a file is built from. */
const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, byte) => {
  let value = byte;
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  return value >>> 0;
});

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = (CRC_TABLE[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** A date as the two 16-bit fields of the format: the time, then the date. */
function dosStamp(date: Date): [time: number, day: number] {
  // The format starts in 1980.
  const year = Math.max(date.getFullYear(), 1980);
  return [
    (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1),
    ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
  ];
}

/** Bit 11 of the flags: the names are UTF-8. */
const UTF8_NAMES = 0x0800;
/** The version of the format that a stored file needs: 1.0. */
const VERSION = 10;
const LOCAL_HEADER = 30;
const CENTRAL_HEADER = 46;
const END_RECORD = 22;

/** Builds the archive. `date` is the modification time every file gets. */
export function zip(
  entries: readonly ZipEntry[],
  date: Date = new Date(),
): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  const files = entries.map((entry) => {
    const data = encoder.encode(entry.text);
    return { name: encoder.encode(entry.name), data, crc: crc32(data) };
  });
  const named = files.reduce((sum, file) => sum + file.name.length, 0);
  const stored = files.reduce((sum, file) => sum + file.data.length, 0);
  const directoryStart = files.length * LOCAL_HEADER + named + stored;
  const directorySize = files.length * CENTRAL_HEADER + named;
  const bytes = new Uint8Array(directoryStart + directorySize + END_RECORD);
  const view = new DataView(bytes.buffer);
  const [time, day] = dosStamp(date);

  /** Writes the fields that the header of a file and its directory record share. */
  function describe(at: number, file: (typeof files)[number]): void {
    view.setUint16(at, VERSION, true);
    view.setUint16(at + 2, UTF8_NAMES, true);
    // Method 0: stored.
    view.setUint16(at + 4, 0, true);
    view.setUint16(at + 6, time, true);
    view.setUint16(at + 8, day, true);
    view.setUint32(at + 10, file.crc, true);
    view.setUint32(at + 14, file.data.length, true);
    view.setUint32(at + 18, file.data.length, true);
    view.setUint16(at + 22, file.name.length, true);
  }

  let offset = 0;
  let record = directoryStart;
  for (const file of files) {
    view.setUint32(record, 0x02014b50, true);
    view.setUint16(record + 4, VERSION, true);
    describe(record + 6, file);
    view.setUint32(record + 42, offset, true);
    bytes.set(file.name, record + CENTRAL_HEADER);
    record += CENTRAL_HEADER + file.name.length;

    view.setUint32(offset, 0x04034b50, true);
    describe(offset + 4, file);
    bytes.set(file.name, offset + LOCAL_HEADER);
    bytes.set(file.data, offset + LOCAL_HEADER + file.name.length);
    offset += LOCAL_HEADER + file.name.length + file.data.length;
  }

  view.setUint32(record, 0x06054b50, true);
  view.setUint16(record + 8, files.length, true);
  view.setUint16(record + 10, files.length, true);
  view.setUint32(record + 12, directorySize, true);
  view.setUint32(record + 16, directoryStart, true);
  return bytes;
}
