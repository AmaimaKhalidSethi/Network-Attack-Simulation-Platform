import styles from './Navbar.module.css';

export default function Navbar({ children }) {
  return (
    <nav className={`glass-panel ${styles.navbar}`}>
      <div className={styles.left}>
        <span className={styles.logo}>◈ CY-GRAPH</span>
      </div>
      <div className={styles.right}>{children}</div>
    </nav>
  );
}