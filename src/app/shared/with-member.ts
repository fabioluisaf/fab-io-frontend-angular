export function withMember<T>(set: ReadonlySet<T>, member: T, present: boolean): ReadonlySet<T> {
  const next = new Set(set);
  if (present) {
    next.add(member);
  } else {
    next.delete(member);
  }
  return next;
}
