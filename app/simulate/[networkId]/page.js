'use client';
import { useState, useEffect } from 'react';
import ReactFlow, { Background, applyNodeChanges } from 'reactflow';
import 'reactflow/dist/style.css';
import Navbar from '../../../components/Navbar';
import CustomNode from '../../../components/nodes/CustomNode';
import styles from './simulate.module.css';

const nodeTypes = { custom: CustomNode };

export default function SimulatePage({ params }) {
  const [network, setNetwork] = useState(null);
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [entryNode, setEntryNode] = useState(null);
  const [selectedNode, setSelectedNode] = useState(null); // Tracking selected node for Mitigation UI
  const [attackType, setAttackType] = useState('ransomware');
  const [simState, setSimState] = useState('READY'); // READY, GENERATING_REPORT, RUNNING, COMPLETE
  const [results, setResults] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Live Telemetry States
  const [compromisedCount, setCompromisedCount] = useState(0);
  const [activeMitreTechniques, setActiveMitreTechniques] = useState([]);

  useEffect(() => {
    fetch(`/api/networks/${params.networkId}`).then(res => res.json()).then(net => {
      setNetwork(net);
      setNodes(net.nodes.map(n => ({ id: n.id, type: 'custom', position: n.position, data: n })));
      setEdges(net.edges.map(e => ({ ...e, type: 'smoothstep' })));
    });
  }, [params.networkId]);

  const onNodeClick = (_, node) => {
    setSelectedNode(node);
    if (simState === 'READY') {
      setEntryNode(node.id);
      setNodes(nds => nds.map(n => ({ ...n, data: { ...n.data, isTarget: n.id === node.id } })));
    }
  };

  const patchNode = (nodeId) => {
    // 1. Update UI State
    setNodes(nds => nds.map(n => {
      if (n.id === nodeId) {
        return { ...n, data: { ...n.data, vulnerabilities: [], status: 'secured' } };
      }
      return n;
    }));

    // Update the local selectedNode state so the UI reacts immediately
    setSelectedNode(prev => {
      if (prev && prev.id === nodeId) {
        return { ...prev, data: { ...prev.data, vulnerabilities: [], status: 'secured' } };
      }
      return prev;
    });

    // 2. Update Payload State
    setNetwork(prevNet => {
      if (!prevNet) return prevNet;
      return {
        ...prevNet,
        nodes: prevNet.nodes.map(n => {
          if (n.id === nodeId) {
            return {
              ...n,
              data: {
                ...n.data,
                vulnerabilities: [],
                openPorts: (n.data.openPorts || []).filter(p => p !== '445' && p !== '3389')
              }
            };
          }
          return n;
        })
      };
    });

    // 3. Reset Deck
    setSimState('READY');
    setResults(null);
    setCompromisedCount(0);
    setActiveMitreTechniques([]);
  };

  const runSimulation = async () => {
    setSimState('GENERATING_REPORT');
    setCompromisedCount(0);
    setActiveMitreTechniques([]);
    
    // We send the patched `network` object state in the payload instead of just the ID, 
    // but our backend uses `networkId`. Wait, the backend currently pulls from DB using `networkId`.
    // The prompt says "The actual payload state (network) that gets sent to the /api/simulate route."
    // Let me ensure the payload sends the `network` state if we want it to override the DB.
    
    const payload = { 
      networkId: params.networkId, 
      entryNodeId: entryNode, 
      attackType,
      networkState: network // We send the live state so the backend BFS sees the patches!
    };

    const res = await fetch('/api/simulate', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    setResults(data);
    
    setSimState('RUNNING'); // AI is generated, start playback
    
    const { compromisedPath, blockedEdges, mitreTechniques } = data.simResult;
    
    // Set blocked edges immediately for visual context
    setEdges(eds => eds.map(e => 
      blockedEdges.includes(e.id) 
        ? { ...e, animated: false, style: { stroke: '#b026ff', strokeDasharray: '5,5', strokeWidth: 2 } } 
        : e
    ));

    // Expose MITRE techniques early in telemetry
    setActiveMitreTechniques(mitreTechniques || []);
    
    // Playback Engine respecting exact timestamps
    let lastTime = 0;
    for (let i = 0; i < compromisedPath.length; i++) {
      const step = compromisedPath[i];
      const delay = step.timestamp - lastTime;
      
      if (delay > 0) {
        // Wait for the chronological offset
        await new Promise(r => setTimeout(r, delay)); 
      }
      lastTime = step.timestamp;
      
      setNodes(nds => nds.map(n => n.id === step.nodeId ? { ...n, data: { ...n.data, status: 'compromised' } } : n));
      setCompromisedCount(i + 1);
    }
    
    setSimState('COMPLETE');
  };

  const renderMarkdown = (text) => {
    if (!text) return { __html: '' };
    let parsed = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    const lines = parsed.split('\n');
    let html = '';
    let inList = false;
    
    lines.forEach(line => {
      const trimmed = line.trim();
      if (!trimmed) return;

      if (trimmed.startsWith('### ')) {
        if (inList) { html += '</ul>'; inList = false; }
        html += `<h4 style="color: var(--cyan); margin-top: 25px; margin-bottom: 10px; font-family: 'Syne', sans-serif; border-bottom: 1px dashed rgba(0,212,255,0.2); padding-bottom: 5px; font-size: 1.1rem;">${trimmed.replace('### ', '')}</h4>`;
      } else if (trimmed.startsWith('## ')) {
        if (inList) { html += '</ul>'; inList = false; }
        html += `<h3 style="color: var(--cyan); margin-top: 25px; margin-bottom: 10px; font-family: 'Syne', sans-serif; border-bottom: 1px dashed rgba(0,212,255,0.2); padding-bottom: 5px; font-size: 1.25rem;">${trimmed.replace('## ', '')}</h3>`;
      } else if (trimmed.startsWith('# ')) {
        if (inList) { html += '</ul>'; inList = false; }
        html += `<h2 style="color: var(--cyan); margin-top: 25px; margin-bottom: 10px; font-family: 'Syne', sans-serif; border-bottom: 1px dashed rgba(0,212,255,0.2); padding-bottom: 5px; font-size: 1.5rem;">${trimmed.replace('# ', '')}</h2>`;
      } else {
        const bulletMatch = trimmed.match(/^[-*]\s+(.*)/);
        if (bulletMatch) {
          if (!inList) { html += '<ul style="margin-top: 10px; margin-bottom: 15px; padding-left: 20px;">'; inList = true; }
          html += `<li style="margin-bottom: 8px; list-style-type: square; color: rgba(255,255,255,0.85);">${bulletMatch[1]}</li>`;
        } else {
          if (inList) { html += '</ul>'; inList = false; }
          html += `<p style="margin-bottom: 15px; color: rgba(255,255,255,0.85); line-height: 1.6;">${trimmed}</p>`;
        }
      }
    });
    if (inList) html += '</ul>';
    
    return { __html: html };
  };

  if (!network) return <div className={styles.loading}>Loading secure environment...</div>;

  return (
    <div className={styles.container}>
      <Navbar>
        <div className={styles.statusPill}>{simState}</div>
        <button className="btn-ghost" onClick={() => window.location.href='/networks'}>← Back</button>
      </Navbar>
      
      <div className={styles.main}>
        <div className={`glass-panel ${styles.leftPanel}`}>
          <h3 className="font-mono">ATTACK CONFIG</h3>
          <div className={styles.configSection}>
             <label>ENTRY NODE</label>
             <div className={styles.selectionBox}>{entryNode || 'Click a node on graph'}</div>
          </div>
          <div className={styles.configSection}>
             <label>ATTACK TYPE</label>
             <select value={attackType} onChange={e=>setAttackType(e.target.value)} className={styles.select}>
               <option value="ransomware">🔴 Ransomware</option>
               <option value="data_breach">🟠 Data Breach</option>
               <option value="ddos">🔵 DDoS</option>
               <option value="phishing">🟡 Phishing</option>
               <option value="lateral_movement">🟣 Lateral Movement</option>
             </select>
          </div>
          <button className="btn-primary" style={{width:'100%', marginTop: '20px'}} onClick={runSimulation} disabled={!entryNode || simState !== 'READY'}>LAUNCH SIMULATION</button>
          
          {/* Live Telemetry Panel */}
          {(simState === 'RUNNING' || simState === 'COMPLETE') && (
            <div className={styles.telemetrySection}>
              <h3 className="font-mono" style={{marginBottom: '15px'}}>LIVE TELEMETRY</h3>
              
              <div className={styles.counterBox} style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                {/* Live Spread Percentage SVG Ring */}
                <div style={{ position: 'relative', width: '80px', height: '80px' }}>
                  <svg width="80" height="80" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="10" />
                    <circle cx="50" cy="50" r="45" fill="none" stroke="var(--crimson)" strokeWidth="10" 
                      strokeDasharray={`${Math.round((compromisedCount / network.nodes.length) * 100) * 2.83} 283`} 
                      transform="rotate(-90 50 50)"
                      style={{ transition: 'stroke-dasharray 0.5s ease' }}
                    />
                  </svg>
                  <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', fontFamily: 'Syne', fontWeight: 'bold', color: 'var(--crimson)' }}>
                    {network.nodes.length > 0 ? Math.round((compromisedCount / network.nodes.length) * 100) : 0}%
                  </div>
                </div>
                
                <div>
                  <div className={styles.counterValue}>{compromisedCount} <span style={{fontSize:'1.5rem', color: 'var(--white-dim)'}}>/ {network.nodes.length}</span></div>
                  <div className={styles.counterLabel}>Nodes Compromised</div>
                </div>
              </div>

              {activeMitreTechniques.length > 0 && (
                <div>
                  <div className={styles.counterLabel} style={{marginBottom: '5px'}}>DETECTED T-CODES</div>
                  <div className={styles.mitreContainer}>
                    {activeMitreTechniques.map(code => (
                      <span key={code} className={styles.mitreChip}>{code}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className={styles.graphArea}>
           <ReactFlow nodes={nodes} edges={edges} onNodeClick={onNodeClick} nodeTypes={nodeTypes} fitView>
             <Background variant="dots" color="rgba(0,212,255,0.1)" />
           </ReactFlow>
        </div>

        <div className={`glass-panel ${styles.rightPanel}`}>
          <h3 className="font-mono" style={{marginBottom: '20px'}}>SIMULATION RESULTS</h3>

          {/* Mitigation UI */}
          {selectedNode && selectedNode.data?.vulnerabilities?.length > 0 && (
            <div style={{ padding: '15px', background: 'rgba(255, 59, 92, 0.1)', border: '1px solid var(--crimson)', borderRadius: '8px', marginBottom: '20px' }}>
              <h4 className="font-syne" style={{ color: 'var(--crimson)', marginBottom: '10px' }}>Vulnerability Detected!</h4>
              <ul style={{ marginBottom: '15px', paddingLeft: '20px', color: 'var(--white)' }}>
                {selectedNode.data.vulnerabilities.map((vuln, idx) => (
                  <li key={idx} style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '0.8rem' }}>{vuln}</li>
                ))}
              </ul>
              <button 
                className="btn-primary" 
                style={{ width: '100%', background: 'var(--cyan)', color: '#000', borderColor: 'var(--cyan)' }} 
                onClick={() => patchNode(selectedNode.id)}
              >
                DEPLOY PATCH 🛡️
              </button>
            </div>
          )}

          {simState === 'READY' && <div className={styles.placeholder}>Run a simulation to see results</div>}
          
          <div className={styles.resultsContent}>
            {(simState === 'READY' || simState === 'RUNNING') && (
              <button className="btn-primary" disabled style={{ opacity: 0.5, marginTop: '20px', width: '100%' }}>Waiting for Telemetry...</button>
            )}
            {simState === 'GENERATING_REPORT' && (
              <button className="btn-primary" disabled style={{ opacity: 0.8, borderColor: 'var(--violet)', color: 'var(--violet)', marginTop: '20px', width: '100%' }}>Analyzing Threat Data...</button>
            )}
            {simState === 'COMPLETE' && results && (
              <>
                <div className={styles.statBox}>
                  <div className={styles.statLarge}>{results.simResult.spreadPercentage}%</div>
                  <div className={styles.statLabel}>NETWORK COMPROMISED</div>
                </div>
                <button 
                  className="btn-primary" 
                  style={{ width: '100%', background: 'rgba(192, 132, 252, 0.2)', color: 'var(--violet)', borderColor: 'var(--violet)', boxShadow: '0 0 15px rgba(192, 132, 252, 0.4)' }}
                  onClick={() => setIsModalOpen(true)}
                >
                  View Generated Summary
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {isModalOpen && results && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h4 className="font-syne" style={{color: 'var(--violet)', fontSize: '1.2rem', fontWeight: 'bold'}}>AI INCIDENT REPORT</h4>
              <button className="btn-ghost" onClick={() => setIsModalOpen(false)} style={{ padding: '5px 10px', fontSize: '1.2rem', border: 'none' }}>✕</button>
            </div>
            <div 
              className={styles.reportTerminal}
              style={{ maxHeight: '60vh', background: 'transparent', border: 'none', boxShadow: 'none', padding: 0 }}
              dangerouslySetInnerHTML={renderMarkdown(results.incidentReport)} 
            />
          </div>
        </div>
      )}
    </div>
  );
}