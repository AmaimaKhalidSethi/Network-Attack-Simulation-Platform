# Cy-Graph: Network Attack Simulation Platform

Cy-Graph is a production-ready, dark-ops themed Next.js web application designed for cybersecurity education. It allows users to define enterprise network topologies, select vulnerability entry points, launch simulated attacks (like Ransomware, DDoS, and Lateral Movement), and visualize the spread in real-time.

## Tech Stack

*   **Framework:** Next.js 14 (App Router)
*   **Language:** JavaScript (Node.js / React)
*   **Styling:** Pure CSS Modules (Glassmorphism aesthetic)
*   **Database:** MongoDB Atlas via Mongoose
*   **Authentication:** NextAuth.js (Credentials Provider + bcryptjs)
*   **Visualization:** React Flow
*   **AI Integration:** Groq SDK (llama3-70b-8192)

## Prerequisites

Before running this project, ensure you have the following installed and configured:
*   Node.js (v18.17 or higher)
*   A MongoDB Atlas Cluster (Free tier is sufficient)
*   A Groq API Account

## Environment Setup

Create a `.env.local` file in the root directory of the project and add the following variables. **Never commit this file to version control.**

```env
# MongoDB Connection String
MONGODB_URI="mongodb+srv://<username>:<password>@cluster.mongodb.net/cy-graph?retryWrites=true&w=majority"

# NextAuth Configuration
NEXTAUTH_URL="http://localhost:3000"
# Generate a secret using: openssl rand -base64 32
NEXTAUTH_SECRET="your_generated_random_string_here"

# Groq API Key for AI Incident Reports
GROQ_API_KEY="gsk_your_groq_api_key_here"