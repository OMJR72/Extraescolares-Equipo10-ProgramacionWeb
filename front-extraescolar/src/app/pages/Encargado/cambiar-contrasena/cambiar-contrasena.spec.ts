import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CambiarContrasena } from './cambiar-contrasena';

describe('CambiarContrasena', () => {
  let component: CambiarContrasena;
  let fixture: ComponentFixture<CambiarContrasena>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CambiarContrasena],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(CambiarContrasena);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
