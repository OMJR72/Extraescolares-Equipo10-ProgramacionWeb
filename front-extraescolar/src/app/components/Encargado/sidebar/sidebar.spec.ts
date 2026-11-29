import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SidebarEncargadoComponent } from './sidebar';

describe('SidebarEncargadoComponent', () => {
  let component: SidebarEncargadoComponent;
  let fixture: ComponentFixture<SidebarEncargadoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SidebarEncargadoComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(SidebarEncargadoComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
