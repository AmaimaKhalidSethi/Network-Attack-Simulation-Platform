export const networkTemplates = [
  {
    name: "Greenfield Corporate",
    type: "corporate",
    description: "Standard DMZ, Core, Workstations.",
    nodes: [
      { id: "gw-1", type: "custom", data: { label: "Internet Gateway", type: "router", ip: "203.0.113.1", openPorts: ["80", "443"], vulnerabilities: [] } },
      { id: "fw-1", type: "custom", data: { label: "Edge Firewall", type: "firewall", ip: "192.168.1.1", openPorts: [], vulnerabilities: [] } },
      { id: "sw-1", type: "custom", data: { label: "Core Switch", type: "switch", ip: "192.168.1.2", openPorts: ["22"], vulnerabilities: [] } },
      { id: "srv-web", type: "custom", data: { label: "Web Server (DMZ)", type: "server", ip: "192.168.1.10", openPorts: ["80", "443", "22"], vulnerabilities: ["CVE-2021-41773"] } },
      { id: "srv-ad", type: "custom", data: { label: "Active Directory", type: "server", ip: "192.168.2.10", openPorts: ["389", "53", "88"], vulnerabilities: ["ZeroLogon (CVE-2020-1472)"] } },
      { id: "ws-1", type: "custom", data: { label: "CEO Laptop", type: "workstation", ip: "192.168.3.50", openPorts: ["3389"], vulnerabilities: [] } },
      { id: "ws-2", type: "custom", data: { label: "HR Desktop", type: "workstation", ip: "192.168.3.51", openPorts: ["445", "3389"], vulnerabilities: [] } },
      { id: "ws-3", type: "custom", data: { label: "Dev Workstation", type: "workstation", ip: "192.168.3.52", openPorts: ["22", "3389"], vulnerabilities: [] } }
    ],
    edges: [
      { id: "e1", source: "gw-1", target: "fw-1", type: "smoothstep" },
      { id: "e2", source: "fw-1", target: "srv-web", type: "smoothstep" },
      { id: "e3", source: "fw-1", target: "sw-1", type: "smoothstep" },
      { id: "e4", source: "sw-1", target: "srv-ad", type: "smoothstep" },
      { id: "e5", source: "sw-1", target: "ws-1", type: "smoothstep" },
      { id: "e6", source: "sw-1", target: "ws-2", type: "smoothstep" },
      { id: "e7", source: "sw-1", target: "ws-3", type: "smoothstep" }
    ]
  },
  {
    name: "Metro General Hospital",
    type: "healthcare",
    description: "Clinical VLANs, vulnerable IoT MRI machines.",
    nodes: [
      { id: "rt-1", type: "custom", data: { label: "Main Router", type: "router", ip: "10.0.0.1", openPorts: ["22"], vulnerabilities: [] } },
      { id: "fw-core", type: "custom", data: { label: "Core Firewall", type: "firewall", ip: "10.0.0.2", openPorts: [], vulnerabilities: [] } },
      { id: "sw-clinical", type: "custom", data: { label: "Clinical Switch", type: "switch", ip: "10.1.0.1", openPorts: [], vulnerabilities: [] } },
      { id: "db-ehr", type: "custom", data: { label: "EHR Database", type: "database", ip: "10.1.0.50", openPorts: ["1433"], vulnerabilities: [] } },
      { id: "ws-nurse1", type: "custom", data: { label: "Nurse Station A", type: "workstation", ip: "10.2.0.15", openPorts: ["445"], vulnerabilities: ["MS17-010"] } },
      { id: "ws-nurse2", type: "custom", data: { label: "Nurse Station B", type: "workstation", ip: "10.2.0.16", openPorts: ["445"], vulnerabilities: [] } },
      { id: "iot-mri", type: "custom", data: { label: "MRI Scanner", type: "iot", ip: "10.3.0.100", openPorts: ["8080", "21", "23"], vulnerabilities: ["CVE-2024-21762", "Default Credentials"] } },
      { id: "iot-infusion", type: "custom", data: { label: "Infusion Pump", type: "iot", ip: "10.3.0.101", openPorts: ["80"], vulnerabilities: ["CVE-2019-12255"] } }
    ],
    edges: [
      { id: "h1", source: "rt-1", target: "fw-core", type: "smoothstep" },
      { id: "h2", source: "fw-core", target: "sw-clinical", type: "smoothstep" },
      { id: "h3", source: "sw-clinical", target: "db-ehr", type: "smoothstep" },
      { id: "h4", source: "sw-clinical", target: "ws-nurse1", type: "smoothstep" },
      { id: "h5", source: "sw-clinical", target: "ws-nurse2", type: "smoothstep" },
      { id: "h6", source: "sw-clinical", target: "iot-mri", type: "smoothstep" },
      { id: "h7", source: "sw-clinical", target: "iot-infusion", type: "smoothstep" }
    ]
  },
  {
    name: "State University",
    type: "education",
    description: "Admin VLAN, vulnerable Student Wi-Fi.",
    nodes: [
      { id: "gw-campus", type: "custom", data: { label: "Campus Gateway", type: "router", ip: "128.10.0.1", openPorts: ["80", "443"], vulnerabilities: [] } },
      { id: "fw-campus", type: "custom", data: { label: "Campus Firewall", type: "firewall", ip: "172.16.0.1", openPorts: [], vulnerabilities: [] } },
      { id: "sw-admin", type: "custom", data: { label: "Admin Switch", type: "switch", ip: "172.16.1.1", openPorts: ["22"], vulnerabilities: [] } },
      { id: "sw-student", type: "custom", data: { label: "Student Wi-Fi Switch", type: "switch", ip: "172.16.2.1", openPorts: [], vulnerabilities: ["CVE-2017-13077 (KRACK)"] } },
      { id: "srv-grades", type: "custom", data: { label: "Grading System", type: "server", ip: "172.16.1.10", openPorts: ["443", "8443"], vulnerabilities: ["CVE-2021-44228 (Log4Shell)"] } },
      { id: "db-student", type: "custom", data: { label: "Student Records", type: "database", ip: "172.16.1.20", openPorts: ["5432"], vulnerabilities: [] } },
      { id: "ws-admin", type: "custom", data: { label: "Admin Workstation", type: "workstation", ip: "172.16.1.50", openPorts: ["3389"], vulnerabilities: [] } },
      { id: "ws-student1", type: "custom", data: { label: "Student Laptop 1", type: "workstation", ip: "172.16.2.100", openPorts: ["445", "135"], vulnerabilities: ["CVE-2019-0708 (BlueKeep)"] } },
      { id: "ws-student2", type: "custom", data: { label: "Student Phone", type: "workstation", ip: "172.16.2.101", openPorts: [], vulnerabilities: [] } }
    ],
    edges: [
      { id: "u1", source: "gw-campus", target: "fw-campus", type: "smoothstep" },
      { id: "u2", source: "fw-campus", target: "sw-admin", type: "smoothstep" },
      { id: "u3", source: "fw-campus", target: "sw-student", type: "smoothstep" },
      { id: "u4", source: "sw-admin", target: "srv-grades", type: "smoothstep" },
      { id: "u5", source: "sw-admin", target: "db-student", type: "smoothstep" },
      { id: "u6", source: "sw-admin", target: "ws-admin", type: "smoothstep" },
      { id: "u7", source: "sw-student", target: "ws-student1", type: "smoothstep" },
      { id: "u8", source: "sw-student", target: "ws-student2", type: "smoothstep" }
    ]
  }
];
