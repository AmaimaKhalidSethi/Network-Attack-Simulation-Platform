import mongoose from 'mongoose';
const PathSchema = new mongoose.Schema({
  nodeId: String, nodeLabel: String, timestamp: Number, method: String
});
const SimulationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  networkId: { type: mongoose.Schema.Types.ObjectId, ref: 'Network' },
  networkSnapshot: Object,
  attackType: String,
  entryNodeId: String,
  compromisedPath: [PathSchema],
  totalNodesCompromised: Number,
  totalNodes: Number,
  spreadPercentage: Number,
  incidentReport: String,
  duration: Number,
  mitreTechniques: [String],
  createdAt: { type: Date, default: Date.now }
});
export default mongoose.models.Simulation || mongoose.model('Simulation', SimulationSchema);