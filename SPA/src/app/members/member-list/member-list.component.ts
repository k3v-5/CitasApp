import { Component, OnInit } from "@angular/core";
import { Member } from "src/app/_models/member";
import { Pagination } from "src/app/_models/pagination";
import { UserParams } from "src/app/_models/UserParams";
import { MembersService } from "src/app/_services/members.service";

@Component({
  selector: "app-member-list",
  templateUrl: "./member-list.component.html",
  styleUrls: ["./member-list.component.css"],
})
export class MemberListComponent implements OnInit {
  members: Member[] = [];
  pagination: Pagination | undefined;
  userParams: UserParams | undefined;
  genderList = [
    { value: "female", display: "Mujeres" },
    { value: "male", display: "Hombres" },
  ];

  constructor(private membersService: MembersService) {
    this.userParams = this.membersService.getUserParams();
  }

  ngOnInit(): void {
    if (!this.userParams) {
      this.userParams = this.membersService.getUserParams();
    }
    this.loadMembers();
  }

  applyFilters() {
    if (this.userParams) {
      this.userParams.pageNumber = 1;
    }
    this.loadMembers();
  }

  setOrderBy(orderBy: string) {
    if (!this.userParams) return;
    this.userParams.orderBy = orderBy;
    this.applyFilters();
  }

  loadMembers() {
    if (this.userParams) {
      this.membersService.setUserParams(this.userParams);
      this.membersService.getMembers(this.userParams).subscribe({
        next: (response) => {
          if (response.result && response.pagination) {
            this.members = response.result;
            this.pagination = response.pagination;
          }
        },
      });
    }
  }

  resetFilters() {
    this.userParams = this.membersService.resetUserParams();
    this.loadMembers();
  }

  pageChanged(event: { page: number }) {
    if (this.userParams && this.userParams.pageNumber !== event.page) {
      this.userParams.pageNumber = event.page;
      this.membersService.setUserParams(this.userParams);
      this.loadMembers();
    }
  }
}
