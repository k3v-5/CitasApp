import { ComponentFixture, TestBed } from "@angular/core/testing";
import { HttpClientTestingModule } from "@angular/common/http/testing";
import { RouterTestingModule } from "@angular/router/testing";
import { ReactiveFormsModule } from "@angular/forms";
import { ToastrModule } from "ngx-toastr";
import { RegisterComponent } from "./register.component";
import { TextInputComponent } from "../_forms/text-input/text-input.component";
import { DatePickerComponent } from "../_forms/date-picker/date-picker.component";

describe("RegisterComponent", () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        HttpClientTestingModule,
        RouterTestingModule,
        ReactiveFormsModule,
        ToastrModule.forRoot(),
      ],
      declarations: [RegisterComponent, TextInputComponent, DatePickerComponent],
    });
    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create and enforce minimum 8-char password", () => {
    expect(component).toBeTruthy();
    component.registerForm.controls["password"].setValue("short");
    expect(component.registerForm.controls["password"].invalid).toBeTrue();
    component.registerForm.controls["password"].setValue("SecurePass1");
    expect(component.registerForm.controls["password"].valid).toBeTrue();
  });
});
