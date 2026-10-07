import Image from "next/image";
import Link from "next/link";
import { useAuth } from "./AuthProvider";
import styles from "./CinemaHero.module.css";

type CinemaHeroProps = { imageSrc?: string; imageAlt?: string };

function FeatureIcon({ sparkle = false }: { sparkle?: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
      {sparkle ? <path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z" /> : <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m10 9 5 3-5 3V9Z" /></>}
    </svg>
  );
}

/** Add a transparent PNG to public/images and pass its /images/... path as imageSrc. */
export default function CinemaHero({ imageSrc, imageAlt = "PixelPlay cinematic artwork" }: CinemaHeroProps) {
  const { user } = useAuth();
  return (
    <section className={styles.hero} aria-labelledby="cinema-hero-title">
      <header className={styles.header}>
        <span className={styles.brand}><span className={styles.brandMark} aria-hidden="true">▶</span>PixelPlay<span className={styles.brandDot}>.</span></span>
        <span className={styles.headerNote}>A world of stories. A cinema of your own.</span>
        <Link className={styles.accountLink} href={user ? "/movies" : "/login"}>{user ? "My cinema ↗" : "Log in / Register ↗"}</Link>
      </header>

      <div className={styles.composition}>
        <div className={styles.intro}>
          <p className={styles.eyebrow}><span />WELCOME TO YOUR NEXT FAVORITE</p>
          <h1 id="cinema-hero-title" className={styles.headline}>Your personal<br /><em>cinema,</em><br />powered by AI<br />recommendations.</h1>
          <div className={styles.actions}>
            <Link href={user ? "/movies" : "/register"} className={styles.primary}>{user ? "Explore Movies" : "Sign Up Free"} <span aria-hidden="true">↗</span></Link>
            <a href="https://github.com/IAmFarrokhnejad/PixelPlay" className={styles.secondary}>View Documentation</a>
          </div>
        </div>

        <div className={styles.artwork} data-has-image={Boolean(imageSrc)}>
          {imageSrc ? (
            <Image src={imageSrc} alt={imageAlt} fill sizes="(min-width: 1024px) 42vw, 80vw" className={styles.image} priority />
          ) : (
            <div className={styles.placeholder} aria-label="Reserved space for cinematic artwork">
              <span className={styles.frameCorner} />
              <span className={styles.artworkLabel}><span aria-hidden="true">✦</span>THE SPOTLIGHT IS YOURS</span>
              <span className={styles.frameCorner} />
            </div>
          )}
        </div>

        <aside className={styles.details} aria-label="Discover PixelPlay">
          <ul className={styles.features}>
            <li><FeatureIcon /><h2>Your personal cinema</h2><p>Great stories, ready to stream.</p></li>
            <li><FeatureIcon sparkle /><h2>A little movie intuition</h2><p>AI recommendations for your taste.</p></li>
          </ul>
          <p className={styles.summary}>From adventure epics to noir mysteries, find your next favorite. Stream movies and let AI help you choose what to watch.</p>
        </aside>
      </div>

      <footer className={styles.footer}><span>EVERY GENRE LIVES HERE</span><span>SCROLL TO EXPLORE <span aria-hidden="true">↓</span></span><span>STEP INTO THE LIGHT</span></footer>
    </section>
  );
}
