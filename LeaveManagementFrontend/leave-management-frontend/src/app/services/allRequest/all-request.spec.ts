import { TestBed } from '@angular/core/testing';

import { AllRequest } from './all-request';

describe('AllRequest', () => {
  let service: AllRequest;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AllRequest);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
