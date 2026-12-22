import { CommonModule } from "@angular/common";
import { Component, OnInit, ViewChild } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { TabDirective, TabsModule, TabsetComponent } from "ngx-bootstrap/tabs";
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
    TabsModule,
    GalleryModule,
    TimeagoModule,
    MemberMessagesComponent,
  ],
})
export class MemberDetailComponent implements OnInit {
  @ViewChild("memberTabs", { static: true }) memberTabs?: TabsetComponent;
  member: Member = {} as Member;
  images: GalleryItem[] = [];
  activeTab?: TabDirective;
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
      },
    });

    this.route.queryParams.subscribe({
      next: (params) => {
        params["tab"] && this.selectTab(params["tab"]);
      },
    });
  }

  addLike(member: Member) {
    this.membersService.addLike(member.userName).subscribe({
      next: () => this.toastr.success("Te gusta " + member.knownAs),
    });
  }

  onTabActivated(data: TabDirective) {
    this.activeTab = data;
    if (this.activeTab.heading === "Mensajes") {
      this.loadMessages();
    }
  }

  loadMessages() {
    if (this.member?.userName) {
      this.messageService.getMessageThread(this.member.userName).subscribe({
        next: (messages) => (this.messages = messages),
      });
    }
  }

  selectTab(heading: string) {
    const tab = this.memberTabs?.tabs.find((x) => x.heading === heading);
    if (tab) {
      tab.active = true;
    }
  }

  getImages() {
    if (!this.member?.photos) return;
    for (const photo of this.member.photos) {
      this.images.push(new ImageItem({ src: photo.url, thumb: photo.url }));
    }
  }
}
