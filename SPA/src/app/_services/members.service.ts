import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { environment } from "src/environments/environment";
import { Member } from "../_models/member";
import { Observable, map, of } from "rxjs";
import { PaginatedResult } from "../_models/pagination";
import { UserParams } from "../_models/UserParams";
import { AccountService } from "./account.service";
import { User } from "../_models/user";
import { getPaginatedResult, getPaginationHeaders } from "./paginationHelper";

@Injectable({
  providedIn: "root",
})
export class MembersService {
  baseUrl = environment.apiUrl;
  members: Member[] = [];
  memberCache = new Map<string, PaginatedResult<Member[]>>();
  user: User | undefined;
  userParams: UserParams | undefined;

  constructor(
    private http: HttpClient,
    private accountService: AccountService
  ) {
    this.accountService.currentUser$.subscribe({
      next: (user) => {
        if (user) {
          if (this.user?.username !== user.username) {
            this.memberCache.clear();
            this.members = [];
            this.userParams = new UserParams(user);
          }
          this.user = user;
        } else {
          this.user = undefined;
          this.userParams = undefined;
          this.memberCache.clear();
          this.members = [];
        }
      },
    });
  }

  getUserParams() {
    return this.userParams;
  }

  setUserParams(params: UserParams) {
    this.userParams = params;
  }

  resetUserParams() {
    if (this.user) {
      this.userParams = new UserParams(this.user);
      return this.userParams;
    }
    return undefined;
  }

  private buildCacheKey(userParams: UserParams): string {
    return [
      userParams.gender,
      userParams.minAge,
      userParams.maxAge,
      userParams.pageNumber,
      userParams.pageSize,
      userParams.orderBy,
    ].join("-");
  }

  getMembers(userParams: UserParams): Observable<PaginatedResult<Member[]>> {
    const key = this.buildCacheKey(userParams);
    const response = this.memberCache.get(key);

    if (response) return of(response);
    let params = getPaginationHeaders(
      userParams.pageNumber,
      userParams.pageSize
    );

    params = params.append("minAge", userParams.minAge);
    params = params.append("maxAge", userParams.maxAge);
    params = params.append("gender", userParams.gender);
    params = params.append("orderBy", userParams.orderBy);

    return getPaginatedResult<Member[]>(
      this.baseUrl + "users",
      params,
      this.http
    ).pipe(
      map((res) => {
        this.memberCache.set(key, res);
        return res;
      })
    );
  }

  getMember(username: string): Observable<Member> {
    const normalized = username.toLowerCase();
    const member = [...this.memberCache.values()]
      .reduce((arr: Member[], elem) => arr.concat(elem.result ?? []), [])
      .find((m: Member) => m.userName.toLowerCase() === normalized);
    if (member) return of(member);
    return this.http.get<Member>(this.baseUrl + "users/" + username);
  }

  updateMember(member: Partial<Member>): Observable<void> {
    return this.http.put<void>(this.baseUrl + "users", member).pipe(
      map(() => {
        this.memberCache.clear();
        if (this.user) {
          const index = this.members.findIndex(
            (m) => m.userName.toLowerCase() === this.user?.username.toLowerCase()
          );
          if (index !== -1) {
            this.members[index] = { ...this.members[index], ...member };
          }
        }
      })
    );
  }

  setMainPhoto(photoId: number): Observable<Object> {
    return this.http.put(this.baseUrl + "users/photo/" + photoId, {}).pipe(
      map(() => {
        this.memberCache.clear();
        return {};
      })
    );
  }

  deletePhoto(photoId: number): Observable<Object> {
    return this.http.delete(this.baseUrl + "users/photo/" + photoId).pipe(
      map(() => {
        this.memberCache.clear();
        return {};
      })
    );
  }

  addLike(username: string): Observable<Object> {
    return this.http.post(this.baseUrl + "likes/" + username, {});
  }

  getLikes(
    predicate: string,
    pageNumber: number,
    pageSize: number
  ): Observable<PaginatedResult<Member[]>> {
    let params = getPaginationHeaders(pageNumber, pageSize);

    params = params.append("predicate", predicate);

    return getPaginatedResult<Member[]>(
      this.baseUrl + "likes",
      params,
      this.http
    );
  }
}
