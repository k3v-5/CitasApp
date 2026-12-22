import { CommonModule } from "@angular/common";
import { Message } from "src/app/_models/message";
import { TimeagoModule } from "ngx-timeago";
import { Component, Input, OnInit, ViewChild } from "@angular/core";
import { FormsModule, NgForm } from "@angular/forms";
import { MessageService } from "src/app/_services/message.service";

@Component({
  selector: "app-member-messages",
  standalone: true,
  templateUrl: "./member-messages.component.html",
  styleUrls: ["./member-messages.component.css"],
  imports: [CommonModule, TimeagoModule, FormsModule],
})
export class MemberMessagesComponent implements OnInit {
  @ViewChild("messageForm") messageForm?: NgForm;
  @Input() username?: string;
  @Input() messages: Message[] = [];
  messageContent = "";

  constructor(private messageService: MessageService) {}

  ngOnInit(): void {}

  sendMessage(): void {
    if (!this.username || !this.messageContent?.trim()) return;
    this.messageService
      .sendMessage(this.username, this.messageContent.trim())
      .subscribe({
        next: (message) => {
          this.messages.push(message);
          this.messageForm?.reset();
        },
      });
  }
}
