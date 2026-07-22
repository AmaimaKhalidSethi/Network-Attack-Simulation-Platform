'use client';
import { useState, useEffect, useCallback } from 'react';
import ReactFlow, { Background, Controls, MiniMap, applyNodeChanges, applyEdgeChanges, addEdge, useReactFlow, ReactFlowProvider } from 'reactflow';
import 'reactflow/dist/style.css';
import Navbar from '../../components/Navbar';
import CustomNode from '../../components/nodes/CustomNode';
import ParticleBackground from '../../components/ParticleBackground';
import NetworkWizard from '../../components/NetworkWizard';
import { networkTemplates } from '../../lib/networkTemplates';
import styles from './networks.module.css';
import { getLayoutedElements } from '../../lib/layout';

const nodeTypes = { custom: CustomNode };

function DesignerFlow({ 
  nodes, setNodes, edges, setEdges, onNodesChange, onEdgesChange, onConnect, 
  currentNetwork, setCurrentNetwork, saveNetwork, setView 
}) {
  const [selectedNode, setSelectedNode] = useState(null);
  const [newDeviceType, setNewDeviceType] = useState('workstation');
  const { fitView } = useReactFlow();

  const onNodeClick = (event, node) => {
    setSelectedNode(node);
  };

  const updateNodeData = (field, value) => {
    if (!selectedNode) return;
    const newData = { ...selectedNode.data, [field]: value };
    const updatedNode = { ...selectedNode, data: newData };
    
    setNodes(nds => nds.map(n => n.id === selectedNode.id ? updatedNode : n));
    setSelectedNode(updatedNode);
  };

  const handleAddNode = () => {
    const id = `node-${Date.now()}`;
    const ip = `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;
    const label = `New ${newDeviceType.charAt(0).toUpperCase() + newDeviceType.slice(1)}`;
    const newNode = {
      id,
      type: 'custom',
      position: { x: 100, y: 100 },
      data: { label, type: newDeviceType, ip, openPorts: [], vulnerabilities: [] }
    };
    setNodes(nds => [...nds, newNode]);
    setSelectedNode(newNode);
  };

  const deleteDevice = () => {
    if (!selectedNode) return;
    setNodes(nds => nds.filter(n => n.id !== selectedNode.id));
    setEdges(eds => eds.filter(e => e.source !== selectedNode.id && e.target !== selectedNode.id));
    setSelectedNode(null);
  };

  const onLayout = () => {
    const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(nodes, edges, 'TB');
    setNodes([...layoutedNodes]);
    setEdges([...layoutedEdges]);
    setTimeout(() => fitView({ duration: 800, padding: 0.2 }), 100);
  };

  // Run layout on mount if network was just generated
  useEffect(() => {
    if (nodes.length > 0 && nodes[0].position.x === 0 && nodes[0].position.y === 0) {
      onLayout();
    } else {
      setTimeout(() => fitView({ duration: 800, padding: 0.2 }), 100);
    }
  }, []);

  return (
    <div className={styles.designerContainer}>
      <ParticleBackground />
      <Navbar>
        <button className="btn-ghost" onClick={() => setView('library')}>Cancel</button>
        <button className="btn-primary" onClick={saveNetwork}>Save Network</button>
      </Navbar>
      <div className={styles.designerMain}>
        <div className={`glass-panel ${styles.sidebar}`}>
           <h3 className="font-syne">Properties</h3>
           <input className={styles.input} value={currentNetwork?.name || ''} onChange={e => setCurrentNetwork({...currentNetwork, name: e.target.value})} placeholder="Network Name" />
           <p className="font-mono" style={{marginTop: '20px', fontSize: '0.8rem', color: 'var(--white-dim)'}}>Nodes: {nodes.length} | Edges: {edges.length}</p>
           
           <div className={styles.sidebarActions}>
             <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
               <select className={styles.select} value={newDeviceType} onChange={e => setNewDeviceType(e.target.value)} style={{ padding: '8px' }}>
                  <option value="router">Router</option>
                  <option value="firewall">Firewall</option>
                  <option value="switch">Switch</option>
                  <option value="server">Server</option>
                  <option value="workstation">Workstation</option>
                  <option value="database">Database</option>
                  <option value="iot">IoT</option>
               </select>
               <button className={`btn-primary ${styles.actionBtn}`} onClick={handleAddNode}>+ Add</button>
             </div>
             <button className={`btn-ghost ${styles.actionBtn}`} onClick={onLayout} style={{ flex: 1, marginTop: '41px' }}>Auto-Layout</button>
           </div>

           {selectedNode && (
             <div className={styles.nodeProperties}>
                <h4 className="font-syne" style={{marginTop: '20px', marginBottom: '10px'}}>Node Editor</h4>
                
                <label className={styles.label}>Label</label>
                <input className={styles.input} value={selectedNode.data.label || ''} onChange={e => updateNodeData('label', e.target.value)} />
                
                <label className={styles.label}>Device Type</label>
                <select className={styles.select} value={selectedNode.data.type || 'workstation'} onChange={e => updateNodeData('type', e.target.value)}>
                  <option value="router">Router</option>
                  <option value="firewall">Firewall</option>
                  <option value="switch">Switch</option>
                  <option value="server">Server</option>
                  <option value="workstation">Workstation</option>
                  <option value="database">Database</option>
                  <option value="iot">IoT Device</option>
                </select>

                <label className={styles.label}>IP Address</label>
                <input className={styles.input} value={selectedNode.data.ip || ''} onChange={e => updateNodeData('ip', e.target.value)} />
                
                <label className={styles.label}>Open Ports (comma-separated)</label>
                <input className={styles.input} value={(selectedNode.data.openPorts || []).join(', ')} onChange={e => {
                  const ports = e.target.value.split(',').map(p => p.trim()).filter(p => p);
                  updateNodeData('openPorts', ports);
                }} />

                <label className={styles.label}>Vulnerabilities / CVEs (comma-separated)</label>
                <input className={styles.input} value={(selectedNode.data.vulnerabilities || []).join(', ')} onChange={e => {
                  const vulns = e.target.value.split(',').map(v => v.trim()).filter(v => v);
                  updateNodeData('vulnerabilities', vulns);
                }} placeholder="e.g., CVE-2021-1234, MS17-010" />

                <button className={`btn-ghost ${styles.deleteBtn}`} onClick={deleteDevice}>Delete Node</button>
             </div>
           )}
        </div>
        <div className={styles.canvasArea}>
          <ReactFlow 
            nodes={nodes} 
            edges={edges} 
            onNodesChange={onNodesChange} 
            onEdgesChange={onEdgesChange} 
            onConnect={onConnect} 
            onNodeClick={onNodeClick}
            onPaneClick={() => setSelectedNode(null)}
            nodeTypes={nodeTypes} 
          >
            <Background variant="dots" color="rgba(0,212,255,0.1)" gap={20} />
            <Controls className={styles.controls} />
            <MiniMap style={{backgroundColor: '#091222'}} nodeColor="#00d4ff" />
          </ReactFlow>
        </div>
      </div>
    </div>
  );
}

export default function NetworksPage() {
  const [networks, setNetworks] = useState([]);
  const [view, setView] = useState('library'); // 'library' | 'designer'
  const [activeMode, setActiveMode] = useState(null); // 'template' | 'wizard' | 'ai'
  
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  
  const [currentNetwork, setCurrentNetwork] = useState(null);
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);

  useEffect(() => {
    if (view === 'library') {
      fetch('/api/networks')
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) {
            setNetworks(data);
          } else {
            console.error('API Error:', data);
            setNetworks([]);
          }
        })
        .catch(err => {
          console.error('Fetch error:', err);
          setNetworks([]);
        });
    }
  }, [view]);

  const loadIntoDesigner = (networkObj, name, type, description) => {
    const nodesToLayout = networkObj.nodes.map(n => ({
      ...n,
      type: 'custom',
      position: { x: 0, y: 0 },
      data: n.data || { ...n, type: n.type }
    }));
    const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(nodesToLayout, networkObj.edges, 'TB');
    
    setCurrentNetwork({ name, type, description });
    setNodes(layoutedNodes);
    setEdges(layoutedEdges);
    setActiveMode(null);
    setView('designer');
  };

  const handleTemplateSelect = (template) => {
    loadIntoDesigner(template, template.name, template.type, template.description);
  };

  const handleWizardComplete = (generatedNetwork) => {
    loadIntoDesigner(generatedNetwork, generatedNetwork.name, generatedNetwork.type, 'Generated via Architect Wizard');
  };

  const handleAIGenerate = async () => {
    if(!aiPrompt) return;
    setAiLoading(true);
    try {
      const res = await fetch('/api/generate-network', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: aiPrompt })
      });
      const data = await res.json();
      if(data.error) throw new Error(data.error);
      
      loadIntoDesigner(data, data.networkName || 'AI Generated Network', 'custom', 'Generated via AI Prompt');
    } catch(e) {
      alert(e.message);
    } finally {
      setAiLoading(false);
    }
  };

  const openDesignerForEdit = (network) => {
    setCurrentNetwork(network);
    setNodes(network.nodes.map(n => ({ ...n, type: 'custom', data: n })));
    setEdges(network.edges);
    setView('designer');
  };

  const onNodesChange = useCallback((changes) => setNodes((nds) => applyNodeChanges(changes, nds)), []);
  const onEdgesChange = useCallback((changes) => setEdges((eds) => applyEdgeChanges(changes, eds)), []);
  const onConnect = useCallback((params) => setEdges((eds) => addEdge({ ...params, type: 'smoothstep' }, eds)), []);

  const saveNetwork = async () => {
    const data = { ...currentNetwork, nodes: nodes.map(n => ({ ...n.data, id: n.id, position: n.position })), edges };
    const method = currentNetwork._id ? 'PUT' : 'POST';
    const url = currentNetwork._id ? `/api/networks/${currentNetwork._id}` : '/api/networks';
    
    try {
      const res = await fetch(url, { 
        method, 
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data) 
      });
      
      if (!res.ok) {
        const errData = await res.json();
        console.error('Save failed:', errData);
        alert('Failed to save network: ' + (errData.error || errData.message || 'Unknown error'));
        return;
      }
      
      setView('library');
    } catch (error) {
      console.error('Network save error:', error);
      alert('Network save error. Please try again.');
    }
  };

  const handleDeleteNetwork = async (id, event) => {
    event.stopPropagation();
    if (window.confirm("Are you sure you want to delete this network? This action cannot be undone.")) {
      try {
        const res = await fetch(`/api/networks/${id}`, { method: 'DELETE' });
        if (res.ok) {
          setNetworks(prev => prev.filter(net => net._id !== id));
        } else {
          alert('Failed to delete network.');
        }
      } catch (error) {
        console.error('Error deleting network:', error);
      }
    }
  };

  if (view === 'designer') {
    return (
      <ReactFlowProvider>
        <DesignerFlow 
          nodes={nodes} setNodes={setNodes}
          edges={edges} setEdges={setEdges}
          onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect}
          currentNetwork={currentNetwork} setCurrentNetwork={setCurrentNetwork}
          saveNetwork={saveNetwork} setView={setView}
        />
      </ReactFlowProvider>
    );
  }

  return (
    <div className={styles.container}>
      <ParticleBackground />
      <Navbar>
        <button className="btn-ghost" onClick={() => window.location.href='/api/auth/signout'}>Logout</button>
      </Navbar>
      
      <main className={styles.content}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <h1 className="font-syne" style={{ fontSize: '2.5rem', color: 'var(--white)' }}>NETWORK CREATION HUB</h1>
          <p className={styles.subtitle} style={{ fontSize: '1rem' }}>Deploy a new topology using one of our advanced generation engines.</p>
        </div>

        {/* The 3 Glowy Hub Cards */}
        <div className={styles.glowCardsContainer}>
          <div 
            className={`${styles.glowCard} ${styles.cardCyan}`} 
            onClick={() => setActiveMode(activeMode === 'template' ? null : 'template')}
          >
            <div className={styles.glowIcon}>📚</div>
            <div className={styles.glowTitle}>Quickstart Templates</div>
            <div className={styles.glowDesc}>Load pre-built, realistic enterprise architectures (Hospital, Corporate, ICS) out of the box.</div>
          </div>

          <div 
            className={`${styles.glowCard} ${styles.cardEmerald}`} 
            onClick={() => setActiveMode(activeMode === 'wizard' ? null : 'wizard')}
          >
            <div className={styles.glowIcon}>🧙‍♂️</div>
            <div className={styles.glowTitle}>Architect Wizard</div>
            <div className={styles.glowDesc}>Use our deterministic generator to define industry, scale, and security posture.</div>
          </div>

          <div 
            className={`${styles.glowCard} ${styles.cardViolet}`} 
            onClick={() => setActiveMode(activeMode === 'ai' ? null : 'ai')}
          >
            <div className={styles.glowIcon}>🤖</div>
            <div className={styles.glowTitle}>AI Generator</div>
            <div className={styles.glowDesc}>Describe your ideal network via prompt and let the Groq LLM build the topology.</div>
          </div>
        </div>

        {/* Dynamic Interface Container (Appears below cards) */}
        {activeMode && (
          <div className={styles.interfaceContainer}>
            
            {activeMode === 'template' && (
              <div className="glass-panel" style={{ padding: '30px' }}>
                <h2 className="font-syne" style={{ marginBottom: '20px', color: 'var(--cyan)' }}>Template Library</h2>
                <div className={styles.grid}>
                  {networkTemplates.map(t => (
                    <div key={t.name} className={styles.hubCard} onClick={() => handleTemplateSelect(t)}>
                      <h4>{t.name}</h4>
                      <p style={{fontSize: '0.8rem', color: 'var(--white-dim)', marginTop: '5px'}}>{t.description}</p>
                      <p style={{fontSize: '0.75rem', marginTop: '10px'}}>{t.nodes.length} Nodes | {t.edges.length} Edges</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeMode === 'wizard' && (
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <NetworkWizard onComplete={handleWizardComplete} onCancel={() => setActiveMode(null)} />
              </div>
            )}

            {activeMode === 'ai' && (
              <div className="glass-panel" style={{ padding: '30px', maxWidth: '800px', margin: '0 auto' }}>
                <h2 className="font-syne" style={{ marginBottom: '20px', color: '#c084fc' }}>AI Network Generator</h2>
                <p style={{marginBottom: '15px', color: 'var(--white-dim)'}}>Describe the network you want to build (e.g., "A vulnerable ICS SCADA system with a DMZ")</p>
                <textarea 
                  className={styles.input} 
                  style={{height: '120px', resize: 'none', borderColor: 'rgba(192, 132, 252, 0.4)'}} 
                  value={aiPrompt} 
                  onChange={e => setAiPrompt(e.target.value)} 
                  placeholder="Enter your prompt here..."
                ></textarea>
                <button 
                  className="btn-primary" 
                  style={{width: '100%', marginTop: '20px', background: '#c084fc', borderColor: '#c084fc', color: '#000'}} 
                  onClick={handleAIGenerate}
                  disabled={aiLoading || !aiPrompt.trim()}
                >
                  {aiLoading ? 'Generating...' : 'Build Network'}
                </button>
              </div>
            )}

          </div>
        )}

        {/* Existing User Library */}
        <div style={{ marginTop: '60px', paddingTop: '30px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 className="font-syne" style={{ fontSize: '1.5rem' }}>SAVED NETWORKS</h2>
            <button className="btn-ghost" onClick={() => loadIntoDesigner({nodes:[], edges:[]}, 'New Network', 'custom', '')}>
              + Blank Canvas
            </button>
          </div>
          
          <div className={styles.grid}>
            {networks.map(net => (
              <div key={net._id} className={`glass-panel ${styles.card}`}>
                <div className={styles.badge}>{net.type.toUpperCase()}</div>
                <h2 className="font-syne">{net.name}</h2>
                <p className={styles.desc}>{net.description || 'No description provided.'}</p>
                <div className={styles.stats}>
                  <span>Nodes: {net.nodes?.length || 0}</span>
                  <span>Edges: {net.edges?.length || 0}</span>
                </div>
                <div className={styles.actions}>
                  <button className="btn-ghost" onClick={() => openDesignerForEdit(net)}>Edit</button>
                  <button className="btn-primary" onClick={() => window.location.href=`/simulate/${net._id}`}>Simulate →</button>
                  <button 
                    className="btn-ghost" 
                    style={{ borderColor: 'var(--crimson)', color: 'var(--crimson)' }} 
                    onClick={(e) => handleDeleteNetwork(net._id, e)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
          
          {networks.length === 0 && (
            <p style={{ color: 'var(--white-dim)', textAlign: 'center', padding: '40px 0', fontFamily: '"JetBrains Mono", monospace' }}>
              No saved networks. Select an option from the Creation Hub above to get started.
            </p>
          )}
        </div>

      </main>
    </div>
  );
}