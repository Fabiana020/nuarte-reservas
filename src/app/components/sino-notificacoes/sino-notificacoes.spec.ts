import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SinoNotificacoes } from './sino-notificacoes';

describe('SinoNotificacoes', () => {
  let component: SinoNotificacoes;
  let fixture: ComponentFixture<SinoNotificacoes>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SinoNotificacoes],
    }).compileComponents();

    fixture = TestBed.createComponent(SinoNotificacoes);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
