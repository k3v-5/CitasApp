import { TestBed } from "@angular/core/testing";
import { HttpClientTestingModule } from "@angular/common/http/testing";
import { RouterTestingModule } from "@angular/router/testing";
import { ToastrModule } from "ngx-toastr";
import { AccountService } from "./account.service";

function makeJwt(expSeconds: number): string {
  const header = btoa(JSON.stringify({ alg: "HS512", typ: "JWT" }));
  const payload = btoa(JSON.stringify({ exp: expSeconds }));
  return `${header}.${payload}.sig`;
}

describe("AccountService", () => {
  let service: AccountService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, RouterTestingModule, ToastrModule.forRoot()],
    });
    service = TestBed.inject(AccountService);
  });

  it("detects valid non-expired token", () => {
    const future = Math.floor(Date.now() / 1000) + 3600;
    expect(service.isTokenExpired(makeJwt(future))).toBeFalse();
  });

  it("detects expired token", () => {
    const past = Math.floor(Date.now() / 1000) - 60;
    expect(service.isTokenExpired(makeJwt(past))).toBeTrue();
  });

  it("treats malformed token as expired", () => {
    expect(service.isTokenExpired("not-a-jwt")).toBeTrue();
  });
});
