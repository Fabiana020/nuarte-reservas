import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BolsistasNuarte } from './bolsistas-nuarte';

describe('BolsistasNuarte', () => {
  let component: BolsistasNuarte;
  let fixture: ComponentFixture<BolsistasNuarte>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BolsistasNuarte],
    }).compileComponents();

    fixture = TestBed.createComponent(BolsistasNuarte);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
