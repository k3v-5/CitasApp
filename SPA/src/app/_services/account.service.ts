import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { BehaviorSubject, map } from "rxjs";
import { User } from "../_models/user";
import { environment } from "src/environments/environment";
import { PresenceService } from "./presence.service";

@Injectable({
  providedIn: "root",
})
export class AccountService {
  baseUrl = environment.apiUrl;
  private currentUserSource = new BehaviorSubject<User | null>(null);
  currentUser$ = this.currentUserSource.asObservable();

  constructor(
    private http: HttpClient,
    private presenceService: PresenceService
  ) {}

  login(model: { username: string; password: string }) {
    return this.http.post<User>(this.baseUrl + "account/login", model).pipe(
      map((user: User) => {
        if (user) {
          this.setCurrentUser(user);
        }
      })
    );
  }

  register(model: Record<string, unknown>) {
    return this.http.post<User>(this.baseUrl + "account/register", model).pipe(
      map((user: User) => {
        if (user) {
          this.setCurrentUser(user);
        }
      })
    );
  }

  changePassword(currentPassword: string, newPassword: string) {
    return this.http.post<void>(this.baseUrl + "account/change-password", {
      currentPassword,
      newPassword,
    });
  }

  deleteAccount() {
    return this.http.delete<void>(this.baseUrl + "account").pipe(
      map(() => {
        this.logout();
      })
    );
  }

  setCurrentUser(user: User) {
    if (!user?.token || this.isTokenExpired(user.token)) {
      this.logout();
      return;
    }
    localStorage.setItem("user", JSON.stringify(user));
    this.currentUserSource.next(user);
    this.presenceService.createHubConnection(user);
  }

  logout() {
    localStorage.removeItem("user");
    this.currentUserSource.next(null);
    this.presenceService.stopHubConnection();
  }

  isTokenExpired(token: string): boolean {
    try {
      const parts = token.split(".");
      if (parts.length !== 3) return true;
      const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
      const payload = JSON.parse(atob(padded));
      if (!payload?.exp) return false;
      return Date.now() >= payload.exp * 1000;
    } catch {
      return true;
    }
  }
}
