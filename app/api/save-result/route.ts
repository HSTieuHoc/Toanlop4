import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const scriptUrl = process.env.GOOGLE_SCRIPT_URL;

    if (!scriptUrl) {
      console.error('Missing GOOGLE_SCRIPT_URL configuration');
      return NextResponse.json({ error: 'Chưa cấu hình link Google Script' }, { status: 500 });
    }

    if (!scriptUrl.startsWith('http')) {
      console.error('Invalid GOOGLE_SCRIPT_URL format:', scriptUrl);
      return NextResponse.json({ 
        error: 'Cấu hình GOOGLE_SCRIPT_URL không hợp lệ. Bạn đang nhập ID của Sheet thay vì URL của Script. Vui lòng kiểm tra lại phần Secrets!' 
      }, { status: 500 });
    }

    // Gửi dữ liệu sang Google Apps Script
    console.log('Sending data to Google Script:', scriptUrl);
    const response = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      redirect: 'follow', // Quan trọng: Google Script thường trả về 302 redirect
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Google Script error response:', errorText);
      throw new Error(`Google Script returned ${response.status}: ${errorText}`);
    }

    const result = await response.json();
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error saving to Google Sheets via Script:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET() {
  try {
    const scriptUrl = process.env.GOOGLE_SCRIPT_URL;
    if (!scriptUrl) throw new Error('Missing GOOGLE_SCRIPT_URL');

    const response = await fetch(scriptUrl + '?action=getLeaderboard', {
      method: 'GET',
      redirect: 'follow',
    });

    if (!response.ok) throw new Error('Failed to fetch leaderboard');
    const result = await response.json();
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error fetching leaderboard:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
