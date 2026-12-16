import fs from 'node:fs';

const ticks = 480;
const noteMap = { C4: 60, D4: 62, E4: 64, F4: 65, G4: 67, A4: 69, B4: 71, C5: 72, D5: 74, E5: 76 };
const melody = [
  ['G4', 1], ['A4', 1], ['G4', 2], ['E4', 2],
  ['G4', 1], ['A4', 1], ['G4', 2], ['E4', 2],
  ['D5', 3], ['D5', 1], ['B4', 2],
  ['C5', 2], ['C5', 2], ['G4', 2],
  ['A4', 3], ['A4', 1], ['C5', 2], ['B4', 2],
  ['A4', 2], ['G4', 2], ['A4', 2], ['G4', 2],
  ['A4', 2], ['G4', 2], ['E4', 2],
];

function variableLength(value) {
  const bytes = [value & 0x7f];
  while ((value >>= 7)) bytes.unshift((value & 0x7f) | 0x80);
  return bytes;
}

// 180 BPM: 333333 microsegundos por negra.
const track = [0x00, 0xff, 0x51, 0x03, 0x05, 0x16, 0x15, 0x00, 0xc0, 0x00];
for (const [name, beats] of melody) {
  track.push(0x00, 0x90, noteMap[name], 0x58);
  track.push(...variableLength(beats * ticks), 0x80, noteMap[name], 0x00);
}
track.push(0x00, 0xff, 0x2f, 0x00);

const header = Buffer.from([0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 0x01, 0xe0]);
const trackHeader = Buffer.alloc(8);
trackHeader.write('MTrk', 0); trackHeader.writeUInt32BE(track.length, 4);
fs.writeFileSync(new URL('../christmas-preview.mid', import.meta.url), Buffer.concat([header, trackHeader, Buffer.from(track)]));
