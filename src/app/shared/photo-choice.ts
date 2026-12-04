import { DestroyRef, inject, Signal, signal } from '@angular/core';

export interface ChosenPhoto {
  readonly photo: Blob;
  readonly url: string;
}

export interface PhotoChoice {
  readonly preparing: Signal<boolean>;
  choose(event: Event): Promise<ChosenPhoto | null>;
  release(): void;
}

export function photoChoice(prepare: (file: File) => Promise<Blob>): PhotoChoice {
  const preparing = signal(false);
  let url: string | null = null;

  const release = () => {
    if (url) {
      URL.revokeObjectURL(url);
      url = null;
    }
  };
  inject(DestroyRef).onDestroy(release);

  return {
    preparing: preparing.asReadonly(),
    release,
    async choose(event) {
      const field = event.target as HTMLInputElement;
      const file = field.files?.[0];
      field.value = '';
      if (!file) {
        return null;
      }
      preparing.set(true);
      try {
        const photo = await prepare(file);
        release();
        url = URL.createObjectURL(photo);
        return { photo, url };
      } finally {
        preparing.set(false);
      }
    },
  };
}
