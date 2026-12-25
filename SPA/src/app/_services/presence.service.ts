import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Router } from "@angular/router";
import { HubConnection, HubConnectionBuilder } from "@microsoft/signalr";
import { ToastrService } from "ngx-toastr";
import { BehaviorSubject, take } from "rxjs";
import { environment } from "src/environments/environment";
import { User } from "../_models/user";

@Injectable({
  providedIn: "root",
})
export class PresenceService {
  hubUrl = environment.hubUrl;
  apiUrl = environment.apiUrl;
  private hubConnection?: HubConnection;

  private onlineUsersSource = new BehaviorSubject<string[]>([]);
  onlineUsers$ = this.onlineUsersSource.asObservable();

  private unreadCountSource = new BehaviorSubject<number>(0);
  unreadCount$ = this.unreadCountSource.asObservable();

  constructor(
    private http: HttpClient,
    private toastr: ToastrService,
    private router: Router
  ) {}

  createHubConnection(user: User) {
    this.stopHubConnection();
    this.refreshUnreadCount();

    this.hubConnection = new HubConnectionBuilder()
      .withUrl(this.hubUrl + "presence", {
        accessTokenFactory: () => user.token,
      })
      .withAutomaticReconnect()
      .build();

    this.hubConnection.start().catch(() => {
      // Silently tolerate offline dev API or reconnect automatically
    });

    this.hubConnection.on("UserIsOnline", (username: string) => {
      this.onlineUsers$.pipe(take(1)).subscribe({
        next: (users) => {
          const normalized = username.toLowerCase();
          if (!users.includes(normalized)) {
            this.onlineUsersSource.next([...users, normalized]);
          }
        },
      });
    });

    this.hubConnection.on("UserIsOffline", (username: string) => {
      this.onlineUsers$.pipe(take(1)).subscribe({
        next: (users) => {
          const normalized = username.toLowerCase();
          this.onlineUsersSource.next(users.filter((u) => u !== normalized));
        },
      });
    });

    this.hubConnection.on("GetOnlineUsers", (usernames: string[]) => {
      this.onlineUsersSource.next(usernames.map((u) => u.toLowerCase()));
    });

    this.hubConnection.on(
      "NewMessageReceived",
      (payload: { username: string; knownAs: string; content: string }) => {
        this.unreadCountSource.next(this.unreadCountSource.value + 1);
        this.toastr
          .info(
            payload.content.length > 70
              ? payload.content.slice(0, 70) + "…"
              : payload.content,
            `Mensaje de ${payload.knownAs || payload.username}`
          )
          .onTap.pipe(take(1))
          .subscribe({
            next: () =>
              this.router.navigate(["/members", payload.username], {
                queryParams: { tab: "Mensajes" },
              }),
          });
      }
    );
  }

  stopHubConnection() {
    if (this.hubConnection) {
      this.hubConnection.stop().catch(() => {});
      this.hubConnection = undefined;
    }
    this.onlineUsersSource.next([]);
    this.unreadCountSource.next(0);
  }

  refreshUnreadCount() {
    this.http.get<{ count: number }>(this.apiUrl + "messages/unread-count").subscribe({
      next: (res) => this.unreadCountSource.next(res?.count ?? 0),
      error: () => {},
    });
  }

  isUserOnline(username: string): boolean {
    return this.onlineUsersSource.value.includes(username.toLowerCase());
  }
}
