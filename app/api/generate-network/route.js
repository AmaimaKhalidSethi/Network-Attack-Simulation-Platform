import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../lib/auth';
import Groq from 'groq-sdk';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const extractJSON = (text) => {
  try {
    const firstBrace = text.indexOf('{');
    const lastBrace = text.lastIndexOf('}');
    if (firstBrace === -1 || lastBrace === -1 || lastBrace < firstBrace) {
      throw new Error("No JSON object found in the AI response string.");
    }
    const jsonStr = text.substring(firstBrace, lastBrace + 1);
    return JSON.parse(jsonStr);
  } catch (error) {
    throw new Error(`Failed to extract or parse JSON: ${error.message}`);
  }
};

const ensureValidLayout = (nodes) => {
  if (!Array.isArray(nodes)) return [];
  return nodes.map((node, index) => {
    const hasInvalidPos = !node.position || (node.position.x === 0 && node.position.y === 0);
    if (hasInvalidPos) {
      return {
        ...node,
        position: {
          x: 100 + (index * 200) + (Math.random() * 50 - 25),
          y: 100 + ((index % 3) * 150) + (Math.random() * 50 - 25)
        }
      };
    }
    return node;
  });
};

const FALLBACK_TOPOLOGY = {
  networkName: "Fallback Topology (Generation Failed)",
  nodes: [
    { id: "node-1", type: "custom", position: { x: 100, y: 100 }, data: { label: "Gateway", type: "router", ip: "192.168.1.1", vulnerabilities: [], openPorts: ["80", "443"] } },
    { id: "node-2", type: "custom", position: { x: 300, y: 100 }, data: { label: "Firewall", type: "firewall", ip: "192.168.1.2", vulnerabilities: [], openPorts: [] } },
    { id: "node-3", type: "custom", position: { x: 500, y: 100 }, data: { label: "Internal Server", type: "server", ip: "192.168.1.10", vulnerabilities: ["CVE-1234"], openPorts: ["22", "80"] } }
  ],
  edges: [
    { id: "e1-2", source: "node-1", target: "node-2", type: "smoothstep" },
    { id: "e2-3", source: "node-2", target: "node-3", type: "smoothstep" }
  ],
  error: "AI Generation failed. Loaded fallback network."
};

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { prompt } = await req.json();
    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    const systemPrompt = `You are a headless network architecture API. Your ONLY purpose is to output valid, minified JSON. Do not include markdown formatting, backticks, or conversational text. Output a JSON object with exactly two top-level keys: nodes and edges.

STRICT JSON SCHEMA REQUIRED:
{
  "networkName": "string",
  "nodes": [
    {
      "id": "string (unique)",
      "type": "custom",
      "position": {
        "x": number,
        "y": number
      },
      "data": {
        "label": "string",
        "type": "router | firewall | switch | server | database | workstation | iot",
        "ip": "string (valid ipv4)",
        "vulnerabilities": ["string (e.g. CVEs)"],
        "openPorts": ["string (e.g. '80', '443')"]
      }
    }
  ],
  "edges": [
    {
      "id": "string (unique)",
      "source": "string (node id)",
      "target": "string (node id)",
      "type": "smoothstep"
    }
  ]
}

RULES:
- Ensure valid logical connections (e.g., Internet -> Firewall -> Switch -> Servers).
- Every node must strictly have 'id', 'type': 'custom', 'position', and 'data' fields.
- Edges must strictly use valid source and target IDs corresponding to generated nodes.`;

    const chatCompletion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt }
      ],
      model: "llama-3.3-70b-versatile",
      temperature: 0.1, // Highly deterministic
      response_format: { type: "json_object" }
    });

    const aiResponseText = chatCompletion.choices[0]?.message?.content;
    
    if (!aiResponseText) {
      throw new Error("Empty response received from Groq LLM.");
    }

    let networkData;
    try {
      networkData = extractJSON(aiResponseText);
    } catch (parseError) {
      console.error("[AI GENERATOR PARSE ERROR]", parseError.message);
      console.error("RAW AI OUTPUT:", aiResponseText);
      throw parseError; // Propagate to outer catch
    }

    // Process nodes to ensure they have valid coordinates so React Flow does not crash or stack them
    networkData.nodes = ensureValidLayout(networkData.nodes || []);
    
    // Ensure edges array exists
    networkData.edges = networkData.edges || [];

    return NextResponse.json(networkData);

  } catch (error) {
    console.error("=== AI NETWORK GENERATION ERROR ===");
    console.error(error);
    console.error("===================================");
    
    // Return the fallback 3-node topology to prevent frontend crashes
    return NextResponse.json(FALLBACK_TOPOLOGY, { status: 500 });
  }
}
