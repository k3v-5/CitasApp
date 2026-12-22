import { Component, OnInit } from "@angular/core";
import { Member } from "../_models/member";
import { MembersService } from "../_services/members.service";
import { Pagination } from "../_models/pagination";

@Component({
  selector: "app-lists",
  templateUrl: "./lists.component.html",
  styleUrls: ["./lists.component.css"],
})
export class ListsComponent implements OnInit {
  members: Member[] | undefined;
  predicate = "liked";
  pageNumber = 1;
  pageSize = 5;
  pagination: Pagination | undefined;

  constructor(private membersService: MembersService) {}

  ngOnInit(): void {
    this.loadLikes();
  }

  setPredicate(predicate: string) {
    if (this.predicate === predicate) return;
    this.predicate = predicate;
    this.pageNumber = 1;
    this.loadLikes();
  }

  loadLikes() {
    this.membersService
      .getLikes(this.predicate, this.pageNumber, this.pageSize)
      .subscribe({
        next: (response) => {
          this.members = response.result;
          this.pagination = response.pagination;
        },
      });
  }

  pageChanged(event: { page: number }) {
    if (this.pageNumber !== event.page) {
      this.pageNumber = event.page;
      this.loadLikes();
    }
  }
}
