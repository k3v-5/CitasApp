import { Component, EventEmitter, OnInit, Output } from "@angular/core";
import { Router } from "@angular/router";
import { AccountService } from "../_services/account.service";
import { ToastrService } from "ngx-toastr";
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ValidatorFn,
  Validators,
} from "@angular/forms";

@Component({
  selector: "app-register",
  templateUrl: "./register.component.html",
  styleUrls: ["./register.component.css"],
})
export class RegisterComponent implements OnInit {
  @Output() cancelRegister = new EventEmitter<boolean>();
  registerForm: FormGroup = new FormGroup({});
  maxDate: Date = new Date();
  validationErrors: string[] | undefined;

  constructor(
    private accountService: AccountService,
    private toastr: ToastrService,
    private fb: FormBuilder,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.maxDate.setFullYear(this.maxDate.getFullYear() - 18);
  }

  initializeForm() {
    this.registerForm = this.fb.group({
      gender: ["female"],
      username: ["", Validators.required],
      knownAs: ["", Validators.required],
      dateOfBirth: ["", Validators.required],
      city: ["", Validators.required],
      country: ["", Validators.required],
      password: [
        "",
        [Validators.required, Validators.minLength(8), Validators.maxLength(128)],
      ],
      confirmPassword: [
        "",
        [Validators.required, this.matchValues("password")],
      ],
    });

    this.registerForm.controls["password"].valueChanges.subscribe({
      next: () =>
        this.registerForm.controls["confirmPassword"].updateValueAndValidity(),
    });
  }

  matchValues(matchTo: string): ValidatorFn {
    return (control: AbstractControl) => {
      return control.value === control.parent?.get(matchTo)?.value
        ? null
        : { notMatching: true };
    };
  }

  register(): void {
    const dob = this.getDateOnly(
      this.registerForm.controls["dateOfBirth"].value
    );
    const values = { ...this.registerForm.value, dateOfBirth: dob };
    this.validationErrors = undefined;

    this.accountService.register(values).subscribe({
      next: () => {
        this.toastr.success("Registro exitoso");
        this.router.navigateByUrl("/members");
      },
      error: (error) => {
        if (Array.isArray(error)) {
          this.validationErrors = error;
        }
      },
    });
  }

  cancel(): void {
    this.cancelRegister.emit(false);
  }

  private getDateOnly(dob: string | Date | undefined): string | undefined {
    if (!dob) return undefined;
    if (typeof dob === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dob)) {
      return dob;
    }
    const theDob = new Date(dob);
    const year = theDob.getFullYear();
    const month = String(theDob.getMonth() + 1).padStart(2, "0");
    const day = String(theDob.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
}
