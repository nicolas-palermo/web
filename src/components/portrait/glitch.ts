const ROW_PX = 8;
const CELL_PX = 4.8;
const WIDTH = 1752;
const HEIGHT = 1080;
const RADIUS = 120;
const STEP_MS = 50;
const SHIFT_CHANCE = 0.6;
const FLASH_MIN_MS = 500;
const FLASH_MAX_MS = 1500;
const PROBE_LETTERS = 100;
const OPACITY = [
  0.04, 0.07, 0.1, 0.14, 0.18, 0.23, 0.28, 0.33, 0.4, 0.47, 0.55, 0.64, 0.72,
  0.81, 0.91, 1,
] as const;

interface Cell {
  step: number;
  col: number;
  letter: string;
  row: number;
  until: number;
}

interface Band {
  length: number;
  rowCount: number;
  rowStart: number;
  shift: number;
  start: number;
  until: number;
}

const visiblePortrait = (frame: HTMLElement): HTMLElement | null =>
  [...frame.querySelectorAll<HTMLElement>("[data-portrait]")].find(
    (element) => element.offsetWidth > 0
  ) ?? null;

const fontOf = (element: Element): string => {
  const style = getComputedStyle(element);
  return `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
};

const UINT32_RANGE = 2 ** 32;
const randomBuffer = new Uint32Array(1);

const random = (): number => {
  crypto.getRandomValues(randomBuffer);
  return (randomBuffer[0] ?? 0) / UINT32_RANGE;
};

const randomSign = (): number => (random() < 0.5 ? -1 : 1);

const randomInt = (max: number): number => Math.floor(random() * max);

export const fitWidth = (frame: HTMLElement): void => {
  const pre = visiblePortrait(frame);
  if (!pre) {
    return;
  }
  const probe = document.createElement("span");
  probe.textContent = "M".repeat(PROBE_LETTERS);
  pre.append(probe);
  const advance = probe.offsetWidth / PROBE_LETTERS;
  probe.remove();
  if (advance > 0) {
    frame.style.setProperty("--fit-x", (CELL_PX / advance).toFixed(4));
  }
};

export const noop = (): void => undefined;

export const startGlitch = (
  frame: HTMLElement,
  canvas: HTMLCanvasElement
): (() => void) => {
  const context = canvas.getContext("2d");
  if (!context) {
    return noop;
  }
  const active = new Map<number, Cell>();
  let pre: HTMLElement | null = null;
  let letters: string[] = [];
  let steps: number[][] = [];
  let scale = 0.5;
  let pixelRatio = 1;
  let background = "#000";
  let foreground = "#fff";
  let font = "500 8px monospace";
  let fonts: string[] = [];
  let cellWidth = CELL_PX;
  let baseline = 6;
  let cols = 365;
  let pointer: { x: number; y: number } | null = null;
  let frameRequest = 0;
  let lastStep = 0;
  let nextFlash = 0;

  const measure = (): void => {
    scale =
      Number(getComputedStyle(frame).getPropertyValue("--scale").trim()) || 0.5;
    pixelRatio = window.devicePixelRatio || 1;
    canvas.width = Math.round(WIDTH * scale * pixelRatio);
    canvas.height = Math.round(HEIGHT * scale * pixelRatio);
  };

  const readLetters = (element: HTMLElement): void => {
    letters = [""];
    steps = [[]];
    for (const node of element.childNodes) {
      const text = node.textContent ?? "";
      const step =
        node instanceof HTMLElement
          ? Number.parseInt(node.dataset.step ?? "", 16)
          : -1;
      for (const letter of text) {
        if (letter === "\n") {
          letters.push("");
          steps.push([]);
        } else {
          letters[letters.length - 1] += letter;
          steps.at(-1)?.push(Number.isNaN(step) ? -1 : step);
        }
      }
    }
  };

  const readTheme = (): void => {
    const visible = visiblePortrait(frame);
    if (visible && visible !== pre) {
      pre = visible;
      readLetters(visible);
    }
    if (!pre) {
      return;
    }
    background =
      getComputedStyle(frame).getPropertyValue("--bg").trim() || background;
    foreground = getComputedStyle(pre).color || foreground;
    font = fontOf(pre);
    const current = pre;
    fonts = OPACITY.map((_, step) => {
      const sample = current.querySelector(
        `[data-step="${step.toString(16)}"]`
      );
      return sample ? fontOf(sample) : font;
    });
    context.font = font;
    const metrics = context.measureText("M");
    cellWidth = metrics.width || cellWidth;
    cols = Math.round(WIDTH / cellWidth);
    if (metrics.fontBoundingBoxAscent && metrics.fontBoundingBoxDescent) {
      baseline =
        (ROW_PX -
          metrics.fontBoundingBoxAscent -
          metrics.fontBoundingBoxDescent) /
          2 +
        metrics.fontBoundingBoxAscent;
    }
  };

  const letterAt = (col: number, row: number): string =>
    letters[row]?.[col] ?? " ";

  const stepAt = (col: number, row: number): number => steps[row]?.[col] ?? -1;

  const shiftBand = (band: Band): void => {
    for (
      let row = band.rowStart;
      row < band.rowStart + band.rowCount;
      row += 1
    ) {
      for (let col = band.start; col < band.start + band.length; col += 1) {
        const inside =
          col >= 0 && col < cols && row >= 0 && row < letters.length;
        if (inside) {
          active.set(row * cols + col, {
            col,
            letter: letterAt(col - band.shift, row),
            row,
            step: stepAt(col - band.shift, row),
            until: band.until,
          });
        }
      }
    }
  };

  const flash = (now: number, x: number, y: number): void => {
    const rowCount = 3 + randomInt(6);
    const rowStart = Math.round(
      y / ROW_PX - rowCount / 2 + (random() - 0.5) * (RADIUS / ROW_PX)
    );
    const length = 40 + randomInt(80);
    const start = Math.round(
      x / cellWidth - length / 2 + (random() - 0.5) * 40
    );
    const shift = randomSign() * (4 + randomInt(9));
    const until = now + 70 + random() * 60;
    shiftBand({ length, rowCount, rowStart, shift, start, until });
    if (random() < 0.5) {
      shiftBand({
        length: Math.round(length * 0.6),
        rowCount: 1 + randomInt(3),
        rowStart: rowStart + rowCount,
        shift: -Math.round(shift / 2),
        start: start + Math.round(length * 0.2),
        until,
      });
    }
  };

  const spawn = (now: number): void => {
    if (!pointer) {
      return;
    }
    const { x, y } = pointer;
    if (random() < SHIFT_CHANCE) {
      const length = 10 + randomInt(40);
      shiftBand({
        length,
        rowCount: 1 + Math.floor(random() * random() * 3),
        rowStart: Math.round(y / ROW_PX + (random() - 0.5) * (RADIUS / ROW_PX)),
        shift: randomSign() * (1 + randomInt(5)),
        start: Math.round(x / cellWidth - length / 2 + (random() - 0.5) * 16),
        until: now + 100 + random() * 150,
      });
    }
    if (now >= nextFlash) {
      flash(now, x, y);
      nextFlash = now + FLASH_MIN_MS + random() * (FLASH_MAX_MS - FLASH_MIN_MS);
    }
  };

  const draw = (): void => {
    context.setTransform(scale * pixelRatio, 0, 0, scale * pixelRatio, 0, 0);
    context.clearRect(0, 0, WIDTH, HEIGHT);
    context.textBaseline = "alphabetic";
    for (const cell of active.values()) {
      const x = cell.col * cellWidth;
      const y = cell.row * ROW_PX;
      context.globalAlpha = 1;
      context.fillStyle = background;
      context.fillRect(x, y, cellWidth, ROW_PX);
      const alpha = OPACITY[cell.step] ?? 0;
      if (cell.letter !== " " && alpha > 0) {
        context.globalAlpha = alpha;
        context.font = fonts[cell.step] ?? font;
        context.fillStyle = foreground;
        context.fillText(cell.letter, x, y + baseline);
      }
    }
  };

  const tick = (now: number): void => {
    frameRequest = 0;
    if (now - lastStep >= STEP_MS) {
      lastStep = now;
      for (const [key, cell] of active) {
        if (cell.until < now) {
          active.delete(key);
        }
      }
      spawn(now);
      draw();
    }
    if (pointer || active.size > 0) {
      frameRequest = requestAnimationFrame(tick);
    }
  };

  const onMove = (event: PointerEvent): void => {
    if (!pre) {
      return;
    }
    if (!pointer) {
      nextFlash = performance.now() + 200 + random() * 400;
    }
    const box = pre.getBoundingClientRect();
    pointer = {
      x: (event.clientX - box.left) / scale,
      y: (event.clientY - box.top) / scale,
    };
    if (!frameRequest) {
      frameRequest = requestAnimationFrame(tick);
    }
  };

  const onLeave = (): void => {
    pointer = null;
  };

  measure();
  readTheme();
  frame.addEventListener("pointerenter", readTheme);
  frame.addEventListener("pointermove", onMove);
  frame.addEventListener("pointerleave", onLeave);
  const resize = new ResizeObserver(measure);
  resize.observe(document.documentElement);

  return () => {
    cancelAnimationFrame(frameRequest);
    frame.removeEventListener("pointerenter", readTheme);
    frame.removeEventListener("pointermove", onMove);
    frame.removeEventListener("pointerleave", onLeave);
    resize.disconnect();
  };
};
