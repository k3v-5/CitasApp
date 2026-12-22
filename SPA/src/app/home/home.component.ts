import { Component, OnInit } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { AccountService } from "../_services/account.service";

@Component({
  selector: "app-home",
  templateUrl: "./home.component.html",
  styleUrls: ["./home.component.css"],
})
export class HomeComponent implements OnInit {
  authMode: "login" | "register" = "register";
  loginModel = { username: "", password: "" };

  constructor(
    public accountService: AccountService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      if (params["modo"] === "login") {
        this.authMode = "login";
      } else if (params["modo"] === "registro") {
        this.authMode = "register";
      }
    });
  }

  setMode(mode: "login" | "register"): void {
    this.authMode = mode;
  }

  login(): void {
    if (!this.loginModel.username.trim() || !this.loginModel.password) return;
    this.accountService.login(this.loginModel).subscribe({
      next: () => {
        this.loginModel = { username: "", password: "" };
        this.router.navigateByUrl("/members");
      },
    });
  }

  cancelRegisterMode(_event: boolean): void {
    this.authMode = "login";
  }
}
