"use client";

import { fitWidth, noop, startGlitch } from "./glitch";

const LIGHT_QUERY = "(prefers-color-scheme: light)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

interface PortraitMotionProps {
  className: string;
}

const fitWhenFontsLoad = async (frame: HTMLElement): Promise<void> => {
  try {
    await document.fonts.ready;
  } finally {
    fitWidth(frame);
  }
};

const attach = (canvas: HTMLCanvasElement | null): (() => void) | undefined => {
  const frame = canvas?.parentElement;
  if (!(canvas && frame)) {
    return undefined;
  }
  const fit = () => fitWidth(frame);
  const theme = matchMedia(LIGHT_QUERY);
  const resize = new ResizeObserver(fit);
  resize.observe(document.documentElement);
  theme.addEventListener("change", fit);
  fitWhenFontsLoad(frame);
  const stopGlitch = matchMedia(REDUCED_MOTION_QUERY).matches
    ? noop
    : startGlitch(frame, canvas);
  return () => {
    resize.disconnect();
    theme.removeEventListener("change", fit);
    stopGlitch();
  };
};

export const PortraitMotion = ({ className }: PortraitMotionProps) => (
  <canvas aria-hidden="true" className={className} ref={attach} />
);
