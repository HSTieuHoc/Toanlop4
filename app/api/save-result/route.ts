import { NextResponse } from 'next/server';
import crypto from 'crypto';

const hashPassword = (password: string) => {
  return crypto.createHash('sha256').update(password).digest('hex');
};

// Mật khẩu admin mặc định đã được hash (sha256 của "123456")
const ADMIN_HASH = hashPassword('123456');

export async function POST(req: Request) {
  try {
    const body = await req.json();
    
    // 1. Kiểm tra cấu hình Script
    const scriptUrl = process.env.GOOGLE_SCRIPT_URL;

    // 2. Xử lý Login (Ưu tiên Script nếu có)
    if (body.action === 'login') {
      if (scriptUrl) {
        // Sẽ xử lý ở phần fetch bên dưới
      } else if (body.username === 'admin' && hashPassword(body.password) === ADMIN_HASH) {
        return NextResponse.json({
          success: true,
          username: 'admin',
          role: 'admin',
          message: 'Đăng nhập thành công (Chế độ dự phòng)'
        });
      }
    }

    // 3. Xử lý Get Accounts (Ưu tiên Script nếu có)
    if (body.action === 'getAccounts' && !scriptUrl) {
      return NextResponse.json({
        success: true,
        accounts: [
          { username: 'admin', role: 'admin' }
        ]
      });
    }

    // 4. Xử lý Get Questions (Ưu tiên Script nếu có)
    if (body.action === 'getQuestions' && !scriptUrl) {
      return NextResponse.json({
        success: true,
        questions: [
          {
            id: 1,
            topic: 'Đọc, viết số tự nhiên',
            text: 'Số "Bốn mươi triệu không trăm linh năm nghìn hai trăm mười" được viết là:',
            options: ['40 005 210', '40 050 210', '4 005 210', '40 500 210'],
            answer: '40 005 210',
            hint: 'Hãy chú ý lớp triệu là 40, lớp nghìn là 005 và lớp đơn vị là 210 nhé!',
            explanation: 'Số này gồm 40 triệu, 005 nghìn và 210 đơn vị. Viết là 40 005 210.',
            type: 'multiple-choice'
          }
        ]
      });
    }

    // 5. Xử lý Get Config (Ưu tiên Script nếu có)
    if (body.action === 'getConfig' && !scriptUrl) {
      return NextResponse.json({
        success: true,
        config: { questionCount: '5' }
      });
    }

    // Mã hóa mật khẩu nếu có trong body (cho các hành động tạo/đổi mật khẩu/login)
    // Lưu ý: Nếu dùng Script, mật khẩu sẽ được lưu dưới dạng Hash
    if (body.password) {
      body.password = hashPassword(body.password);
    }
    if (body.newPassword) {
      body.newPassword = hashPassword(body.newPassword);
    }

    if (!scriptUrl) {
      if (body.action === 'save' || body.action === 'saveQuestions' || body.action === 'createAccount' || body.action === 'deleteAccount' || body.action === 'changePassword') {
        console.error('Missing GOOGLE_SCRIPT_URL configuration');
        return NextResponse.json({ error: 'Chưa cấu hình link Google Script. Vui lòng dán URL Web App vào phần Secrets.' }, { status: 500 });
      }
      return NextResponse.json({ error: 'Hành động không được hỗ trợ khi chưa có Script' }, { status: 400 });
    }

    if (!scriptUrl.startsWith('http')) {
      console.error('Invalid GOOGLE_SCRIPT_URL format:', scriptUrl);
      return NextResponse.json({ 
        error: 'Cấu hình GOOGLE_SCRIPT_URL không hợp lệ. Bạn đang nhập ID của Sheet thay vì URL của Script. Vui lòng kiểm tra lại phần Secrets!' 
      }, { status: 500 });
    }

    // Gửi dữ liệu sang Google Apps Script
    console.log('Sending data to Google Script:', scriptUrl);
    try {
      const response = await fetch(scriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        redirect: 'follow',
      });

      const contentType = response.headers.get('content-type');
      const responseText = await response.text();

      if (response.ok) {
        if (contentType && contentType.includes('application/json')) {
          try {
            const result = JSON.parse(responseText);
            return NextResponse.json(result);
          } catch (e) {
            console.error('Failed to parse JSON from Google Script:', responseText);
            throw new Error('Google Script trả về dữ liệu không phải JSON hợp lệ. Vui lòng kiểm tra lại mã Google Script.');
          }
        } else {
          console.error('Google Script returned non-JSON response:', responseText);
          // Nếu là HTML, có thể là trang lỗi của Google hoặc trang đăng nhập
          if (responseText.includes('<!DOCTYPE html>') || responseText.includes('<html')) {
            throw new Error('Google Script trả về trang HTML thay vì JSON. Có thể URL chưa đúng hoặc Script chưa được phân quyền "Anyone".');
          }
          return NextResponse.json({ success: true, message: 'Dữ liệu đã được gửi nhưng phản hồi không phải JSON', raw: responseText });
        }
      }
      
      console.error('Google Script error response:', responseText);
      throw new Error(`Google Script returned ${response.status}: ${responseText.substring(0, 200)}...`);
    } catch (fetchError: any) {
      console.error('Fetch error to Google Script:', fetchError);
      throw fetchError;
    }
  } catch (error: any) {
    console.error('Error saving to Google Sheets via Script:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET() {
  try {
    const scriptUrl = process.env.GOOGLE_SCRIPT_URL;
    if (!scriptUrl) {
      // Fallback data if script is not configured
      return NextResponse.json({
        result: 'success',
        data: [
          { name: 'Học sinh mẫu', score: 100, time: 120, date: new Date().toLocaleDateString('vi-VN') }
        ]
      });
    }

    const response = await fetch(scriptUrl + '?action=getLeaderboard', {
      method: 'GET',
      redirect: 'follow',
    });

    const contentType = response.headers.get('content-type');
    const responseText = await response.text();

    if (!response.ok) throw new Error(`Failed to fetch leaderboard: ${response.status}`);
    
    if (contentType && contentType.includes('application/json')) {
      try {
        const result = JSON.parse(responseText);
        return NextResponse.json(result);
      } catch (e) {
        throw new Error('Leaderboard data is not valid JSON');
      }
    } else {
      throw new Error('Google Script returned non-JSON response for leaderboard');
    }
  } catch (error: any) {
    console.error('Error fetching leaderboard:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
