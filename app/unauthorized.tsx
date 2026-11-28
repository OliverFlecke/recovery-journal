import styles from "./unauthorized.module.css";

export default function Unauthorized() {
  return (
    <main className={styles.page}>
      <h1>401 – Not signed in</h1>
      <p>
        You need to sign in through Cloudflare Access with an allowed email to
        use this journal. Reload the page to try again.
      </p>
    </main>
  );
}
