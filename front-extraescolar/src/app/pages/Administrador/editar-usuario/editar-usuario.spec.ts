import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { EditarUsuario } from './editar-usuario';

describe('EditarUsuario', () => {
  let component: EditarUsuario;
  let fixture: ComponentFixture<EditarUsuario>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EditarUsuario],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(EditarUsuario);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
