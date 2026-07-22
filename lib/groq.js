// lib/groq.js
import Groq from "groq-sdk";

// Ensure Groq client is instantiated correctly
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function generateIncidentReport(simData) {
  try {
    const prompt = `You are a Tier 3 Threat Intelligence Analyst. Write a technical incident report based on this Cy-Graph network simulation.
    
    TELEMETRY DATA:
    - Attack Vector: ${simData.attackType ? simData.attackType.toUpperCase() : 'UNKNOWN'}
    - Entry Point: ${simData.compromisedPath && simData.compromisedPath.length > 0 ? simData.compromisedPath[0].nodeLabel : 'UNKNOWN'}
    - Impact: ${simData.totalNodesCompromised}/${simData.totalNodes} nodes compromised (${simData.spreadPercentage}%)
    - Time to Containment: ${simData.duration}ms
    - Observed MITRE ATT&CK Techniques: ${simData.mitreTechniques ? simData.mitreTechniques.join(', ') : 'None'}
    
    REQUIRED STRUCTURE (Markdown):
    ### 1. Executive Summary
    Brief overview of the breach and operational impact.
    ### 2. Kill Chain Analysis
    Detail the spread mechanism. Use a bulleted list to explicitly reference the provided MITRE ATT&CK T-Codes (e.g., "- The attacker utilized SMB/Windows Admin Shares [T1021.002] to pivot...").
    ### 3. Affected Assets
    Analyze the data at risk based on the nodes compromised. Use bullet points for different asset categories.
    ### 4. Remediation & Hardening
    Provide specific, immediate actions to mitigate the identified MITRE techniques. Format this section ENTIRELY as a bulleted list for quick readability.

    Tone: Analytical, precise, enterprise-security focused. No fluff. Use bullet points heavily for readability.`;
    
    // Verbose logging right before the API call to ensure telemetry data isn't undefined
    console.log("=== GROQ API PROMPT DEBUG LOG ===");
    console.log(prompt);
    console.log("=================================");

    const chatCompletion = await groq.chat.completions.create({
      messages: [{ role: "user", content: prompt }],
      model: "llama-3.3-70b-versatile", // Explicitly specifying the required model
      temperature: 0.2,
    });
    
    return chatCompletion.choices[0]?.message?.content || "Report generation failed. Invalid response from AI.";
  } catch (error) {
    // Explicitly log the error properties for backend debugging
    console.error("=== GROQ AI INCIDENT REPORT ERROR ===");
    console.error("Error Status:", error.status);
    console.error("Error Name:", error.name);
    console.error("Error Message:", error.message);
    console.error("=====================================");

    // Return specific error strings rather than a generic failure message
    if (error.status === 401) {
      return "AI API Key Error: The provided GROQ_API_KEY is invalid or missing.";
    } else if (error.status === 408 || error.status === 504 || error.name === 'TimeoutError') {
      return "AI Timeout Error: The Groq API took too long to respond.";
    } else if (error.status === 429) {
      return "AI Rate Limit Error: Too many requests sent to the Groq API.";
    } else if (error.status >= 500) {
      return `AI Server Error: Groq backend returned status ${error.status}.`;
    } else {
      return `AI Generation Failed: ${error.message || "Unknown error"}`;
    }
  }
}