import { Component, OnInit } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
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
  loading = false;
  skeletonItems = [1, 2, 3, 4];
  genderList = [
    { value: "all", display: "Todos" },
    { value: "female", display: "Mujeres" },
    { value: "male", display: "Hombres" },
  ];

  constructor(
    private membersService: MembersService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.userParams = this.membersService.getUserParams();
  }

  ngOnInit(): void {
    if (!this.userParams) {
      this.userParams = this.membersService.getUserParams();
    }
    const q = this.route.snapshot.queryParamMap;
    if (this.userParams) {
      const gender = q.get("gender");
      const search = q.get("q");
      const minAge = Number(q.get("minAge"));
      const maxAge = Number(q.get("maxAge"));
      const orderBy = q.get("orderBy");
      const page = Number(q.get("page"));
      if (gender) this.userParams.gender = gender;
      if (search !== null) this.userParams.search = search;
      if (minAge >= 18) this.userParams.minAge = minAge;
      if (maxAge >= 18) this.userParams.maxAge = maxAge;
      if (orderBy) this.userParams.orderBy = orderBy;
      if (page >= 1) this.userParams.pageNumber = page;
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

  private syncQueryParams() {
    if (!this.userParams) return;
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        gender: this.userParams.gender,
        q: this.userParams.search?.trim() || null,
        minAge: this.userParams.minAge,
        maxAge: this.userParams.maxAge,
        orderBy: this.userParams.orderBy,
        page: this.userParams.pageNumber,
      },
      replaceUrl: true,
    });
  }

  loadMembers() {
    if (!this.userParams) return;
    this.loading = true;
    this.membersService.setUserParams(this.userParams);
    this.syncQueryParams();
    this.membersService.getMembers(this.userParams).subscribe({
      next: (response) => {
        if (response.result && response.pagination) {
          this.members = response.result;
          this.pagination = response.pagination;
        }
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      },
    });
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
