import { CommonModule } from "@angular/common";
import { Component, OnDestroy, OnInit } from "@angular/core";
import { ActivatedRoute, RouterModule } from "@angular/router";
import { take } from "rxjs";
import { Member } from "src/app/_models/member";
import { User } from "src/app/_models/user";
import { MembersService } from "src/app/_services/members.service";
import { AccountService } from "src/app/_services/account.service";
import { PresenceService } from "src/app/_services/presence.service";
import { GalleryItem, GalleryModule, ImageItem } from "ng-gallery";
import { TimeagoModule } from "ngx-timeago";
import { MemberMessagesComponent } from "../member-messages/member-messages.component";
import { MessageService } from "src/app/_services/message.service";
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
export class MemberDetailComponent implements OnInit, OnDestroy {
  member: Member = {} as Member;
  user?: User;
  images: GalleryItem[] = [];
  interestTags: string[] = [];
  activeTab: "Acerca" | "Intereses" | "Fotografías" | "Mensajes" = "Acerca";
  private connectedOtherUser?: string;

  constructor(
    public membersService: MembersService,
    public presenceService: PresenceService,
    private accountService: AccountService,
    private route: ActivatedRoute,
    public messageService: MessageService,
    private toastr: ToastrService
  ) {
    this.accountService.currentUser$.pipe(take(1)).subscribe({
      next: (user) => {
        if (user) this.user = user;
      },
    });
  }

  ngOnInit(): void {
    this.route.data.subscribe({
      next: (data) => {
        this.member = data["member"];
        this.images = [];
        this.getImages();
        this.interestTags = this.parseInterests(this.member?.interests);
        if (this.activeTab === "Mensajes") {
          this.connectMessageHub();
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

  ngOnDestroy(): void {
    this.messageService.stopHubConnection();
  }

  get isOwnProfile(): boolean {
    return (
      !!this.user?.username &&
      !!this.member?.userName &&
      this.user.username.toLowerCase() === this.member.userName.toLowerCase()
    );
  }

  get isLiked(): boolean {
    return this.member?.userName
      ? this.membersService.isLiked(this.member.userName)
      : false;
  }

  get isOnline(): boolean {
    return this.member?.userName
      ? this.presenceService.isUserOnline(this.member.userName)
      : false;
  }

  toggleLike(member: Member) {
    if (this.membersService.isLiked(member.userName)) {
      this.membersService.removeLike(member.userName).subscribe({
        next: () => this.toastr.info(`Quitaste a ${member.knownAs} de tus likes`),
      });
    } else {
      this.membersService.addLike(member.userName).subscribe({
        next: (res) => {
          if (res?.isMatch) {
            this.toastr.success(
              `¡A ${member.knownAs} también le gustas! Ya pueden conversar.`,
              "¡Es un match!"
            );
          } else {
            this.toastr.success("Te gusta " + member.knownAs);
          }
        },
      });
    }
  }

  selectTab(tab: string) {
    const normalized = tab.toLowerCase();
    if (normalized.includes("mensaje") && !this.isOwnProfile) {
      this.activeTab = "Mensajes";
      this.connectMessageHub();
    } else {
      this.connectedOtherUser = undefined;
      this.messageService.stopHubConnection();
      if (normalized.includes("interes")) {
        this.activeTab = "Intereses";
      } else if (normalized.includes("foto")) {
        this.activeTab = "Fotografías";
      } else {
        this.activeTab = "Acerca";
      }
    }
  }

  private connectMessageHub() {
    if (!this.user || !this.member?.userName || this.isOwnProfile) return;
    const target = this.member.userName.toLowerCase();
    if (this.connectedOtherUser === target) return;
    this.connectedOtherUser = target;
    this.messageService.createHubConnection(this.user, this.member.userName);
  }

  private parseInterests(raw?: string): string[] {
    if (!raw) return [];
    return raw
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
  }

  getImages() {
    if (!this.member?.photos) return;
    for (const photo of this.member.photos) {
      this.images.push(new ImageItem({ src: photo.url, thumb: photo.url }));
    }
  }
}
