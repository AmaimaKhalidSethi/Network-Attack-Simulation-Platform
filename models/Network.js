import mongoose from 'mongoose';
const NodeSchema = new mongoose.Schema({
  id: String,
  label: String,
  type: String,
  ip: String,
  os: String,
  openPorts: [String],
  vulnerabilities: [String],
  compromised: { type: Boolean, default: false },
  position: { x: Number, y: Number }
});
const EdgeSchema = new mongoose.Schema({
  id: String, source: String, target: String, type: String, bandwidth: String, encrypted: Boolean
});
const NetworkSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  name: String,
  type: String,
  description: String,
  nodes: [NodeSchema],
  edges: [EdgeSchema],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});
export default mongoose.models.Network || mongoose.model('Network', NetworkSchema);