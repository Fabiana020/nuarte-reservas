import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ItensNuarte } from './itens-nuarte';

describe('ItensNuarte', () => {
  let component: ItensNuarte;
  let fixture: ComponentFixture<ItensNuarte>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ItensNuarte],
    }).compileComponents();

    fixture = TestBed.createComponent(ItensNuarte);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
