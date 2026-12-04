export async function croppedImage(
  file: Blob,
  maxWidth: number,
  aspectRatio: number,
  quality = 0.85,
): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const sourceWidth = Math.min(bitmap.width, bitmap.height * aspectRatio);
  const sourceHeight = sourceWidth / aspectRatio;
  const width = Math.round(Math.min(maxWidth, sourceWidth));
  const height = Math.round(width / aspectRatio);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas
    .getContext('2d')
    ?.drawImage(
      bitmap,
      (bitmap.width - sourceWidth) / 2,
      (bitmap.height - sourceHeight) / 2,
      sourceWidth,
      sourceHeight,
      0,
      0,
      width,
      height,
    );
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Imagem não pôde ser gerada'))),
      'image/jpeg',
      quality,
    ),
  );
}

export function squareImage(file: Blob, maxSize: number, quality = 0.85): Promise<Blob> {
  return croppedImage(file, maxSize, 1, quality);
}
