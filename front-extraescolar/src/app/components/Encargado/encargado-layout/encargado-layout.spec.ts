import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { EncargadoLayoutComponent } from './encargado-layout';

describe('EncargadoLayoutComponent', () => {
  let component: EncargadoLayoutComponent;
  let fixture: ComponentFixture<EncargadoLayoutComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EncargadoLayoutComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(EncargadoLayoutComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
