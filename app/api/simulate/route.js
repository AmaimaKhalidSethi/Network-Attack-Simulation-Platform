import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../lib/auth';
import connectToDatabase from '../../../lib/mongodb';
import Simulation from '../../../models/Simulation';
import Network from '../../../models/Network';
import { runSimulation } from '../../../lib/simulate';
import { generateIncidentReport } from '../../../lib/groq';

const VALID_ATTACKS = new Set(["ransomware", "ddos", "data_breach", "lateral_movement", "phishing"]);

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    
    // We expect networkState from the frontend so the backend BFS sees any Blue Team patches!
    const { networkId, entryNodeId, attackType, networkState } = await req.json();
    
    // INPUT VALIDATION: Prevent AI Prompt Injection
    if (!VALID_ATTACKS.has(attackType)) {
      console.warn(`[SIMULATION WARNING] Invalid attack vector attempted: ${attackType}`);
      return NextResponse.json({ error: 'Invalid attack vector specified.' }, { status: 400 });
    }

    await connectToDatabase();
    
    let network = networkState;
    if (!network) {
      network = await Network.findById(networkId);
      if (!network) return NextResponse.json({ error: 'Network not found' }, { status: 404 });
    }
    
    // IDOR PREVENTION
    const ownerId = network.userId ? network.userId.toString() : null;
    if (ownerId && ownerId !== session.user.id) {
      console.warn(`[SIMULATION WARNING] IDOR attempt by user ${session.user.id} on network ${networkId}`);
      return NextResponse.json({ error: 'Forbidden: Access Denied' }, { status: 403 });
    }
    
    // 1. Run the deterministic BFS simulation
    console.log(`[SIMULATION INFO] Starting simulation for network ${networkId} via entry ${entryNodeId}`);
    const simResult = runSimulation(network, entryNodeId, attackType);
    
    // 2. Generate the AI Incident Report (awaiting the async Groq call)
    console.log(`[SIMULATION INFO] Requesting Groq AI Incident Report...`);
    const incidentReport = await generateIncidentReport({ attackType, ...simResult });
    console.log(`[SIMULATION INFO] Groq AI Incident Report received.`);
    
    // 3. Save simulation results to DB
    const simulation = await Simulation.create({
      userId: session.user.id,
      networkId,
      networkSnapshot: network,
      attackType,
      entryNodeId,
      ...simResult,
      incidentReport
    });
    
    // 4. Ensure incidentReport is successfully attached to the returned payload
    return NextResponse.json({ simulation, simResult, incidentReport });

  } catch (error) {
    console.error("=== SIMULATION ROUTE ERROR ===");
    console.error(error);
    console.error("==============================");
    return NextResponse.json({ error: 'Internal Server Error during simulation.' }, { status: 500 });
  }
}