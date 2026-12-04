import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { photoChoice } from './photo-choice';

@Component({ template: '' })
class Host {
  readonly prepare = vi.fn((file: File) => Promise.resolve(new Blob([file.name])));
  readonly choice = photoChoice(this.prepare);
}

describe('photoChoice', () => {
  const { createObjectURL, revokeObjectURL } = URL;
  let created: number;
  let revoked: string[];

  beforeEach(() => {
    created = 0;
    revoked = [];
    URL.createObjectURL = vi.fn(() => `blob:${++created}`);
    URL.revokeObjectURL = vi.fn((url: string) => void revoked.push(url));
  });

  afterEach(() => {
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;
  });

  function fieldWith(...files: File[]): Event {
    const field = document.createElement('input');
    field.type = 'file';
    Object.defineProperty(field, 'files', { value: files });
    const event = new Event('change');
    Object.defineProperty(event, 'target', { value: field });
    return event;
  }

  it('should prepare the chosen file and give a preview address', async () => {
    const { choice, prepare } = TestBed.createComponent(Host).componentInstance;
    const event = fieldWith(new File(['x'], 'foto.jpg'));

    const pending = choice.choose(event);
    expect(choice.preparing()).toBe(true);
    const chosen = await pending;

    expect(prepare).toHaveBeenCalledOnce();
    expect(chosen?.url).toBe('blob:1');
    expect(choice.preparing()).toBe(false);
    expect((event.target as HTMLInputElement).value).toBe('');
  });

  it('should do nothing when no file was chosen', async () => {
    const { choice, prepare } = TestBed.createComponent(Host).componentInstance;

    expect(await choice.choose(fieldWith())).toBeNull();
    expect(prepare).not.toHaveBeenCalled();
  });

  it('should release the previous preview when another photo is chosen, on release and on destroy', async () => {
    const fixture = TestBed.createComponent(Host);
    const { choice } = fixture.componentInstance;

    await choice.choose(fieldWith(new File(['a'], 'a.jpg')));
    await choice.choose(fieldWith(new File(['b'], 'b.jpg')));
    expect(revoked).toEqual(['blob:1']);

    choice.release();
    expect(revoked).toEqual(['blob:1', 'blob:2']);

    await choice.choose(fieldWith(new File(['c'], 'c.jpg')));
    fixture.destroy();
    expect(revoked).toEqual(['blob:1', 'blob:2', 'blob:3']);
  });

  it('should keep the current preview and stop preparing when the file cannot be read', async () => {
    const { choice, prepare } = TestBed.createComponent(Host).componentInstance;
    await choice.choose(fieldWith(new File(['a'], 'a.jpg')));
    prepare.mockRejectedValueOnce(new Error());

    await expect(choice.choose(fieldWith(new File(['b'], 'b.txt')))).rejects.toThrow();

    expect(revoked).toEqual([]);
    expect(choice.preparing()).toBe(false);
  });
});
