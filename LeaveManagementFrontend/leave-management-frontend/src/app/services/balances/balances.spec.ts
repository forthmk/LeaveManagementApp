import { TestBed } from '@angular/core/testing';

import { Balances } from './balances';

describe('Balances', () => {
  let service: Balances;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Balances);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
