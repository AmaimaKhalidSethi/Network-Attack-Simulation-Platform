'use client';
import { useState } from 'react';
import styles from './NetworkWizard.module.css';

const INDUSTRIES = [
  { id: 'finance', title: 'Finance', icon: '🏦', desc: 'High security, transaction focused.' },
  { id: 'tech', title: 'Technology', icon: '💻', desc: 'Developer heavy, diverse servers.' },
  { id: 'healthcare', title: 'Healthcare', icon: '🏥', desc: 'Medical devices, patient records.' },
  { id: 'retail', title: 'Retail', icon: '🏪', desc: 'Point of sale, inventory systems.' }
];

const SCALES = [
  { id: 'small', title: 'Small', icon: '🌱', nodes: 5, desc: '5 Core Nodes' },
  { id: 'medium', title: 'Medium', icon: '🏢', nodes: 15, desc: '15 Mixed Nodes' },
  { id: 'enterprise', title: 'Enterprise', icon: '🌍', nodes: 30, desc: '30 Complex Nodes' }
];

const POSTURES = [
  { id: 'hardened', title: 'Hardened', icon: '🛡️', prob: 0, desc: 'Fully patched, strict rules.' },
  { id: 'standard', title: 'Standard', icon: '⚖️', prob: 0.2, desc: 'Typical corporate posture.' },
  { id: 'vulnerable', title: 'Highly Vulnerable', icon: '⚠️', prob: 0.7, desc: 'Legacy systems, unpatched.' }
];

const CVES = [
  "CVE-2021-44228 (Log4Shell)", "MS17-010 (EternalBlue)", 
  "CVE-2024-3094 (XZ Utils)", "CVE-2019-0708 (BlueKeep)", 
  "CVE-2020-1472 (ZeroLogon)", "Default Credentials", "Open S3 Bucket"
];

