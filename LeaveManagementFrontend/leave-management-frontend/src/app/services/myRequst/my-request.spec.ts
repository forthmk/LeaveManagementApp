import { TestBed } from '@angular/core/testing';

import { MyRequest } from './my-request';

describe('MyRequest', () => {
  let service: MyRequest;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MyRequest);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
