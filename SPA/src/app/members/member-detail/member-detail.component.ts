import { CommonModule } from "@angular/common";
import { Component, OnInit } from "@angular/core";
import { ActivatedRoute, RouterModule } from "@angular/router";
import { Member } from "src/app/_models/member";
import { MembersService } from "src/app/_services/members.service";
import { GalleryItem, GalleryModule, ImageItem } from "ng-gallery";
import { TimeagoModule } from "ngx-timeago";
import { MemberMessagesComponent } from "../member-messages/member-messages.component";
import { MessageService } from "src/app/_services/message.service";
import { Message } from "src/app/_models/message";
import { ToastrService } from "ngx-toastr";

@Component({
  selector: "app-member-detail",
  standalone: true,
  templateUrl: "./member-detail.component.html",
  styleUrls: ["./member-detail.component.css"],
  imports: [
    CommonModule,
    RouterModule,
    GalleryModule,
    TimeagoModule,
    MemberMessagesComponent,
  ],
})
export class MemberDetailComponent implements OnInit {
  member: Member = {} as Member;
  images: GalleryItem[] = [];
  activeTab: "Acerca" | "Intereses" | "Fotografías" | "Mensajes" = "Acerca";
  messages: Message[] = [];

  constructor(
    private membersService: MembersService,
    private route: ActivatedRoute,
    private messageService: MessageService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.route.data.subscribe({
      next: (data) => {
        this.member = data["member"];
        this.images = [];
        this.getImages();
        if (this.activeTab === "Mensajes") {
          this.loadMessages();
        }
      },
    });

    this.route.queryParams.subscribe({
      next: (params) => {
        if (params["tab"]) {
          this.selectTab(params["tab"]);
        }
      },
    });
  }

  addLike(member: Member) {
    this.membersService.addLike(member.userName).subscribe({
      next: () => this.toastr.success("Te gusta " + member.knownAs),
    });
  }

  selectTab(tab: string) {
    const normalized = tab.toLowerCase();
    if (normalized.includes("mensaje")) {
      this.activeTab = "Mensajes";
      this.loadMessages();
    } else if (normalized.includes("interes")) {
      this.activeTab = "Intereses";
    } else if (normalized.includes("foto")) {
      this.activeTab = "Fotografías";
    } else {
      this.activeTab = "Acerca";
    }
  }

  loadMessages() {
    if (this.member?.userName) {
      this.messageService.getMessageThread(this.member.userName).subscribe({
        next: (messages) => (this.messages = messages),
      });
    }
  }

  getImages() {
    if (!this.member?.photos) return;
    for (const photo of this.member.photos) {
      this.images.push(new ImageItem({ src: photo.url, thumb: photo.url }));
    }
  }
}
