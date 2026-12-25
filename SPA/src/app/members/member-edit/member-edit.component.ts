import { Component, HostListener, OnInit, ViewChild } from "@angular/core";
import { NgForm } from "@angular/forms";
import { Router } from "@angular/router";
import { ToastrService } from "ngx-toastr";
import { take } from "rxjs";
import { Member } from "src/app/_models/member";
import { User } from "src/app/_models/user";
import { AccountService } from "src/app/_services/account.service";
import { MembersService } from "src/app/_services/members.service";

@Component({
  selector: "app-member-edit",
  templateUrl: "./member-edit.component.html",
  styleUrls: ["./member-edit.component.css"],
})
export class MemberEditComponent implements OnInit {
  @ViewChild("editForm") editForm: NgForm | undefined;
  @HostListener("window:beforeunload", ["$event"]) unloadNotification(
    $event: any
  ) {
    if (this.editForm?.dirty) {
      $event.returnValue = true;
    }
  }

  member: Member | undefined;
  user: User | null = null;
  activeTab: "perfil" | "fotos" | "seguridad" = "perfil";

  interestTags: string[] = [];
  newInterest = "";

  pwModel = { currentPassword: "", newPassword: "", confirmPassword: "" };
  deleteDialogOpen = false;

  constructor(
    private accountService: AccountService,
    private membersService: MembersService,
    private toastr: ToastrService,
    private router: Router
  ) {
    this.accountService.currentUser$.pipe(take(1)).subscribe({
      next: (user) => (this.user = user),
    });
  }

  ngOnInit(): void {
    this.loadMember();
  }

  loadMember(): void {
    if (!this.user) return;
    this.membersService.getMember(this.user.username).subscribe({
      next: (member) => {
        this.member = member;
        this.interestTags = (member.interests || "")
          .split(",")
          .map((t) => t.trim())
          .filter((t) => t.length > 0);
      },
    });
  }

  addInterest(): void {
    const tag = this.newInterest.trim();
    if (!tag || !this.member) return;
    if (!this.interestTags.some((t) => t.toLowerCase() === tag.toLowerCase())) {
      this.interestTags.push(tag);
      this.syncInterestsToForm();
    }
    this.newInterest = "";
  }

  removeInterest(tag: string): void {
    if (!this.member) return;
    this.interestTags = this.interestTags.filter((t) => t !== tag);
    this.syncInterestsToForm();
  }

  private syncInterestsToForm(): void {
    if (!this.member) return;
    this.member.interests = this.interestTags.join(", ");
    this.editForm?.control.markAsDirty();
  }

  updateMember() {
    if (!this.member) return;
    const payload = {
      introduction: this.member.introduction,
      lookingFor: this.member.lookingFor,
      interests: this.interestTags.join(", "),
      city: this.member.city,
      country: this.member.country,
    };
    this.membersService.updateMember(payload).subscribe({
      next: () => {
        if (this.member) {
          this.member.interests = payload.interests;
        }
        this.toastr.success("Se ha actualizado tu perfil");
        this.editForm?.reset(this.member);
      },
    });
  }

  changePassword(): void {
    if (this.pwModel.newPassword.length < 8) {
      this.toastr.error("La nueva contraseña debe tener al menos 8 caracteres");
      return;
    }
    if (this.pwModel.newPassword !== this.pwModel.confirmPassword) {
      this.toastr.error("Las contraseñas no coinciden");
      return;
    }
    this.accountService
      .changePassword(this.pwModel.currentPassword, this.pwModel.newPassword)
      .subscribe({
        next: () => {
          this.toastr.success("Contraseña actualizada correctamente");
          this.pwModel = {
            currentPassword: "",
            newPassword: "",
            confirmPassword: "",
          };
        },
      });
  }

  confirmDeleteAccount(): void {
    this.deleteDialogOpen = false;
    this.accountService.deleteAccount().subscribe({
      next: () => {
        this.toastr.info("Tu cuenta ha sido eliminada");
        this.router.navigateByUrl("/");
      },
    });
  }
}
