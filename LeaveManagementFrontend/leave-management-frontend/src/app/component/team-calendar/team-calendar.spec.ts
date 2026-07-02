import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TeamCalendar } from './team-calendar';

describe('TeamCalendar', () => {
  let component: TeamCalendar;
  let fixture: ComponentFixture<TeamCalendar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TeamCalendar],
    }).compileComponents();

    fixture = TestBed.createComponent(TeamCalendar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
