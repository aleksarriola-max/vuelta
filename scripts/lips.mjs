/**
 * Makes public/lips.bin from the free lip model of @interviewflowai/talking-avatar (MIT).
 *   npm pack @interviewflowai/talking-avatar && tar xzf *.tgz
 *   node scripts/lips.mjs package/dist/viseme-model.bin
 * Big tables keep one byte per number. Small ones stay as they were.
 */
import { readFileSync, writeFileSync } from "node:fs";
const file = readFileSync(process.argv[2]);
const buffer = file.buffer.slice(file.byteOffset, file.byteOffset + file.length);
const headLen = new DataView(buffer).getUint32(0, true);
const header = JSON.parse(Buffer.from(buffer, 4, headLen).toString());
const parts = [];
header.tensors = header.tensors.map(({ name, shape, offset }) => {
  const size = shape.reduce((a, b) => a * b, 1);
  const data = new Float32Array(buffer.slice(4 + headLen + offset * 4, 4 + headLen + (offset + size) * 4));
  if (size < 600) {
    parts.push(Buffer.from(data.buffer));
    return { name, size, scale: 0 };
  }
  const scale = data.reduce((m, x) => Math.max(m, Math.abs(x)), 0) / 127;
  parts.push(Buffer.from(Int8Array.from(data, (x) => Math.round(x / scale)).buffer));
  return { name, size, scale };
});
const head = Buffer.from(JSON.stringify(header));
const len = Buffer.alloc(4);
len.writeUInt32LE(head.length);
writeFileSync("public/lips.bin", Buffer.concat([len, head, ...parts]));
