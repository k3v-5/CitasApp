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
  predicate: "matches" | "liked" | "likedBy" = "matches";
  pageNumber = 1;
  pageSize = 8;
  pagination: Pagination | undefined;
  loading = false;

  constructor(private membersService: MembersService) {}

  ngOnInit(): void {
    this.loadLikes();
  }

  setPredicate(predicate: "matches" | "liked" | "likedBy") {
    if (this.predicate === predicate) return;
    this.predicate = predicate;
    this.pageNumber = 1;
    this.loadLikes();
  }

  get heading(): string {
    if (this.predicate === "matches") return "Matches mutuos";
    return this.predicate === "liked" ? "Quienes me gustan" : "A quienes les gusto";
  }

  loadLikes() {
    this.loading = true;
    this.membersService
      .getLikes(this.predicate, this.pageNumber, this.pageSize)
      .subscribe({
        next: (response) => {
          this.members = response.result;
          this.pagination = response.pagination;
          this.loading = false;
        },
        error: () => {
          this.loading = false;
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
