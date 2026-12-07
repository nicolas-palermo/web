import { Fragment } from "react";

import { inkBox, readGrid } from "./grid";
import type { Grid } from "./grid";
import { PortraitMotion } from "./portrait-motion";

import styles from "./portrait.module.css";

const DARK = "portrait";
const LIGHT = "portrait-light";

interface GridProps {
  className: string;
  grid: Grid;
}

const PortraitGrid = ({ className, grid }: GridProps) => (
  <pre
    aria-hidden="true"
    className={`${styles.portrait} ${className}`}
    data-portrait=""
  >
    {grid.rows.map((runs, row) => (
      <Fragment key={`row-${String(row)}`}>
        {runs.map((run, index) =>
          run.level === null ? (
            run.text
          ) : (
            <b data-step={run.level} key={`run-${String(index)}`}>
              {run.text}
            </b>
          )
        )}
        {"\n"}
      </Fragment>
    ))}
  </pre>
);

export const Portrait = () => {
  const box = inkBox([DARK, LIGHT]);
  return (
    <figure
      aria-label="Portrait of Nico made of letters"
      className={styles.frame}
      style={{
        "--ink-cols": box.cols,
        "--ink-left": box.left,
        "--ink-rows": box.rows,
        "--ink-top": box.top,
      }}
    >
      <PortraitGrid className={styles.dark} grid={readGrid(DARK)} />
      <PortraitGrid className={styles.light} grid={readGrid(LIGHT)} />
      <PortraitMotion className={styles.glitch} />
    </figure>
  );
};
