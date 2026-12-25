import { Component, Input, OnInit } from "@angular/core";
import { Member } from "src/app/_models/member";
import { FileUploader } from "ng2-file-upload";
import { environment } from "src/environments/environment";
import { User } from "src/app/_models/user";
import { AccountService } from "src/app/_services/account.service";
import { take } from "rxjs";
import { MembersService } from "src/app/_services/members.service";
import { Photo } from "src/app/_models/photo";
import { ToastrService } from "ngx-toastr";

@Component({
  selector: "app-photo-editor",
  templateUrl: "./photo-editor.component.html",
  styleUrls: ["./photo-editor.component.css"],
})
export class PhotoEditorComponent implements OnInit {
  @Input() member: Member | undefined;
  uploader: FileUploader | undefined;
  hasBaseDropZoneOver = false;
  baseUrl = environment.apiUrl;
  user: User | undefined;
  pendingDeleteId: number | null = null;

  constructor(
    private accountService: AccountService,
    private membersService: MembersService,
    private toastr: ToastrService
  ) {
    this.accountService.currentUser$.pipe(take(1)).subscribe({
      next: (user) => {
        if (user) this.user = user;
      },
    });
  }

  ngOnInit(): void {
    this.initializeUploader();
  }

  fileOverBase(e: any) {
    this.hasBaseDropZoneOver = e;
  }

  setMainPhoto(photo: Photo) {
    this.membersService.setMainPhoto(photo.id).subscribe({
      next: () => {
        if (this.user && this.member) {
          this.user.photoUrl = photo.url;
          this.accountService.setCurrentUser(this.user);
          this.member.photoUrl = photo.url;
          this.member.photos.forEach((p) => {
            if (p.isMain) p.isMain = false;
            if (p.id === photo.id) p.isMain = true;
          });
          this.toastr.success("Foto principal actualizada");
        }
      },
    });
  }

  askDeletePhoto(photoId: number) {
    this.pendingDeleteId = photoId;
  }

  confirmDeletePhoto() {
    const id = this.pendingDeleteId;
    this.pendingDeleteId = null;
    if (id === null) return;

    this.membersService.deletePhoto(id).subscribe({
      next: () => {
        if (this.member) {
          this.member.photos = this.member.photos.filter((p) => p.id !== id);
        }
        this.toastr.info("Foto eliminada");
      },
    });
  }

  initializeUploader() {
    this.uploader = new FileUploader({
      url: this.baseUrl + "users/photo",
      authToken: "Bearer " + this.user?.token,
      isHTML5: true,
      allowedFileType: ["image"],
      removeAfterUpload: true,
      autoUpload: false,
      maxFileSize: 10 * 1024 * 1024,
    });

    this.uploader.onAfterAddingFile = (file) => {
      file.withCredentials = false;
    };

    this.uploader.onSuccessItem = (_item, response) => {
      if (response) {
        const photo = JSON.parse(response);
        this.member?.photos.push(photo);
        if (photo.isMain && this.user && this.member) {
          this.user.photoUrl = photo.url;
          this.member.photoUrl = photo.url;
          this.accountService.setCurrentUser(this.user);
        }
        this.toastr.success("Foto subida correctamente");
      }
    };

    this.uploader.onErrorItem = (_item, response) => {
      this.toastr.error(response || "No se pudo subir la foto");
    };
  }
}
