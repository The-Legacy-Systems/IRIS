import { NextResponse } from 'next/server';
import { pdFetch } from '../../../lib/pipedriveClient';


export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const userId = url.searchParams.get('userId');
    const pipelineId = url.searchParams.get('pipelineId'); // optional param

    if (!userId)
      return NextResponse.json({ success: false, error: 'Missing userId' }, { status: 400 });

    
    const endpoint = pipelineId
       ? `deals/statistics?item_type=deal&start_date=2020-01-01&interval=month&amount=0&pipeline_id=${pipelineId}`
        : 'deals/statistics?item_type=deal&start_date=2020-01-01&interval=month&amount=0';

    console.log(' [GET /stats] Fetching deal statistics for user:', userId);

    const r = await pdFetch(userId, endpoint);
    return NextResponse.json({ success: true, data: r });
  } catch (err: any) {
    console.error(' [GET /stats] Error:', err.message);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
