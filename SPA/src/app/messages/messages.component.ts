import { Component, OnInit } from "@angular/core";
import { Message } from "../_models/message";
import { Pagination } from "../_models/pagination";
import { MessageService } from "../_services/message.service";

@Component({
  selector: "app-messages",
  templateUrl: "./messages.component.html",
  styleUrls: ["./messages.component.css"],
})
export class MessagesComponent implements OnInit {
  messages?: Message[];
  pagination?: Pagination;
  container: "Unread" | "Inbox" | "Outbox" = "Unread";
  pageNumber = 1;
  pageSize = 5;
  loading = false;

  constructor(private messageService: MessageService) {}

  ngOnInit(): void {
    this.loadMessages();
  }

  setContainer(container: "Unread" | "Inbox" | "Outbox") {
    if (this.container === container) return;
    this.container = container;
    this.pageNumber = 1;
    this.loadMessages();
  }

  loadMessages() {
    this.loading = true;
    this.messageService
      .getMessages(this.pageNumber, this.pageSize, this.container)
      .subscribe({
        next: (response) => {
          this.messages = response.result;
          this.pagination = response.pagination;
          this.loading = false;
        },
        error: () => {
          this.loading = false;
        },
      });
  }

  deleteMessage(id: number) {
    this.messageService.deleteMessage(id).subscribe({
      next: () => {
        if (!this.messages) return;
        const index = this.messages.findIndex((m) => m.id === id);
        if (index !== -1) {
          this.messages.splice(index, 1);
        }
      },
    });
  }

  pageChanged(event: { page: number }) {
    if (this.pageNumber !== event.page) {
      this.pageNumber = event.page;
      this.loadMessages();
    }
  }
}
