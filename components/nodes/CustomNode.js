import { Handle, Position } from 'reactflow';
import styles from './CustomNode.module.css';

const ICONS = { router: '🌐', firewall: '🧱', server: '🖥️', workstation: '💻', database: '🗄️', switch: '🔀', iot: '🔌', printer: '🖨️', gateway: '🚪' };
const TYPE_COLORS = { router: '#00d4ff', firewall: '#ffaa00', server: '#b026ff', workstation: '#00ffaa', database: '#f0f0f0' };

export default function CustomNode({ data }) {
  const isCompromised = data.status === 'compromised';
  const isTarget = data.isTarget;
  const borderColor = TYPE_COLORS[data.type] || 'var(--glass-border)';
  
  return (
    <div className={`${styles.node} ${isCompromised ? styles.compromised : ''} ${isTarget ? styles.target : ''}`} style={{ borderColor }}>
      <Handle type="target" position={Position.Top} className={styles.handle} />
      <div className={styles.header}>
        <span className={styles.icon}>{ICONS[data.type] || '🖥️'}</span>
        <div className={styles.info}>
          <div className={styles.label}>{data.label}</div>
          <div className={styles.ip}>{data.ip}</div>
        </div>
        <div className={`${styles.statusDot} ${isCompromised ? styles.dotRed : styles.dotGreen}`}></div>
      </div>
      {data.openPorts && data.openPorts.length > 0 && (
        <div className={styles.ports}>
          {data.openPorts.map(p => <span key={p} className={styles.portChip}>{p}</span>)}
        </div>
      )}
      <Handle type="source" position={Position.Bottom} className={styles.handle} />
    </div>
  );
}