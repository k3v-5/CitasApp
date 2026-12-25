import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { HubConnection, HubConnectionBuilder } from "@microsoft/signalr";
import { BehaviorSubject, Observable, take } from "rxjs";
import { environment } from "src/environments/environment";
import { getPaginatedResult, getPaginationHeaders } from "./paginationHelper";
import { Message } from "../_models/message";
import { PaginatedResult } from "../_models/pagination";
import { User } from "../_models/user";
import { PresenceService } from "./presence.service";

@Injectable({
  providedIn: "root",
})
export class MessageService {
  baseUrl = environment.apiUrl;
  hubUrl = environment.hubUrl;
  private hubConnection?: HubConnection;

  private messageThreadSource = new BehaviorSubject<Message[]>([]);
  messageThread$ = this.messageThreadSource.asObservable();

  constructor(
    private http: HttpClient,
    private presenceService: PresenceService
  ) {}

  createHubConnection(user: User, otherUsername: string) {
    this.stopHubConnection();
    this.hubConnection = new HubConnectionBuilder()
      .withUrl(`${this.hubUrl}message?user=${encodeURIComponent(otherUsername)}`, {
        accessTokenFactory: () => user.token,
      })
      .withAutomaticReconnect()
      .build();

    this.hubConnection
      .start()
      .then(() => {
        this.presenceService.refreshUnreadCount();
      })
      .catch(() => {
        // Fallback: load over HTTP
        this.getMessageThread(otherUsername).subscribe({
          next: (msgs) => {
            this.messageThreadSource.next(msgs);
            this.presenceService.refreshUnreadCount();
          },
        });
      });

    this.hubConnection.on("ReceiveMessageThread", (messages: Message[]) => {
      this.messageThreadSource.next(messages);
      this.presenceService.refreshUnreadCount();
    });

    this.hubConnection.on("NewMessage", (message: Message) => {
      this.messageThread$.pipe(take(1)).subscribe({
        next: (messages) => {
          this.messageThreadSource.next([...messages, message]);
        },
      });
    });

    this.hubConnection.on("MessagesMarkedRead", (readAt: string) => {
      this.messageThread$.pipe(take(1)).subscribe({
        next: (messages) => {
          const updated = messages.map((m) =>
            !m.dateRead && m.recipientUsername.toLowerCase() === otherUsername.toLowerCase()
              ? { ...m, dateRead: readAt as unknown as Date }
              : m
          );
          this.messageThreadSource.next(updated);
        },
      });
    });
  }

  stopHubConnection() {
    if (this.hubConnection) {
      this.hubConnection.stop().catch(() => {});
      this.hubConnection = undefined;
    }
    this.messageThreadSource.next([]);
  }

  getMessages(
    pageNumber: number,
    pageSize: number,
    container: string
  ): Observable<PaginatedResult<Message[]>> {
    let params = getPaginationHeaders(pageNumber, pageSize);
    params = params.append("Container", container);
    return getPaginatedResult<Message[]>(
      this.baseUrl + "messages",
      params,
      this.http
    );
  }

  getMessageThread(username: string): Observable<Message[]> {
    return this.http.get<Message[]>(
      this.baseUrl + "messages/thread/" + username
    );
  }

  async sendMessage(username: string, content: string): Promise<void> {
    if (this.hubConnection && this.hubConnection.state === "Connected") {
      await this.hubConnection.invoke("SendMessage", {
        recipientUsername: username,
        content,
      });
      return;
    }

    await new Promise<void>((resolve, reject) => {
      this.http
        .post<Message>(this.baseUrl + "messages", {
          recipientUsername: username,
          content,
        })
        .subscribe({
          next: (msg) => {
            this.messageThreadSource.next([
              ...this.messageThreadSource.value,
              msg,
            ]);
            resolve();
          },
          error: (err) => reject(err),
        });
    });
  }

  deleteMessage(id: number): Observable<Object> {
    return this.http.delete(this.baseUrl + "messages/" + id);
  }
}
