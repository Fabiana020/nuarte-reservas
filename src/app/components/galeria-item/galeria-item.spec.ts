import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GaleriaItem } from './galeria-item';

describe('GaleriaItem', () => {
  let component: GaleriaItem;
  let fixture: ComponentFixture<GaleriaItem>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GaleriaItem],
    }).compileComponents();

    fixture = TestBed.createComponent(GaleriaItem);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
