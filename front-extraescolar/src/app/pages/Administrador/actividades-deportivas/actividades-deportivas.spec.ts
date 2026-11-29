import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ActividadesDeportivas } from './actividades-deportivas';

describe('ActividadesDeportivas', () => {
  let component: ActividadesDeportivas;
  let fixture: ComponentFixture<ActividadesDeportivas>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ActividadesDeportivas],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(ActividadesDeportivas);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
