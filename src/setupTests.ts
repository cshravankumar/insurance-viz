// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';

const createCanvasContext = () => ({
  arc: jest.fn(),
  beginPath: jest.fn(),
  clearRect: jest.fn(),
  closePath: jest.fn(),
  createLinearGradient: jest.fn(() => ({
    addColorStop: jest.fn(),
  })),
  fill: jest.fn(),
  fillRect: jest.fn(),
  fillText: jest.fn(),
  lineTo: jest.fn(),
  measureText: jest.fn((text: string) => ({ width: text.length * 6 })),
  moveTo: jest.fn(),
  restore: jest.fn(),
  save: jest.fn(),
  setLineDash: jest.fn(),
  stroke: jest.fn(),
});

HTMLCanvasElement.prototype.getContext = jest.fn(() => (
  createCanvasContext()
)) as unknown as HTMLCanvasElement['getContext'];

Object.defineProperty(window, 'requestAnimationFrame', {
  writable: true,
  value: jest.fn(() => 1),
});

Object.defineProperty(window, 'cancelAnimationFrame', {
  writable: true,
  value: jest.fn(),
});

jest.spyOn(Math, 'random').mockReturnValue(1);

if (typeof SVGPathElement !== 'undefined') {
  Object.defineProperty(SVGPathElement.prototype, 'getTotalLength', {
    configurable: true,
    value: jest.fn(() => 100),
  });
  Object.defineProperty(SVGPathElement.prototype, 'getPointAtLength', {
    configurable: true,
    value: jest.fn((distance: number) => ({ x: distance, y: 0 })),
  });
}

if (typeof SVGElement !== 'undefined') {
  Object.defineProperty(SVGElement.prototype, 'getTotalLength', {
    configurable: true,
    value: jest.fn(() => 100),
  });
  Object.defineProperty(SVGElement.prototype, 'getPointAtLength', {
    configurable: true,
    value: jest.fn((distance: number) => ({ x: distance, y: 0 })),
  });
}
