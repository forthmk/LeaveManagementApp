import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LoginComponent } from './login'; // 👈 change Login to LoginComponent

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginComponent], // 👈 change Login to LoginComponent
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent); // 👈 change Login to LoginComponent
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});