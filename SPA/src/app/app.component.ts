import { Component, OnInit } from "@angular/core";
import { NavigationEnd, Router } from "@angular/router";
import { filter } from "rxjs";
import { AccountService } from "./_services/account.service";
import { User } from "./_models/user";

@Component({
  selector: "app-root",
  templateUrl: "./app.component.html",
  styleUrls: ["./app.component.css"],
})
export class AppComponent implements OnInit {
  title = "Citas App";
  isHomeRoute = true;

  constructor(
    public accountService: AccountService,
    private router: Router
  ) {
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe((event) => {
        const nav = event as NavigationEnd;
        const url = nav.urlAfterRedirects.split("?")[0];
        this.isHomeRoute = url === "/" || url === "";
      });
  }

  ngOnInit(): void {
    this.setCurrentUser();
  }

  setCurrentUser(): void {
    const userString = localStorage.getItem("user");
    if (!userString) return;
    try {
      const user: User = JSON.parse(userString);
      this.accountService.setCurrentUser(user);
    } catch {
      localStorage.removeItem("user");
    }
  }
}
