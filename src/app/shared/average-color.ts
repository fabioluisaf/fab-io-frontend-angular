const SAMPLE_SIZE = 8;

export function averageColor(url: string): Promise<string | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = SAMPLE_SIZE;
      canvas.height = SAMPLE_SIZE;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) {
        resolve(null);
        return;
      }
      context.drawImage(image, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
      const { data } = context.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
      const total = [0, 0, 0];
      for (let index = 0; index < data.length; index += 4) {
        total[0] += data[index];
        total[1] += data[index + 1];
        total[2] += data[index + 2];
      }
      const pixels = data.length / 4;
      const [red, green, blue] = total.map((sum) => Math.round(sum / pixels));
      resolve(`rgb(${red} ${green} ${blue})`);
    };
    image.onerror = () => resolve(null);
    image.src = url;
  });
}
