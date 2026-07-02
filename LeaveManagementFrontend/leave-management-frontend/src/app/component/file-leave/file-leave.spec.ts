import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FileLeave } from './file-leave';

describe('FileLeave', () => {
  let component: FileLeave;
  let fixture: ComponentFixture<FileLeave>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FileLeave],
    }).compileComponents();

    fixture = TestBed.createComponent(FileLeave);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
