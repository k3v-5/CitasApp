import { Injectable } from "@angular/core";
import { NgxSpinnerService } from "ngx-spinner";

@Injectable({
  providedIn: "root",
})
export class SpinnerService {
  spinnerRequestCount = 0;

  constructor(private spinnerService: NgxSpinnerService) {}

  spin() {
    this.spinnerRequestCount++;
    this.spinnerService.show(undefined, {
      type: "square-jelly-box",
      bdColor: "rgba(7, 9, 20, 0.72)",
      color: "#00E5FF",
      size: "medium",
    });
  }

  idle() {
    this.spinnerRequestCount--;
    if (this.spinnerRequestCount <= 0) {
      this.spinnerRequestCount = 0;
      this.spinnerService.hide();
    }
  }
}
