export interface Hsv {
  hue: number;
  saturation: number;
  value: number;
}

const HEX_PATTERN = /^#?([0-9a-f]{6})$/i;

export function parseHex(text: string): string | null {
  const match = HEX_PATTERN.exec(text.trim());
  return match ? `#${match[1].toUpperCase()}` : null;
}

export function hexToHsv(hex: string): Hsv {
  const [red, green, blue] = [1, 3, 5].map(
    (start) => Number.parseInt(hex.slice(start, start + 2), 16) / 255,
  );
  const max = Math.max(red, green, blue);
  const delta = max - Math.min(red, green, blue);
  let hue = 0;
  if (delta > 0) {
    if (max === red) {
      hue = 60 * (((green - blue) / delta) % 6);
    } else if (max === green) {
      hue = 60 * ((blue - red) / delta + 2);
    } else {
      hue = 60 * ((red - green) / delta + 4);
    }
  }
  return {
    hue: hue < 0 ? hue + 360 : hue,
    saturation: max === 0 ? 0 : delta / max,
    value: max,
  };
}

function sectorChannels(sector: number, chroma: number, second: number): number[] {
  if (sector < 1) {
    return [chroma, second, 0];
  }
  if (sector < 2) {
    return [second, chroma, 0];
  }
  if (sector < 3) {
    return [0, chroma, second];
  }
  if (sector < 4) {
    return [0, second, chroma];
  }
  if (sector < 5) {
    return [second, 0, chroma];
  }
  return [chroma, 0, second];
}

export function hsvToHex({ hue, saturation, value }: Hsv): string {
  const chroma = value * saturation;
  const sector = (hue % 360) / 60;
  const second = chroma * (1 - Math.abs((sector % 2) - 1));
  const [red, green, blue] = sectorChannels(sector, chroma, second);
  const offset = value - chroma;
  return `#${[red, green, blue]
    .map((channel) =>
      Math.round((channel + offset) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')
    .toUpperCase()}`;
}
