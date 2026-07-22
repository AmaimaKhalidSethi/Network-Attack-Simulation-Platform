import { NextResponse } from 'next/server';
import connectToDatabase from '../../../../lib/mongodb';
import User from '../../../../models/User';
import bcrypt from 'bcryptjs';

export async function POST(req) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    await connectToDatabase();
    const existing = await User.findOne({ email });
    if (existing) return NextResponse.json({ error: 'Email in use' }, { status: 400 });
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ email, passwordHash });
    return NextResponse.json({ success: true, id: user._id });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}