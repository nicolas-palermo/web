import { readFileSync } from "node:fs";
import path from "node:path";

export interface Run {
  level: string | null;
  text: string;
}

export interface Grid {
  rows: Run[][];
}

export interface InkBox {
  cols: number;
  left: number;
  rows: number;
  top: number;
}

const GRID_DIR = path.join(process.cwd(), "src/components/portrait");

const readRows = (name: string): string[] => {
  const text = readFileSync(path.join(GRID_DIR, name), "utf-8");
  return text.endsWith("\n") ? text.slice(0, -1).split("\n") : text.split("\n");
};

const toRuns = (letters: string, levels: string): Run[] => {
  const runs: Run[] = [];
  for (const [index, letter] of [...(letters || " ")].entries()) {
    const level = letter === " " ? null : (levels[index] ?? "0");
    const last = runs.at(-1);
    if (last && last.level === level) {
      last.text += letter;
    } else {
      runs.push({ level, text: letter });
    }
  }
  return runs;
};

export const readGrid = (name: string): Grid => {
  const letters = readRows(`${name}.txt`);
  const levels = readRows(`${name}-levels.txt`);
  return {
    rows: letters.map((row, index) => toRuns(row, levels[index] ?? "")),
  };
};

export const inkBox = (names: string[]): InkBox => {
  let top = Number.POSITIVE_INFINITY;
  let bottom = -1;
  let left = Number.POSITIVE_INFINITY;
  let right = -1;
  for (const name of names) {
    for (const [row, letters] of readRows(`${name}.txt`).entries()) {
      const first = letters.search(/\S/u);
      if (first !== -1) {
        top = Math.min(top, row);
        bottom = Math.max(bottom, row);
        left = Math.min(left, first);
        right = Math.max(right, letters.trimEnd().length - 1);
      }
    }
  }
  return { cols: right - left + 1, left, rows: bottom - top + 1, top };
};
