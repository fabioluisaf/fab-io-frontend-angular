import { thumbGeometry } from './thumb-geometry';

describe('thumbGeometry', () => {
  it('não mostra a barra quando o conteúdo cabe na tela', () => {
    expect(thumbGeometry(800, 800, 0)).toBeNull();
  });

  it('dimensiona e posiciona a barra pela proporção rolada', () => {
    expect(thumbGeometry(800, 3200, 0)).toEqual({ size: 200, offset: 0, ratio: 4 });
    expect(thumbGeometry(800, 3200, 2400)).toEqual({ size: 200, offset: 600, ratio: 4 });
    expect(thumbGeometry(800, 3200, 1200)?.offset).toBe(300);
  });

  it('mantém um tamanho mínimo e não passa dos limites', () => {
    const geometry = thumbGeometry(800, 80000, 99999);
    expect(geometry?.size).toBe(32);
    expect(geometry?.offset).toBe(768);
  });
});
