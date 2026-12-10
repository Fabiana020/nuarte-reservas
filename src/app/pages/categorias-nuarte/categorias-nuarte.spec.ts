import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CategoriasNuarte } from './categorias-nuarte';

describe('CategoriasNuarte', () => {
  let component: CategoriasNuarte;
  let fixture: ComponentFixture<CategoriasNuarte>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CategoriasNuarte],
    }).compileComponents();

    fixture = TestBed.createComponent(CategoriasNuarte);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
