import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { LucideBan, LucideImagePlus, LucidePipette, LucideX } from '@lucide/angular';
import { ColorPicker } from '../../shared/color-picker/color-picker';
import { prefersDarkText } from '../../shared/color-contrast';
import { Institution } from '../../payment-methods/institution';
import { InstitutionsApi, MAX_ICON_BYTES } from '../../payment-methods/institutions-api';
import { uniqueId } from '../../shared/unique-id';
import { textValue } from '../../shared/input-value';
import { formSubmission, MAX_TEXT_LENGTH } from '../../shared/form-submission';

const ACCEPTED_ICON_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

export const INSTITUTION_COLORS: readonly string[] = [
  '#820AD1',
  '#005CA9',
  '#EC7000',
  '#CC092F',
  '#00A868',
  '#FFC800',
  '#1F1F24',
];

type Field = 'name' | 'icon';

@Component({
  selector: 'app-institution-form',
  imports: [ColorPicker, LucideBan, LucideImagePlus, LucidePipette, LucideX],
  templateUrl: './institution-form.html',
  styleUrl: './institution-form.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstitutionForm {
  protected readonly textValue = textValue;
  private readonly api = inject(InstitutionsApi);
  private readonly destroyRef = inject(DestroyRef);

  readonly institution = input<Institution | null>(null);
  readonly saved = output<void>();

  protected readonly id = uniqueId('instituicao');
  protected readonly maxTextLength = MAX_TEXT_LENGTH;
  protected readonly presetColors = INSTITUTION_COLORS;
  protected readonly defaultCustomColor = '#7C3AED';
  protected readonly acceptedIconTypes = ACCEPTED_ICON_TYPES.join(',');

  protected readonly editing = computed(() => this.institution() !== null);
  protected readonly name = linkedSignal(() => this.institution()?.name ?? '');
  protected readonly color = linkedSignal<string | null>(() => {
    const institution = this.institution();
    return institution ? institution.color : INSTITUTION_COLORS[0];
  });
  protected readonly icon = signal<File | null>(null);
  protected readonly iconPreview = signal<string | null>(null);
  protected readonly shownIcon = computed(
    () => this.iconPreview() ?? this.institution()?.iconUrl ?? null,
  );
  protected readonly iconRejected = signal<string | null>(null);
  protected readonly submission = formSubmission();
  protected readonly pickerOpen = signal(false);

  protected readonly customColor = computed(() => {
    const color = this.color();
    return color && !INSTITUTION_COLORS.includes(color) ? color : null;
  });
  protected readonly darkText = computed(() => {
    const color = this.color();
    return color !== null && prefersDarkText(color);
  });
  protected readonly initial = computed(() => this.name().trim().charAt(0).toUpperCase() || '?');

  protected readonly errors = computed<Record<Field, string | null>>(() => ({
    name: this.name().trim() ? null : 'Informe o nome da instituição.',
    icon: this.iconRejected(),
  }));

  constructor() {
    this.destroyRef.onDestroy(() => this.revokePreview());
  }

  protected errorFor(field: Field): string | null {
    return field === 'icon' || this.submission.submitted() ? this.errors()[field] : null;
  }

  protected togglePicker(): void {
    const opening = !this.pickerOpen();
    this.pickerOpen.set(opening);
    if (opening && this.color() === null) {
      this.color.set(this.defaultCustomColor);
    }
  }

  protected pickIcon(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    input.value = '';
    if (!file) {
      return;
    }
    if (!ACCEPTED_ICON_TYPES.includes(file.type)) {
      this.iconRejected.set('Use uma imagem PNG, JPG, WEBP ou GIF.');
      return;
    }
    if (file.size > MAX_ICON_BYTES) {
      this.iconRejected.set('A imagem precisa ter até 1 MB.');
      return;
    }
    this.iconRejected.set(null);
    this.revokePreview();
    this.icon.set(file);
    this.iconPreview.set(URL.createObjectURL(file));
  }

  protected removeIcon(): void {
    this.revokePreview();
    this.icon.set(null);
    this.iconPreview.set(null);
    this.iconRejected.set(null);
  }

  protected save(event: Event): void {
    this.submission.start(event);
    if (this.errors().name) {
      this.submission.focusFirstError();
      return;
    }
    const changes = { name: this.name().trim(), color: this.color(), icon: this.icon() };
    const editing = this.institution();
    this.submission.send(
      editing ? this.api.update(editing, changes) : this.api.create(changes),
      () => this.saved.emit(),
    );
  }

  private revokePreview(): void {
    const preview = this.iconPreview();
    if (preview) {
      URL.revokeObjectURL(preview);
    }
  }
}
