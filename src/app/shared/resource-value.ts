import { linkedSignal, Resource, Signal } from '@angular/core';

export function valueOr<T, F>(resource: Resource<T | undefined>, fallback: F): T | F {
  return resource.hasValue() ? (resource.value() as T) : fallback;
}

export function lastLoadedValue<T>(resource: Resource<T | undefined>): Signal<T | undefined> {
  return linkedSignal<T | undefined, T | undefined>({
    source: () => valueOr(resource, undefined),
    computation: (value, previous) => value ?? previous?.value,
  }).asReadonly();
}
