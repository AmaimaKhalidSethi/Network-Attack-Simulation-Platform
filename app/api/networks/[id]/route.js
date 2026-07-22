import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../lib/auth';
import connectToDatabase from '../../../../lib/mongodb';
import Network from '../../../../models/Network';

export async function GET(req, { params }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectToDatabase();
  const network = await Network.findById(params.id);
  
  if (!network) return NextResponse.json({ error: 'Network not found' }, { status: 404 });
  
  // STRICT OWNERSHIP CHECK
  if (network.userId.toString() !== session.user.id) {
    return NextResponse.json({ error: 'Forbidden: Access Denied' }, { status: 403 });
  }

  return NextResponse.json(network);
}

export async function PUT(req, { params }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  
  const data = await req.json();
  await connectToDatabase();
  
  const network = await Network.findById(params.id);
  if (!network) return NextResponse.json({ error: 'Network not found' }, { status: 404 });
  
  // STRICT OWNERSHIP CHECK
  if (network.userId.toString() !== session.user.id) {
    return NextResponse.json({ error: 'Forbidden: Access Denied' }, { status: 403 });
  }

  const updatedNetwork = await Network.findByIdAndUpdate(params.id, data, { new: true });
  return NextResponse.json(updatedNetwork);
}

export async function DELETE(req, { params }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  
  await connectToDatabase();
  
  const network = await Network.findById(params.id);
  if (!network) return NextResponse.json({ error: 'Network not found' }, { status: 404 });
  
  // STRICT OWNERSHIP CHECK
  if (network.userId.toString() !== session.user.id) {
    return NextResponse.json({ error: 'Forbidden: Access Denied' }, { status: 403 });
  }

  await Network.findByIdAndDelete(params.id);
  return NextResponse.json({ success: true, message: 'Network deleted' });
}