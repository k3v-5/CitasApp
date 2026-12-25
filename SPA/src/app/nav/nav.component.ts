import { Component, ElementRef, HostListener } from "@angular/core";
import { AccountService } from "../_services/account.service";
import { PresenceService } from "../_services/presence.service";
import { Router } from "@angular/router";

@Component({
  selector: "app-nav",
  templateUrl: "./nav.component.html",
  styleUrls: ["./nav.component.css"],
})
export class NavComponent {
  model: { username: string; password: string } = { username: "", password: "" };
  menuOpen = false;
  loginModalOpen = false;

  constructor(
    public accountService: AccountService,
    public presenceService: PresenceService,
    private router: Router,
    private elRef: ElementRef
  ) {}

  @HostListener("document:click", ["$event"])
  onDocumentClick(event: Event): void {
    if (!this.elRef.nativeElement.contains(event.target)) {
      this.menuOpen = false;
    }
  }

  @HostListener("document:keydown.escape")
  onEscape(): void {
    this.menuOpen = false;
    this.loginModalOpen = false;
  }

  login(): void {
    if (!this.model.username?.trim() || !this.model.password) return;
    this.accountService.login(this.model).subscribe({
      next: () => {
        this.model = { username: "", password: "" };
        this.loginModalOpen = false;
        this.router.navigateByUrl("/members");
      },
    });
  }

  goToAuth(mode: "login" | "register"): void {
    this.loginModalOpen = false;
    if (mode === "login") {
      this.loginModalOpen = true;
    } else {
      this.router.navigate(["/"], { queryParams: { modo: "registro" } });
    }
  }

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  closeLoginModal(): void {
    this.loginModalOpen = false;
  }

  logout(): void {
    this.menuOpen = false;
    this.accountService.logout();
    this.router.navigateByUrl("/");
  }
}
