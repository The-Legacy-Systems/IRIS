import { NextRequest, NextResponse } from "next/server";
import { createClient } from '@supabase/supabase-js';
import { v4 as uuidv4 } from "uuid";
import {cookies} from "next/headers";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);



export async function GET(
  _: NextRequest,
  { params }: { params: { id: string } }
) {
    const store = await cookies(); 
    const raw = store.get('iris-user')?.value;
     
    if (!raw) throw new Error('Not signed in. Missing iris-user cookie.');
    
    
    const parsed = JSON.parse(raw);
    if (!parsed?.id) throw new Error('Invalid iris-user cookie');

  const { data, error } = await supabase
    .from("agent_users")
    .select("*")
    .eq("id", parsed.id)
    .single();

  if (error)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json(data);
}


export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const store = await cookies(); 
    const raw = store.get('iris-user')?.value;
     
    if (!raw) throw new Error('Not signed in. Missing iris-user cookie.');
    
    
    const parsed = JSON.parse(raw);
    if (!parsed?.id) throw new Error('Invalid iris-user cookie');
    const formData = await req.formData();

    const updateData: any = {};

    ["name", "email", "agent_name", "user_id"].forEach((key) => {
      const val = formData.get(key);
      if (val !== null) updateData[key] = val;
    });

    const imageFile = formData.get("avatar") as File | null;

    if (imageFile) {
      const buffer = Buffer.from(await imageFile.arrayBuffer());
      const ext = imageFile.name.split(".").pop();
      const fileName = `${uuidv4()}.${ext}`;

      const { error } = await supabase.storage
        .from("agent-images")
        .upload(fileName, buffer, {
          contentType: imageFile.type,
        });

      if (error) throw error;

      const { data } = supabase.storage
        .from("agent-images")
        .getPublicUrl(fileName);

      updateData.image = data.publicUrl;
    }

    const { data, error } = await supabase
      .from("agent_users")
      .update(updateData)
      .eq("id", parsed.id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err.message },
      { status: 500 }
    );
  }
}


export async function DELETE(
  _: NextRequest,
  { params }: { params: { id: string } }
) {
    const store = await cookies(); 
    const raw = store.get('iris-user')?.value;
     
    if (!raw) throw new Error('Not signed in. Missing iris-user cookie.');
    
    
    const parsed = JSON.parse(raw);
    if (!parsed?.id) throw new Error('Invalid iris-user cookie');
  const { error } = await supabase
    .from("agent_users")
    .delete()
    .eq("id", parsed.id);

  if (error)
    return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true });
}



export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const store = await cookies(); 
    const raw = store.get('iris-user')?.value;
     
    if (!raw) throw new Error('Not signed in. Missing iris-user cookie.');
    
    
    const parsed = JSON.parse(raw);
    if (!parsed?.id) throw new Error('Invalid iris-user cookie');
    const formData = await req.formData();

    const name = formData.get("name") as string | null;
    const email = formData.get("email") as string | null;
    const agent_name = formData.get("agent_name") as string | null;
    const imageFile = formData.get("avatar") as File | null;

    let imageUrl: string | null = null;

    if (imageFile) {
      const buffer = Buffer.from(await imageFile.arrayBuffer());
      const ext = imageFile.name.split(".").pop();
      const fileName = `${uuidv4()}.${ext}`;

      const { error } = await supabase.storage
        .from("agent-images")
        .upload(fileName, buffer, {
          contentType: imageFile.type,
        });

      if (error) throw error;

      const { data } = supabase.storage
        .from("agent-images")
        .getPublicUrl(fileName);

      imageUrl = data.publicUrl;
    }

   
    const { id } = parsed.id;

    const { data, error } = await supabase
      .from("agent_users")
      .insert([
        {
          name,
          email,
          agent_name,
          id, 
          image: imageUrl,
        },
      ])
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ success: true, data }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err.message },
      { status: 500 }
    );
  }
}