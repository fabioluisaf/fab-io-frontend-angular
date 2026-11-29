export function textValue(event: Event): string {
  return (event.target as HTMLInputElement | HTMLTextAreaElement).value;
}

export function checkedValue(event: Event): boolean {
  return (event.target as HTMLInputElement).checked;
}
