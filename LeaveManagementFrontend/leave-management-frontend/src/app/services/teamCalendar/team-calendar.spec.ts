import { TestBed } from '@angular/core/testing';

import { TeamCalendar } from './team-calendar';

describe('TeamCalendar', () => {
  let service: TeamCalendar;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TeamCalendar);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
