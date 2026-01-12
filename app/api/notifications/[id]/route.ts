import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '../../../lib/supabaseAdmin';


type PatchBody = {
  read?: boolean;
};

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> } 
) {
 
  const { id } = await context.params;

  if (!id) {
    return NextResponse.json(
      { ok: false, error: 'Missing id' },
      { status: 400 }
    );
  }


  let body: PatchBody = {};
  try {
    body = await req.json();
  } catch {
    console.warn(' Failed to parse request body, defaulting to {}');
  }

 
  const read = typeof body.read === 'boolean' ? body.read : true;

  
  const { data, error } = await supabaseAdmin
    .from('notifications')
    .update({ read })
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    console.error('[PATCH /notifications/[id]]', error.message);
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, data });
}
