// Removes the generated neutral checkerboard without changing the camera or LCD.
// Usage: node tools/prepare-camera-monitor.cjs <path-to-sharp>
const sharp = require(process.argv[2] || 'sharp');
const path = require('node:path');

async function main() {
  const directory = path.resolve(__dirname, '../src/assets/quotes/studio');
  const inputName = process.argv[3] || 'cinema-camera-monitor-draft.png';
  const outputName = process.argv[4] || 'cinema-camera-monitor.webp';
  const preserveScreen = process.argv[5] === '--preserve-screen';
  const softRotors = process.argv[5] === '--soft-rotors';
  const { data, info } = await sharp(path.join(directory, inputName))
    .removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const count = width * height;
  const visited = new Uint8Array(count);
  const background = new Uint8Array(count);
  const queue = new Int32Array(count);
  const neutralBackground = (index) => {
    const offset = index * 3;
    const min = Math.min(data[offset], data[offset + 1], data[offset + 2]);
    const max = Math.max(data[offset], data[offset + 1], data[offset + 2]);
    return min >= 210 && max - min <= 16;
  };
  const neighbors = (index) => {
    const x = index % width;
    return [x > 0 ? index - 1 : -1, x < width - 1 ? index + 1 : -1,
      index >= width ? index - width : -1, index < count - width ? index + width : -1];
  };
  // Connected regions include the exterior and enclosed gaps between tripod legs.
  // Small bright details in the equipment and screen remain untouched.
  for (let start = 0; start < count; start++) {
    if (visited[start] || !neutralBackground(start)) continue;
    let head = 0;
    let tail = 1;
    let touchesEdge = false;
    queue[0] = start;
    visited[start] = 1;
    while (head < tail) {
      const current = queue[head++];
      const x = current % width;
      if (x === 0 || x === width - 1 || current < width || current >= count - width) touchesEdge = true;
      for (const next of neighbors(current)) {
        if (next < 0 || visited[next] || !neutralBackground(next)) continue;
        visited[next] = 1;
        queue[tail++] = next;
      }
    }
    const remove = preserveScreen
      ? touchesEdge || ((start >= width * 480 || start % width > 760) && tail > 100)
      : tail > 800 || (start >= width * 500 && tail > 100);
    if (remove) {
      for (let index = 0; index < tail; index++) background[queue[index]] = 1;
    }
  }
  const rgba = Buffer.alloc(count * 4);
  for (let index = 0; index < count; index++) {
    let alpha = background[index] ? 0 : 1;
    const rgb = [...data.subarray(index * 3, index * 3 + 3)];
    if (alpha && neighbors(index).some((next) => next >= 0 && background[next])) {
      const inside = neighbors(index).filter((next) => next >= 0 && !background[next]);
      const innerLuminance = Math.min(...inside.map((next) =>
        (data[next * 3] + data[next * 3 + 1] + data[next * 3 + 2]) / 3));
      const luminance = (rgb[0] + rgb[1] + rgb[2]) / 3;
      if (Number.isFinite(innerLuminance) && luminance > innerLuminance) {
        alpha = Math.max(0, Math.min(1, (245 - luminance) / (245 - innerLuminance)));
        for (let channel = 0; channel < 3; channel++) {
          rgb[channel] = Math.max(0, Math.min(255, (rgb[channel] - 245 * (1 - alpha)) / (alpha || 1)));
        }
      }
    }
    // First flying-drone variant: retain the translucent rotor blur instead of
    // baking its pale backdrop into the sprite. Coordinates refer to its 1536x1024 canvas.
    const x = (index % width) * 1536 / width;
    const y = Math.floor(index / width) * 1024 / height;
    const rotor = softRotors && (
      (x > 330 && x < 850 && y > 200 && y < 310 && (x < 550 || x > 600 || y < 248)) ||
      (x > 1060 && x < 1520 && y > 250 && y < 445 && (x < 1272 || x > 1320 || y < 345)) ||
      (x > 130 && x < 420 && y > 330 && y < 500 && (y < 435 || x > 280)) ||
      (x > 925 && x < 1410 && y > 515 && y < 665 && (x > 1182 || x < 1115 || y < 588))
    );
    if (rotor) {
      const original = [...data.subarray(index * 3, index * 3 + 3)];
      const luminance = original.reduce((sum, value) => sum + value, 0) / 3;
      if (luminance > 75) {
        alpha = Math.max(0, Math.min(1, (238 - luminance) / (238 - 75)));
        for (let channel = 0; channel < 3; channel++) {
          rgb[channel] = 75;
        }
      }
    }
    for (let channel = 0; channel < 3; channel++) rgba[index * 4 + channel] = alpha ? Math.round(rgb[channel]) : 0;
    rgba[index * 4 + 3] = Math.round(alpha * 255);
  }
  const result = await sharp(rgba, { raw: { width, height, channels: 4 } })
    .webp({ quality: 88, alphaQuality: 100 })
    .toFile(path.join(directory, outputName));
  console.log(result);
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
