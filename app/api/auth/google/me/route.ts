import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function GET() {
  try {
    console.log('===============================');
    console.log(' [API /me] Request received');
    console.log('===============================');

    
    const cookieStore = await cookies();

    
    const raw = cookieStore.get('iris-user')?.value;
    console.log('Raw cookie value:', raw);

    
    let user = null;
    try {
      user = raw ? JSON.parse(raw) : null;
      console.log(' Parsed user object:', user);
    } catch (err) {
      console.error(' Failed to parse iris-user cookie:', err);
    }

    
    if (!user) {
      console.warn(' No user found in cookies or cookie invalid');
      return NextResponse.json({
        success: false,
        message: 'No user found in cookies',
      });
    }

  
    console.log(' Connection Flags:', {
      drive_connected: !!user.drive_connected,
      calendar_connected: !!user.calendar_connected,
      gmail_connected: !!user.gmail_connected,
      pipedrive_connected: !!user.pipedrive_connected,
    });

    // Build final payload
    const responsePayload = {
      success: true,
      data: {
        ...user,
        email: user.email,
        name: user.name,
        picture: user.picture,
        drive_connected: !!user.drive_connected,
        calendar_connected: !!user.calendar_connected,
        gmail_connected: !!user.gmail_connected,
        pipedrive_connected: !!user.pipedrive_connected,
      },
      message: 'User data fetched successfully',
    };

    console.log(' Returning user data:', responsePayload);
    console.log('===============================');

    return NextResponse.json(responsePayload);
  } catch (err) {
    console.error(' [API /me] Unexpected Error:', err);
    return NextResponse.json(
      { success: false, message: 'Internal server error', error: String(err) },
      { status: 500 }
    );
  }
}
