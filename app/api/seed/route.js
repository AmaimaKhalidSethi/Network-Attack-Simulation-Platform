import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../lib/auth';
import connectToDatabase from '../../../lib/mongodb';
import Network from '../../../models/Network';

export async function GET(req) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  
  await connectToDatabase();
  await Network.deleteMany({ userId: session.user.id });

  const templates = [
    {
      userId: session.user.id,
      name: "Greenfield Corp",
      type: "corporate",
      description: "Standard corporate perimeter with DMZ and internal AD.",
      nodes: [
        { id: "gw-1", label: "Internet Gateway", type: "gateway", ip: "203.0.113.1", position: { x: 400, y: 50 }, compromised: false },
        { id: "fw-1", label: "Edge Firewall", type: "firewall", ip: "192.168.0.1", position: { x: 400, y: 150 }, compromised: false },
        { id: "web-1", label: "Web Server", type: "server", ip: "192.168.1.10", openPorts: ["80", "443", "22"], vulnerabilities: ["CVE-2024-2961"], position: { x: 250, y: 250 }, compromised: true },
        { id: "db-1", label: "Database", type: "database", ip: "192.168.2.50", openPorts: ["3306"], vulnerabilities: ["CVE-2024-3094"], position: { x: 250, y: 350 }, compromised: false },
        { id: "ws-1", label: "HR Workstation", type: "workstation", ip: "192.168.3.101", openPorts: ["3389", "445"], vulnerabilities: [], position: { x: 550, y: 250 }, compromised: false }
      ],
      edges: [
        { id: "e1", source: "gw-1", target: "fw-1", type: "wired" },
        { id: "e2", source: "fw-1", target: "web-1", type: "wired" },
        { id: "e3", source: "web-1", target: "db-1", type: "wired" },
        { id: "e4", source: "fw-1", target: "ws-1", type: "wired" }
      ]
    },
    {
      userId: session.user.id,
      name: "City Hospital",
      type: "hospital",
      description: "Clinical network with vulnerable IoT medical devices.",
      nodes: [
        { id: "fw-1", label: "Core Firewall", type: "firewall", ip: "10.0.0.1", position: { x: 300, y: 100 }, compromised: false },
        { id: "ehr-1", label: "EHR Server", type: "server", ip: "10.0.1.10", openPorts: ["443", "8080"], vulnerabilities: ["CVE-2024-3094"], position: { x: 150, y: 250 }, compromised: false },
        { id: "iot-1", label: "MRI Scanner", type: "iot", ip: "10.0.2.5", openPorts: ["23"], vulnerabilities: ["CVE-2024-21762"], position: { x: 450, y: 250 }, compromised: false }
      ],
      edges: [
        { id: "e1", source: "fw-1", target: "ehr-1", type: "wired" },
        { id: "e2", source: "fw-1", target: "iot-1", type: "wired" }
      ]
    }
  ];

  await Network.insertMany(templates);
  return NextResponse.json({ success: true, message: "Templates seeded successfully" });
}