import { Component, ElementRef, HostListener } from "@angular/core";
import { AccountService } from "../_services/account.service";
import { Router } from "@angular/router";

@Component({
  selector: "app-nav",
  templateUrl: "./nav.component.html",
  styleUrls: ["./nav.component.css"],
})
export class NavComponent {
  model: { username: string; password: string } = { username: "", password: "" };
  menuOpen = false;
  mobileLoginOpen = false;

  constructor(
    public accountService: AccountService,
    private router: Router,
    private elRef: ElementRef
  ) {}

  @HostListener("document:click", ["$event"])
  onDocumentClick(event: Event): void {
    if (!this.elRef.nativeElement.contains(event.target)) {
      this.menuOpen = false;
    }
  }

  login(): void {
    if (!this.model.username?.trim() || !this.model.password) return;
    this.accountService.login(this.model).subscribe({
      next: () => {
        this.model = { username: "", password: "" };
        this.mobileLoginOpen = false;
        this.router.navigateByUrl("/members");
      },
    });
  }

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  toggleMobileLogin(): void {
    this.mobileLoginOpen = !this.mobileLoginOpen;
  }

  logout(): void {
    this.menuOpen = false;
    this.accountService.logout();
    this.router.navigateByUrl("/");
  }
}
