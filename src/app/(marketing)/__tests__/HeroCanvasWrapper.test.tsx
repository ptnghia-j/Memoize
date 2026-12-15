import HeroCanvasWrapper from '@/app/(marketing)/_components/hero-canvas-wrapper';
import { render, screen } from '@testing-library/react';

// jsdom has no matchMedia and no WebGL. These tests assert the wrapper's
// gating logic and the static fallback — never canvas contents.
const matchMediaMock = (matches: boolean) =>
  jest.fn().mockImplementation((query: string) => ({
    matches,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));

describe('HeroCanvasWrapper', () => {
  const originalWidth = window.innerWidth;

  afterEach(() => {
    Object.defineProperty(window, 'innerWidth', { value: originalWidth });
    jest.restoreAllMocks();
  });

  // Reduced-motion visitors get the static gradient and never the canvas.
  it('renders the static fallback when prefers-reduced-motion is reduce', () => {
    window.matchMedia = matchMediaMock(true) as unknown as typeof window.matchMedia;

    render(<HeroCanvasWrapper />);

    expect(document.querySelector('.hero-gradient-fallback')).toBeInTheDocument();
    expect(document.querySelector('canvas')).not.toBeInTheDocument();
  });

  // Narrow viewports get the same static surface without the 3D bundle.
  it('renders the static fallback when the viewport is under 700px', () => {
    window.matchMedia = matchMediaMock(false) as unknown as typeof window.matchMedia;
    Object.defineProperty(window, 'innerWidth', { value: 375 });

    render(<HeroCanvasWrapper />);

    expect(document.querySelector('.hero-gradient-fallback')).toBeInTheDocument();
    expect(document.querySelector('canvas')).not.toBeInTheDocument();
  });
});
