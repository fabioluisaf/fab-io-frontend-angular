export function exponentialAverage(values: readonly number[], alpha: number): number[] {
  const averages: number[] = [];

  values.forEach((value, index) => {
    averages.push(index === 0 ? value : alpha * value + (1 - alpha) * averages[index - 1]);
  });

  return averages;
}
