/**
 * Min-Priority Queue implemented via a Binary Min-Heap.
 * Provides O(log N) enqueue and dequeue operations.
 */
class MinPriorityQueue {
  constructor() {
    this.heap = [];
  }

  enqueue(element, priority) {
    const node = { element, priority };
    this.heap.push(node);
    this._bubbleUp(this.heap.length - 1);
  }

  dequeue() {
    const min = this.heap[0];
    const end = this.heap.pop();
    if (this.heap.length > 0) {
      this.heap[0] = end;
      this._sinkDown(0);
    }
    return min ? min.element : null;
  }

  isEmpty() {
    return this.heap.length === 0;
  }

  _bubbleUp(index) {
    const node = this.heap[index];
    while (index > 0) {
      const parentIndex = Math.floor((index - 1) / 2);
      const parent = this.heap[parentIndex];
      if (node.priority >= parent.priority) break;
      this.heap[index] = parent;
      this.heap[parentIndex] = node;
      index = parentIndex;
    }
  }

  _sinkDown(index) {
    const length = this.heap.length;
    const node = this.heap[index];
    while (true) {
      let leftChildIdx = 2 * index + 1;
      let rightChildIdx = 2 * index + 2;
      let leftChild, rightChild;
      let swap = null;

      if (leftChildIdx < length) {
        leftChild = this.heap[leftChildIdx];
        if (leftChild.priority < node.priority) {
          swap = leftChildIdx;
        }
      }
      if (rightChildIdx < length) {
        rightChild = this.heap[rightChildIdx];
        if (
          (swap === null && rightChild.priority < node.priority) ||
          (swap !== null && rightChild.priority < leftChild.priority)
        ) {
          swap = rightChildIdx;
        }
      }
      if (swap === null) break;
      this.heap[index] = this.heap[swap];
      this.heap[swap] = node;
      index = swap;
    }
  }
}

// MITRE ATT&CK Mapping Dictionary
const MITRE_MAPPINGS = {
  ransomware: {
    base: { code: "T1486", name: "Data Encrypted for Impact" },
    ports: {
      "445": { code: "T1021.002", name: "SMB/Windows Admin Shares" },
      "3389": { code: "T1021.001", name: "Remote Desktop Protocol" }
    }
  },
  lateral_movement: {
    ports: {
      "445": { code: "T1550.002", name: "Pass the Hash / SMB Relay" },
      "22": { code: "T1021.004", name: "SSH" },
      "3389": { code: "T1021.001", name: "Remote Desktop Protocol" },
      "389": { code: "T1059.001", name: "PowerShell / LDAP Query" }
    },
    default: { code: "T1210", name: "Exploitation of Remote Services" }
  },
  data_breach: {
    db: { code: "T1565.001", name: "Data Manipulation: Stored Data" },
    server: { code: "T1190", name: "Exploit Public-Facing Application" },
    default: { code: "T1040", name: "Network Sniffing" }
  },
  ddos: {
    default: { code: "T1498", name: "Network Denial of Service" }
  },
  phishing: {
    default: { code: "T1566", name: "Phishing" }
  }
};

function determineTTP(attackType, targetNode) {
  if (targetNode.vulnerabilities && targetNode.vulnerabilities.length > 0) {
    return {
      code: "T1190",
      name: "Exploit Public-Facing Application",
      method: `Exploited known vulnerability (${targetNode.vulnerabilities[0]})`
    };
  }

  const attackMap = MITRE_MAPPINGS[attackType];
  
  if (attackMap && targetNode.openPorts && targetNode.openPorts.length > 0) {
    for (let port of targetNode.openPorts) {
      if (attackMap.ports && attackMap.ports[port]) {
        const ttp = attackMap.ports[port];
        return {
          code: ttp.code,
          name: ttp.name,
          method: `${ttp.name} via Port ${port}`
        };
      }
    }
  }

  if (attackType === 'data_breach') {
    const ttp = targetNode.type === 'database' ? attackMap.db : attackMap.server;
    return { code: ttp.code, name: ttp.name, method: ttp.name };
  }

  const defaultTtp = attackMap?.default || attackMap?.base;
  if (defaultTtp) {
    return { code: defaultTtp.code, name: defaultTtp.name, method: defaultTtp.name };
  }

  return { code: "T1106", name: "Native API", method: "Generic execution" };
}

