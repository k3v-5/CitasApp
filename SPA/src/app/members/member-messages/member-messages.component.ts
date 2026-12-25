import { CommonModule } from "@angular/common";
import {
  AfterViewChecked,
  Component,
  ElementRef,
  Input,
  ViewChild,
} from "@angular/core";
import { FormsModule, NgForm } from "@angular/forms";
import { TimeagoModule } from "ngx-timeago";
import { ToastrService } from "ngx-toastr";
import { MessageService } from "src/app/_services/message.service";

@Component({
  selector: "app-member-messages",
  standalone: true,
  templateUrl: "./member-messages.component.html",
  styleUrls: ["./member-messages.component.css"],
  imports: [CommonModule, TimeagoModule, FormsModule],
})
export class MemberMessagesComponent implements AfterViewChecked {
  @ViewChild("messageForm") messageForm?: NgForm;
  @ViewChild("scrollBox") scrollBox?: ElementRef<HTMLDivElement>;
  @Input() username?: string;
  messageContent = "";
  sending = false;
  private lastCount = 0;

  constructor(
    public messageService: MessageService,
    private toastr: ToastrService
  ) {}

  ngAfterViewChecked(): void {
    const el = this.scrollBox?.nativeElement;
    if (!el) return;
    const count = el.querySelectorAll(".chat-row").length;
    if (count !== this.lastCount) {
      this.lastCount = count;
      el.scrollTop = el.scrollHeight;
    }
  }

  async sendMessage(): Promise<void> {
    if (!this.username || !this.messageContent?.trim() || this.sending) return;
    this.sending = true;
    try {
      await this.messageService.sendMessage(
        this.username,
        this.messageContent.trim()
      );
      this.messageForm?.reset();
      this.messageContent = "";
    } catch {
      this.toastr.error("No se pudo enviar el mensaje. Intenta de nuevo.");
    } finally {
      this.sending = false;
    }
  }
}
