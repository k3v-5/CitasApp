import { Component, Input } from "@angular/core";
import { Member } from "src/app/_models/member";
import { MembersService } from "src/app/_services/members.service";
import { PresenceService } from "src/app/_services/presence.service";
import { ToastrService } from "ngx-toastr";

@Component({
  selector: "app-member-card",
  templateUrl: "./member-card.component.html",
  styleUrls: ["./member-card.component.css"],
})
export class MemberCardComponent {
  @Input() member: Member | undefined;

  constructor(
    public membersService: MembersService,
    public presenceService: PresenceService,
    private toastr: ToastrService
  ) {}

  get isLiked(): boolean {
    return this.member ? this.membersService.isLiked(this.member.userName) : false;
  }

  get isOnline(): boolean {
    return this.member
      ? this.presenceService.isUserOnline(this.member.userName)
      : false;
  }

  toggleLike(member: Member) {
    if (this.membersService.isLiked(member.userName)) {
      this.membersService.removeLike(member.userName).subscribe({
        next: () => this.toastr.info("Quitaste a " + member.knownAs + " de tus likes"),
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
}