export function runSimulation(network, entryNodeId, attackType) {
  const nodes = network.nodes;
  const edges = network.edges;
  
  const rules = {
    ransomware: { ports: ["445", "3389"], bypassFirewall: false },
    ddos: { ports: [], bypassFirewall: true },
    data_breach: { targetTypes: ["server", "database"], bypassFirewall: false },
    lateral_movement: { bypassFirewall: false },
    phishing: { targetTypes: ["workstation"], bypassFirewall: false }
  };
  
  const rule = rules[attackType];
  
  // Pre-compute node lookups for O(1) access
  const nodeMap = new Map(nodes.map(n => [n.id, n]));
  const adj = new Map();
  nodes.forEach(n => adj.set(n.id, []));
  
  edges.forEach(e => {
    if(adj.has(e.source) && adj.has(e.target)) {
      adj.get(e.source).push({ to: e.target, edgeId: e.id });
      adj.get(e.target).push({ to: e.source, edgeId: e.id });
    }
  });

  // Initialize Min-Priority Queue
  const pq = new MinPriorityQueue();
  pq.enqueue({ id: entryNodeId, time: 0 }, 0);
  
  let compromisedPath = [];
  let blockedEdges = [];
  let visited = new Set([entryNodeId]);
  let usedMitreCodes = new Set();
  
  const entryNode = nodeMap.get(entryNodeId);
  if(entryNode) {
    const initialTTP = attackType === 'phishing' ? MITRE_MAPPINGS.phishing.default : { code: "T1190", name: "Exploit Public-Facing Application" };
    usedMitreCodes.add(initialTTP.code);
    compromisedPath.push({ 
      nodeId: entryNodeId, 
      nodeLabel: entryNode.label, 
      timestamp: 0, 
      method: `Initial Compromise (${initialTTP.code})` 
    });
  }

  let currentTime = 0;

  while (!pq.isEmpty()) {
    const curr = pq.dequeue();
    const currNode = nodeMap.get(curr.id);
    if (!currNode) continue;
    
    const neighbors = adj.get(curr.id) || [];
    
    for (let neighbor of neighbors) {
      if (visited.has(neighbor.to)) continue;
      
      const targetNode = nodeMap.get(neighbor.to);
      if (!targetNode) continue;
      
      if (targetNode.type === "firewall" && !rule.bypassFirewall) {
        blockedEdges.push(neighbor.edgeId);
        continue;
      }

      if (attackType === "data_breach" && !rule.targetTypes.includes(targetNode.type) && targetNode.type !== "router") continue;
      if (attackType === "phishing" && !rule.targetTypes.includes(targetNode.type) && targetNode.type !== "router") continue;

      let chance = (targetNode.vulnerabilities && targetNode.vulnerabilities.length > 0) ? 0.8 : 0.4;
      
      if (Math.random() <= chance) {
        visited.add(targetNode.to);
        const hopTime = curr.time + 800 + Math.floor(Math.random() * 400);
        currentTime = Math.max(currentTime, hopTime);
        
        const ttp = determineTTP(attackType, targetNode);
        usedMitreCodes.add(ttp.code);
        
        compromisedPath.push({ 
          nodeId: targetNode.id, 
          nodeLabel: targetNode.label, 
          timestamp: hopTime, 
          method: `${ttp.method} [${ttp.code}]` 
        });
        
        // Enqueue the newly compromised node with its hopTime as priority
        pq.enqueue({ id: targetNode.id, time: hopTime }, hopTime);
      } else {
         blockedEdges.push(neighbor.edgeId);
      }
    }
  }

  return {
    compromisedPath,
    blockedEdges,
    totalNodesCompromised: compromisedPath.length,
    totalNodes: nodes.length,
    spreadPercentage: Math.round((compromisedPath.length / nodes.length) * 100),
    duration: currentTime,
    mitreTechniques: Array.from(usedMitreCodes)
  };
}