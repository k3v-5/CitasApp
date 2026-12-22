import { TestBed } from '@angular/core/testing';
import { ResolveFn } from '@angular/router';

import { memberDetailedResolver } from './member-detailed.resolver';
import { Member } from '../_models/member';

describe('memberDetailedResolver', () => {
  const executeResolver: ResolveFn<Member> = (...resolverParameters) =>
      TestBed.runInInjectionContext(() => memberDetailedResolver(...resolverParameters));

  beforeEach(() => {
    TestBed.configureTestingModule({});
  });

  it('should be created', () => {
    expect(executeResolver).toBeTruthy();
  });
});