export default function NetworkWizard({ onComplete, onCancel }) {
  const [step, setStep] = useState(1);
  const [industry, setIndustry] = useState(null);
  const [scale, setScale] = useState(null);
  const [posture, setPosture] = useState(null);

  const handleNext = () => {
    if (step < 3) setStep(step + 1);
    else generateNetwork();
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
    else onCancel();
  };

  const generateNetwork = () => {
    const scaleObj = SCALES.find(s => s.id === scale);
    const postureObj = POSTURES.find(p => p.id === posture);
    const numNodes = scaleObj.nodes;
    const vulnProb = postureObj.prob;

    let nodes = [];
    let edges = [];

    // Core Infrastructure
    nodes.push({ id: 'rt-1', type: 'custom', data: { label: 'Edge Router', type: 'router', ip: '192.168.0.1', openPorts: ['80', '443'], vulnerabilities: [] } });
    nodes.push({ id: 'fw-1', type: 'custom', data: { label: 'Main Firewall', type: 'firewall', ip: '192.168.0.2', openPorts: [], vulnerabilities: [] } });
    nodes.push({ id: 'sw-1', type: 'custom', data: { label: 'Core Switch', type: 'switch', ip: '192.168.1.1', openPorts: ['22'], vulnerabilities: [] } });

    edges.push({ id: 'e-rt-fw', source: 'rt-1', target: 'fw-1', type: 'smoothstep' });
    edges.push({ id: 'e-fw-sw', source: 'fw-1', target: 'sw-1', type: 'smoothstep' });

    // Generate remaining nodes
    const remaining = numNodes - 3;
    let nodeTypes = [];
    
    // Distribution based on industry
    for (let i = 0; i < remaining; i++) {
      let type = 'workstation';
      if (industry === 'tech') type = i % 3 === 0 ? 'server' : (i % 4 === 0 ? 'database' : 'workstation');
      else if (industry === 'healthcare') type = i % 3 === 0 ? 'iot' : (i % 5 === 0 ? 'database' : 'workstation');
      else if (industry === 'finance') type = i % 4 === 0 ? 'server' : (i % 5 === 0 ? 'database' : 'workstation');
      else type = i % 5 === 0 ? 'server' : 'workstation';
      
      nodeTypes.push(type);
    }

    nodeTypes.forEach((type, index) => {
      const id = `node-${index + 4}`;
      const hasVuln = Math.random() < vulnProb;
      const vulns = hasVuln ? [CVES[Math.floor(Math.random() * CVES.length)]] : [];
      let openPorts = [];
      if (type === 'server') openPorts = ['80', '443', '22'];
      if (type === 'database') openPorts = ['3306'];
      if (type === 'workstation') openPorts = ['3389', '445'];
      if (type === 'iot') openPorts = ['8080', '23'];

      nodes.push({
        id,
        type: 'custom',
        data: {
          label: `${type.charAt(0).toUpperCase() + type.slice(1)} ${index + 1}`,
          type,
          ip: `192.168.2.${index + 10}`,
          openPorts,
          vulnerabilities: vulns
        }
      });
      edges.push({ id: `e-sw-${id}`, source: 'sw-1', target: id, type: 'smoothstep' });
    });

    const networkName = `${industry.charAt(0).toUpperCase() + industry.slice(1)} (${scaleObj.title}, ${postureObj.title})`;
    
    onComplete({ name: networkName, nodes, edges, type: industry });
  };

  return (
    <div className={styles.wizardContainer}>
      <div className={styles.wizardHeader}>
        <h2 className={styles.wizardTitle}>Network Architect</h2>
        <div className={styles.stepIndicator}>Step {step} of 3</div>
      </div>

      {step === 1 && (
        <div>
          <h3 style={{marginBottom: '15px', color: 'var(--white)'}}>Select Industry</h3>
          <div className={styles.optionsGrid}>
            {INDUSTRIES.map(ind => (
              <div key={ind.id} className={`${styles.optionCard} ${industry === ind.id ? styles.selected : ''}`} onClick={() => setIndustry(ind.id)}>
                <div className={styles.optionIcon}>{ind.icon}</div>
                <div className={styles.optionTitle}>{ind.title}</div>
                <div className={styles.optionDesc}>{ind.desc}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {step === 2 && (
        <div>
          <h3 style={{marginBottom: '15px', color: 'var(--white)'}}>Select Scale</h3>
          <div className={styles.optionsGrid}>
            {SCALES.map(sc => (
              <div key={sc.id} className={`${styles.optionCard} ${scale === sc.id ? styles.selected : ''}`} onClick={() => setScale(sc.id)}>
                <div className={styles.optionIcon}>{sc.icon}</div>
                <div className={styles.optionTitle}>{sc.title}</div>
                <div className={styles.optionDesc}>{sc.desc}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {step === 3 && (
        <div>
          <h3 style={{marginBottom: '15px', color: 'var(--white)'}}>Select Security Posture</h3>
          <div className={styles.optionsGrid}>
            {POSTURES.map(pos => (
              <div key={pos.id} className={`${styles.optionCard} ${posture === pos.id ? styles.selected : ''}`} onClick={() => setPosture(pos.id)}>
                <div className={styles.optionIcon}>{pos.icon}</div>
                <div className={styles.optionTitle}>{pos.title}</div>
                <div className={styles.optionDesc}>{pos.desc}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className={styles.wizardFooter}>
        <button className={`${styles.navBtn} ${styles.btnBack}`} onClick={handleBack}>
          {step === 1 ? 'Cancel' : 'Back'}
        </button>
        <button 
          className={`${styles.navBtn} ${styles.btnNext}`} 
          onClick={handleNext}
          disabled={(step === 1 && !industry) || (step === 2 && !scale) || (step === 3 && !posture)}
        >
          {step === 3 ? 'Generate Architecture' : 'Next Step'}
        </button>
      </div>
    </div>
  );
}
