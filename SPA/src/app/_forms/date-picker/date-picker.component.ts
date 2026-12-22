import { Component, Input, Self } from "@angular/core";
import { ControlValueAccessor, FormControl, NgControl } from "@angular/forms";

@Component({
  selector: "app-date-picker",
  templateUrl: "./date-picker.component.html",
  styleUrls: ["./date-picker.component.css"],
})
export class DatePickerComponent implements ControlValueAccessor {
  @Input() label = "";
  @Input() maxDate: Date | undefined;

  constructor(@Self() public ngControl: NgControl) {
    this.ngControl.valueAccessor = this;
  }

  get maxDateIso(): string | null {
    if (!this.maxDate) return null;
    const y = this.maxDate.getFullYear();
    const m = String(this.maxDate.getMonth() + 1).padStart(2, "0");
    const d = String(this.maxDate.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  writeValue(_obj: any): void {}

  registerOnChange(_fn: any): void {}

  registerOnTouched(_fn: any): void {}

  get control(): FormControl {
    return this.ngControl.control as FormControl;
  }
}
