import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ActividadesAcademicas } from './actividades-academicas';

describe('ActividadesAcademicas', () => {
  let component: ActividadesAcademicas;
  let fixture: ComponentFixture<ActividadesAcademicas>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ActividadesAcademicas],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(ActividadesAcademicas);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
