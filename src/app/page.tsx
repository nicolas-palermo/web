import { Portrait } from "../components/portrait/portrait";

import styles from "./hero.module.css";

const X_URL = "https://x.com/elgordosistemas";
const GITHUB_URL = "https://github.com/nicolas-palermo";

const HomePage = () => (
  <main>
    <section className={styles.hero}>
      <Portrait />
      <div className={styles.intro}>
        <h1 className={`${styles.name} ${styles.display}`}>Nico</h1>
        <p className={`${styles.tagline} ${styles.small}`}>
          <a href={X_URL} rel="noreferrer" target="_blank">
            @elgordosistemas
          </a>
        </p>
        <p className={`${styles.bio} ${styles.body}`}>
          Product-obsessed engineer, formerly an ML researcher. Dad to Roma, my
          best release so far.
        </p>
        <ul className={`${styles.links} ${styles.label}`}>
          <li>
            <a href={GITHUB_URL} rel="noreferrer" target="_blank">
              GitHub
            </a>
          </li>
          <li>
            <a href={X_URL} rel="noreferrer" target="_blank">
              X
            </a>
          </li>
        </ul>
      </div>
    </section>
  </main>
);

export default HomePage;
