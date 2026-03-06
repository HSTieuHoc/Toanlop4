'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Type } from "@google/genai";
import Image from 'next/image';
import { 
  Send, 
  Sparkles, 
  Trophy, 
  Star, 
  ChevronRight, 
  RefreshCw, 
  User,
  CheckCircle2,
  AlertCircle,
  BrainCircuit,
  Lock,
  LayoutDashboard,
  Timer,
  Medal,
  LogOut,
  Eye,
  Trash2
} from 'lucide-react';
import confetti from 'canvas-confetti';

// --- Types ---
type Step = 'GREETING' | 'NAME_INPUT' | 'CHALLENGE_START' | 'QUESTIONING' | 'SUMMARY' | 'TEACHER_LOGIN' | 'TEACHER_DASHBOARD' | 'LEADERBOARD';

interface LeaderboardEntry {
  timestamp: string;
  name: string;
  score: number;
  title: string;
  duration: number;
}

interface Question {
  id: number;
  topic: string;
  text: string;
  options?: string[];
  answer: string;
  hint: string;
  explanation: string;
  type: 'multiple-choice' | 'short-answer';
}

// --- Data ---
const QUESTIONS: Question[] = [
  {
    id: 1,
    topic: 'Đọc, viết số tự nhiên',
    text: 'Số "Bốn mươi triệu không trăm linh năm nghìn hai trăm mười" được viết là:',
    options: ['40 005 210', '40 050 210', '4 005 210', '40 500 210'],
    answer: '40 005 210',
    hint: 'Hãy chú ý lớp triệu là 40, lớp nghìn là 005 và lớp đơn vị là 210 nhé!',
    explanation: 'Số này gồm 40 triệu, 005 nghìn và 210 đơn vị. Viết là 40 005 210.',
    type: 'multiple-choice'
  },
  {
    id: 2,
    topic: 'Giá trị của chữ số',
    text: 'Trong số 5 823 410, chữ số 8 thuộc hàng nào, lớp nào?',
    options: [
      'Hàng trăm nghìn, lớp nghìn',
      'Hàng chục nghìn, lớp nghìn',
      'Hàng triệu, lớp triệu',
      'Hàng trăm, lớp đơn vị'
    ],
    answer: 'Hàng trăm nghìn, lớp nghìn',
    hint: 'Đếm từ phải sang trái: đơn vị, chục, trăm, nghìn, chục nghìn, trăm nghìn...',
    explanation: 'Chữ số 8 đứng ở vị trí thứ 6 từ phải sang, đó là hàng trăm nghìn, thuộc lớp nghìn.',
    type: 'multiple-choice'
  },
  {
    id: 3,
    topic: 'So sánh số',
    text: 'Điền dấu thích hợp vào chỗ trống: 1 205 000 ... 1 250 000',
    options: ['>', '<', '='],
    answer: '<',
    hint: 'So sánh từ hàng cao nhất (triệu) rồi đến hàng trăm nghìn, chục nghìn...',
    explanation: 'Cả hai số đều có 1 triệu và 2 trăm nghìn. Ở hàng chục nghìn, 0 < 5 nên 1 205 000 < 1 250 000.',
    type: 'multiple-choice'
  },
  {
    id: 4,
    topic: 'Làm tròn số',
    text: 'Làm tròn số 452 700 đến hàng trăm nghìn ta được số nào?',
    options: ['400 000', '450 000', '500 000', '460 000'],
    answer: '500 000',
    hint: 'Khi làm tròn đến hàng trăm nghìn, ta nhìn vào chữ số hàng chục nghìn (là 5). Nếu từ 5 trở lên thì làm tròn lên nhé!',
    explanation: 'Chữ số hàng chục nghìn là 5, nên ta làm tròn lên hàng trăm nghìn kế tiếp. Kết quả là 500 000.',
    type: 'multiple-choice'
  },
  {
    id: 5,
    topic: 'Dãy số, số chẵn lẻ',
    text: 'Số liền sau của số chẵn lớn nhất có 6 chữ số là số nào?',
    options: ['999 998', '999 999', '1 000 000', '999 997'],
    answer: '999 999',
    hint: 'Số chẵn lớn nhất có 6 chữ số là 999 998. Số liền sau là số cộng thêm 1 đơn vị.',
    explanation: 'Số chẵn lớn nhất có 6 chữ số là 999 998. Số liền sau của nó là 999 998 + 1 = 999 999.',
    type: 'multiple-choice'
  },
  {
    id: 6,
    topic: 'Phép cộng, phép trừ',
    text: 'Kết quả của phép tính: 450 000 + 320 000 - 150 000 là:',
    options: ['620 000', '770 000', '520 000', '600 000'],
    answer: '620 000',
    hint: 'Thực hiện phép cộng trước rồi mới thực hiện phép trừ nhé!',
    explanation: '450 000 + 320 000 = 770 000. Sau đó 770 000 - 150 000 = 620 000.',
    type: 'multiple-choice'
  },
  {
    id: 7,
    topic: 'Phép nhân với số có một chữ số',
    text: 'Một hình vuông có cạnh dài 125 cm. Chu vi của hình vuông đó là:',
    options: ['500 cm', '250 cm', '625 cm', '375 cm'],
    answer: '500 cm',
    hint: 'Chu vi hình vuông = Cạnh × 4.',
    explanation: 'Chu vi hình vuông là 125 × 4 = 500 cm.',
    type: 'multiple-choice'
  },
  {
    id: 8,
    topic: 'Phép chia cho số có một chữ số',
    text: 'Kết quả của phép chia 1 248 : 4 là:',
    options: ['312', '302', '322', '311'],
    answer: '312',
    hint: 'Chia lần lượt từ trái sang phải: 12 chia 4 được 3, 4 chia 4 được 1, 8 chia 4 được 2.',
    explanation: '1248 : 4 = 312.',
    type: 'multiple-choice'
  },
  {
    id: 9,
    topic: 'Đơn vị đo khối lượng',
    text: '5 tấn 20 kg = ... kg. Số thích hợp điền vào chỗ trống là:',
    options: ['5 020', '5 200', '520', '5 002'],
    answer: '5 020',
    hint: '1 tấn = 1000 kg. Vậy 5 tấn = 5000 kg.',
    explanation: '5 tấn = 5000 kg. Vậy 5 tấn 20 kg = 5000 + 20 = 5020 kg.',
    type: 'multiple-choice'
  },
  {
    id: 10,
    topic: 'Đơn vị đo thời gian',
    text: '3 phút 15 giây = ... giây. Số thích hợp điền vào chỗ trống là:',
    options: ['195', '180', '45', '200'],
    answer: '195',
    hint: '1 phút = 60 giây. Vậy 3 phút = 180 giây.',
    explanation: '3 phút = 3 × 60 = 180 giây. Vậy 3 phút 15 giây = 180 + 15 = 195 giây.',
    type: 'multiple-choice'
  },
  {
    id: 11,
    topic: 'Tính chất giao hoán của phép cộng',
    text: 'Biểu thức nào bằng với biểu thức: a + b?',
    options: ['b + a', 'a - b', 'b - a', 'a × b'],
    answer: 'b + a',
    hint: 'Khi đổi chỗ các số hạng trong một tổng thì tổng không thay đổi.',
    explanation: 'Theo tính chất giao hoán của phép cộng: a + b = b + a.',
    type: 'multiple-choice'
  },
  {
    id: 12,
    topic: 'Tính chất kết hợp của phép cộng',
    text: 'Kết quả của (25 + 48) + 52 là:',
    options: ['125', '115', '135', '100'],
    answer: '125',
    hint: 'Hãy thử cộng 48 với 52 trước để được số tròn trăm nhé!',
    explanation: '(25 + 48) + 52 = 25 + (48 + 52) = 25 + 100 = 125.',
    type: 'multiple-choice'
  },
  {
    id: 13,
    topic: 'Tìm số trung bình cộng',
    text: 'Trung bình cộng của hai số 14 và 16 là:',
    options: ['15', '14', '16', '30'],
    answer: '15',
    hint: 'Muốn tìm trung bình cộng của hai số, ta lấy tổng của hai số đó chia cho 2.',
    explanation: '(14 + 16) : 2 = 30 : 2 = 15.',
    type: 'multiple-choice'
  },
  {
    id: 14,
    topic: 'Biểu thức có chứa chữ',
    text: 'Giá trị của biểu thức 125 + m với m = 75 là:',
    options: ['200', '190', '210', '150'],
    answer: '200',
    hint: 'Thay m bằng số 75 vào biểu thức rồi tính kết quả.',
    explanation: '125 + 75 = 200.',
    type: 'multiple-choice'
  },
  {
    id: 15,
    topic: 'Góc nhọn, góc tù, góc bẹt',
    text: 'Góc có số đo lớn hơn góc vuông nhưng nhỏ hơn góc bẹt là góc gì?',
    options: ['Góc tù', 'Góc nhọn', 'Góc vuông', 'Góc bẹt'],
    answer: 'Góc tù',
    hint: 'Góc nhọn < Góc vuông < Góc tù < Góc bẹt.',
    explanation: 'Góc tù là góc lớn hơn góc vuông và nhỏ hơn góc bẹt.',
    type: 'multiple-choice'
  }
];

const PRAISES = [
  "Đỉnh của chóp! 🚀",
  "Tuyệt vời ông mặt trời! ☀️",
  "Quá xuất sắc luôn! 🎉",
  "Bạn thông minh thật đấy! 🧠",
  "Chuẩn không cần chỉnh! ✨"
];

const getRandomPraise = () => PRAISES[Math.floor(Math.random() * PRAISES.length)];

export default function GemiAssistant() {
  const [step, setStep] = useState<Step>('GREETING');
  const [studentName, setStudentName] = useState('');
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [answerLog, setAnswerLog] = useState<{ questionId: number; question: string; studentAnswer: string; isCorrect: boolean }[]>([]);
  const [messages, setMessages] = useState<{ role: 'gemi' | 'user'; text: string; isHint?: boolean; isSummary?: boolean }[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [startTime, setStartTime] = useState<number | null>(null);
  const [duration, setDuration] = useState<number>(0);
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [currentUser, setCurrentUser] = useState<{ username: string; role: string } | null>(null);
  const [leaderboardData, setLeaderboardData] = useState<LeaderboardEntry[]>([]);
  const [isLoadingLeaderboard, setIsLoadingLeaderboard] = useState(false);
  const [isLoadingAccounts, setIsLoadingAccounts] = useState(false);
  const [loginStatus, setLoginStatus] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);
  const [isChangingPass, setIsChangingPass] = useState(false);
  const [selectedUserForPassChange, setSelectedUserForPassChange] = useState('');
  const [newPass, setNewPass] = useState('');
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [newAccount, setNewAccount] = useState({ username: '', password: '' });
  const [accountsList, setAccountsList] = useState<{ username: string; password?: string; role: string }[]>([]);
  const [activeTab, setActiveTab] = useState<'results' | 'accounts' | 'settings' | 'questions'>('results');
  const [questionCount, setQuestionCount] = useState(5);
  const [questions, setQuestions] = useState<Question[]>(QUESTIONS);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [isSavingQuestions, setIsSavingQuestions] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [sessionQuestions, setSessionQuestions] = useState<Question[]>([]);
  const [isUpdatingConfig, setIsUpdatingConfig] = useState(false);
  const [isFetchingConfig, setIsFetchingConfig] = useState(false);
  const [isGeneratingQuestions, setIsGeneratingQuestions] = useState(false);
  const [isStartingChallenge, setIsStartingChallenge] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);

  const capitalizeName = (name: string) => {
    if (!name) return "";
    return name.split(' ').map(word => {
      if (!word) return "";
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    }).join(' ');
  };

  const addGemiMessage = (text: string, isHint = false, isSummary = false) => {
    setIsTyping(true);
    setTimeout(() => {
      setMessages(prev => [...prev, { role: 'gemi', text, isHint, isSummary }]);
      setIsTyping(false);
    }, 1000);
  };

  const addUserMessage = (text: string) => {
    setMessages(prev => [...prev, { role: 'user', text }]);
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  // Initial greeting and config fetch
  useEffect(() => {
    fetchConfig();
    fetchQuestions();
    const timer = setTimeout(() => {
      addGemiMessage("Chào bạn nhỏ nhé! 👋 Mình là Cô GEMI - Trợ lý Toán học siêu cấp thân thiện của bạn đây! ✨");
    }, 500);
    
    const timer2 = setTimeout(() => {
      addGemiMessage("Hôm nay chúng mình sẽ cùng ôn tập Bài 29: 'Em làm được những gì?' nhé. Trước tiên, cho mình biết tên của bạn là gì nào? 😊");
      setStep('NAME_INPUT');
    }, 2500);

    return () => {
      clearTimeout(timer);
      clearTimeout(timer2);
    };
  }, []);

  // Fetch accounts when admin is logged in
  useEffect(() => {
    if (currentUser?.role === 'admin') {
      fetchAccounts();
    }
  }, [currentUser]);

  const handleNameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim()) return;
    
    addUserMessage(studentName);
    addGemiMessage(`Chào mừng ${studentName} đến với lớp học của Cô GEMI! 🌟`);
    
    // Fetch latest config to ensure greeting shows correct count
    setIsFetchingConfig(true);
    let currentCount = questionCount;
    try {
      const response = await fetch('/api/save-result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'getConfig' })
      });
      const data = await response.json();
      if (data.success && data.config.questionCount) {
        currentCount = parseInt(data.config.questionCount);
        setQuestionCount(currentCount);
      }
    } catch (error) {
      console.error('Error fetching config in handleNameSubmit:', error);
    } finally {
      setIsFetchingConfig(false);
    }

    setTimeout(() => {
      addGemiMessage(`Bạn đã sẵn sàng vượt qua thử thách "${currentCount} Cửa ải Toán học" để nhận danh hiệu cao quý chưa? 🚀`);
      setStep('CHALLENGE_START');
    }, 1500);
  };

  const shuffleArray = <T,>(array: T[]): T[] => {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
  };

  const startChallenge = async () => {
    setIsStartingChallenge(true);
    setIsGeneratingQuestions(true);
    // Fetch latest config first to ensure we have the right count
    let currentCount = questionCount;
    try {
      const response = await fetch('/api/save-result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'getConfig' })
      });
      const data = await response.json();
      if (data.success && data.config.questionCount) {
        currentCount = parseInt(data.config.questionCount);
        setQuestionCount(currentCount);
      }
    } catch (error) {
      console.error('Error fetching config at start:', error);
    }

    // Generate questions using Gemini
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY! });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Hãy tạo ra ${currentCount} câu hỏi toán học tiểu học thú vị và bổ ích cho học sinh lớp 4-5. 
          Yêu cầu quan trọng:
          1. Các câu hỏi phải hoàn toàn ngẫu nhiên và khác biệt, không lặp lại các chủ đề cũ nếu có thể.
          2. Độ khó tăng dần từ dễ đến nâng cao. 
          3. Mỗi câu hỏi phải là trắc nghiệm với 4 lựa chọn. 
          4. Câu trả lời (answer) phải là nội dung của lựa chọn đúng.
          5. Gợi ý (hint) nên ngắn gọn và giúp học sinh tự tư duy.
          6. Giải thích (explanation) nên rõ ràng.
          7. Đảm bảo tính chính xác tuyệt đối về mặt toán học.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.INTEGER },
                topic: { type: Type.STRING },
                text: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                },
                answer: { type: Type.STRING },
                hint: { type: Type.STRING },
                explanation: { type: Type.STRING },
                type: { type: Type.STRING, description: "Phải là 'multiple-choice'" }
              },
              required: ["id", "topic", "text", "options", "answer", "hint", "explanation", "type"]
            }
          }
        }
      });

      let generatedQuestions: Question[] = JSON.parse(response.text || '[]');
      if (generatedQuestions.length > 0) {
        // Shuffle options for each question
        generatedQuestions = generatedQuestions.map(q => ({
          ...q,
          options: q.options ? shuffleArray(q.options) : undefined
        }));

        setSessionQuestions(generatedQuestions);
        setStep('QUESTIONING');
        setCurrentQuestionIndex(0);
        setScore(0);
        setAttempts(0);
        setStartTime(Date.now());
        
        addGemiMessage(`🤖 **NGUỒN CÂU HỎI:** Thử thách này được tạo trực tiếp bởi **Trí tuệ nhân tạo Gemini**. Chúc bạn may mắn!`);
        
        const q = generatedQuestions[0];
        let text = `**Cửa ải số 1:** ${q.text}`;
        setTimeout(() => addGemiMessage(text), 1500);
      } else {
        throw new Error("Không thể tạo câu hỏi");
      }
    } catch (error) {
      console.error('Error generating questions:', error);
      // Fallback to local questions if AI fails
      const shuffled = shuffleArray(questions);
      let selected = shuffled.slice(0, Math.min(currentCount, questions.length));
      
      // Shuffle options for each question in the bank
      selected = selected.map(q => ({
        ...q,
        options: q.options ? shuffleArray(q.options) : undefined
      }));

      setSessionQuestions(selected);
      
      setStep('QUESTIONING');
      setCurrentQuestionIndex(0);
      setScore(0);
      setAttempts(0);
      setStartTime(Date.now());
      
      addGemiMessage(`📚 **NGUỒN CÂU HỎI:** Cô GEMI đã lấy thử thách từ **Ngân hàng câu hỏi của Giáo viên**. Hãy cố gắng hết sức nhé!`);
      
      const q = selected[0];
      let text = `**Cửa ải số 1:** ${q.text}`;
      setTimeout(() => addGemiMessage(text), 1500);
    } finally {
      setIsGeneratingQuestions(false);
      setIsStartingChallenge(false);
    }
  };

  const askQuestion = (index: number) => {
    const q = sessionQuestions[index];
    if (!q) return;
    let text = `**Cửa ải số ${index + 1}:** ${q.text}`;
    addGemiMessage(text);
  };

  const handleOptionSelect = (option: string) => {
    if (isTyping) return;

    const currentQ = sessionQuestions[currentQuestionIndex];
    if (!currentQ) return;
    addUserMessage(option);

    // Check answer
    const isCorrect = checkAnswer(option, currentQ);

    // Update log
    setAnswerLog(prev => [
      ...prev,
      {
        questionId: currentQ.id,
        question: currentQ.text,
        studentAnswer: option,
        isCorrect
      }
    ]);

    if (isCorrect) {
      const praise = getRandomPraise();
      addGemiMessage(`${praise} Bạn được cộng 2 điểm! 🎊`);
      setScore(prev => prev + 2);
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
      moveToNextQuestion();
    } else {
      if (attempts === 0) {
        setAttempts(1);
        addGemiMessage(`Ôi, chưa chính xác rồi... 🧐 Đừng lo, Cô GEMI gợi ý cho bạn nhé:`, true);
        setTimeout(() => {
          addGemiMessage(currentQ.hint, true);
          addGemiMessage("Bạn hãy chọn lại đáp án đúng xem nào! 💪");
        }, 1200);
      } else {
        addGemiMessage(`Rất tiếc, vẫn chưa đúng rồi. 😔 Đáp án chính xác là: **${currentQ.answer}**`);
        setTimeout(() => {
          addGemiMessage(`🤖 **GIẢI THÍCH TỪ HỆ THỐNG:**\n\n${currentQ.explanation}`);
          moveToNextQuestion();
        }, 1500);
      }
    }
  };

  const checkAnswer = (input: string, question: Question) => {
    const normalizedInput = input.toLowerCase().replace(/\s/g, '');
    const normalizedAnswer = question.answer.toLowerCase().replace(/\s/g, '');
    
    // Check if it's a multiple choice letter (A, B, C, D)
    if (question.options && input.length === 1) {
      const charCode = input.toUpperCase().charCodeAt(0);
      const index = charCode - 65;
      if (index >= 0 && index < question.options.length) {
        return question.options[index] === question.answer;
      }
    }

    return normalizedInput === normalizedAnswer || input === question.answer;
  };

  const moveToNextQuestion = () => {
    setAttempts(0);
    if (currentQuestionIndex < sessionQuestions.length - 1) {
      const nextIndex = currentQuestionIndex + 1;
      setCurrentQuestionIndex(nextIndex);
      setTimeout(() => askQuestion(nextIndex), 2000);
    } else {
      setTimeout(() => showSummary(), 2000);
    }
  };

  const showSummary = async () => {
    const endTime = Date.now();
    const timeTaken = startTime ? Math.floor((endTime - startTime) / 1000) : 0;
    setDuration(timeTaken);
    
    setStep('SUMMARY');
    let title = "";
    let emoji = "";
    const maxScore = questionCount * 2;
    if (score === maxScore) {
      title = "Thần đồng Toán học";
      emoji = "👑";
      confetti({
        particleCount: 200,
        spread: 160,
        origin: { y: 0.6 }
      });
    } else if (score >= maxScore * 0.6) {
      title = "Chiến binh chăm chỉ";
      emoji = "🛡️";
    } else {
      title = "Cần cố gắng hơn xíu nữa nha";
      emoji = "🌱";
    }

    addGemiMessage(`Chúc mừng ${studentName} đã hoàn thành thử thách! 🎉`);
    setTimeout(() => {
      const summaryText = `BẢNG TỔNG KẾT KẾT QUẢ\n\n` +
        `• Tổng điểm: **${score}/${questionCount * 2}**\n` +
        `• Thời gian: **${timeTaken} giây**\n` +
        `• Danh hiệu: **${title} ${emoji}**`;
      
      addGemiMessage(summaryText, false, true);
      
      setTimeout(() => {
        addGemiMessage(`Bạn có muốn xem bảng xếp hạng không? 😊`);
      }, 1000);
    }, 1500);

    // Save to Google Sheets
    setIsSaving(true);
    try {
      const response = await fetch('/api/save-result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save',
          studentName,
          score,
          title,
          answerLog,
          duration: timeTaken
        })
      });
      
      if (response.ok) {
        setSaveStatus('success');
      } else {
        setSaveStatus('error');
        const err = await response.json();
        addGemiMessage(`⚠️ Cô GEMI gặp lỗi khi lưu kết quả: ${err.error || 'Lỗi không xác định'}.`, true);
      }
    } catch (error) {
      console.error('Failed to save result:', error);
      setSaveStatus('error');
      addGemiMessage(`⚠️ Không thể kết nối để lưu kết quả.`, true);
    } finally {
      setIsSaving(false);
    }
  };

  const fetchLeaderboard = async () => {
    setIsLoadingLeaderboard(true);
    try {
      const response = await fetch('/api/save-result');
      if (response.ok) {
        const data = await response.json();
        if (data.result === 'success') {
          setLeaderboardData(data.data);
        }
      }
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
    } finally {
      setIsLoadingLeaderboard(false);
    }
  };

  const handleTeacherLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoadingLeaderboard(true);
    setLoginStatus({ type: 'info', message: 'Đang xác thực...' });
    
    try {
      const response = await fetch('/api/save-result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'login',
          username: loginForm.username,
          password: loginForm.password
        })
      });
      
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Lỗi máy chủ');
      }
      
      const data = await response.json();
      if (data.success) {
        setLoginStatus({ type: 'success', message: 'Đăng nhập thành công!' });
        setTimeout(() => {
          setCurrentUser({ username: data.username, role: data.role });
          setStep('TEACHER_DASHBOARD');
          setLoginStatus(null);
          fetchLeaderboard();
          if (data.role === 'admin') fetchAccounts();
        }, 1000);
      } else {
        setLoginStatus({ type: 'error', message: data.message || 'Sai tài khoản hoặc mật khẩu' });
      }
    } catch (error: any) {
      console.error('Login error:', error);
      setLoginStatus({ type: 'error', message: error.message || 'Lỗi kết nối hệ thống' });
    } finally {
      setIsLoadingLeaderboard(false);
    }
  };

  const fetchAccounts = async () => {
    setIsLoadingAccounts(true);
    try {
      const response = await fetch('/api/save-result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'getAccounts' })
      });
      const data = await response.json();
      if (data.success) setAccountsList(data.accounts);
    } catch (error) {
      console.error('Error fetching accounts:', error);
    } finally {
      setIsLoadingAccounts(false);
    }
  };

  const fetchQuestions = async () => {
    setIsLoadingQuestions(true);
    try {
      const response = await fetch('/api/save-result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'getQuestions' })
      });
      const data = await response.json();
      if (data.success && data.questions && data.questions.length > 0) {
        setQuestions(data.questions);
      }
    } catch (error) {
      console.error('Error fetching questions:', error);
    } finally {
      setIsLoadingQuestions(false);
    }
  };

  const saveQuestionsToSheet = async (updatedQuestions: Question[]) => {
    setIsSavingQuestions(true);
    try {
      const response = await fetch('/api/save-result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          action: 'saveQuestions', 
          questions: updatedQuestions 
        })
      });
      const data = await response.json();
      if (data.success) {
        setQuestions(updatedQuestions);
        alert('Đã cập nhật danh sách câu hỏi lên Google Sheets thành công!');
        return true;
      } else {
        alert('Lỗi từ Google Script: ' + (data.message || 'Không rõ nguyên nhân'));
        return false;
      }
    } catch (error) {
      console.error('Error saving questions:', error);
      alert('Lỗi kết nối: Không thể gửi dữ liệu tới Google Sheets.');
      return false;
    } finally {
      setIsSavingQuestions(false);
    }
  };

  const fetchConfig = async () => {
    try {
      const response = await fetch('/api/save-result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'getConfig' })
      });
      const data = await response.json();
      if (data.success && data.config.questionCount) {
        setQuestionCount(parseInt(data.config.questionCount));
      }
    } catch (error) {
      console.error('Error fetching config:', error);
    }
  };

  const handleUpdateConfig = async (key: string, value: string) => {
    setIsUpdatingConfig(true);
    try {
      const response = await fetch('/api/save-result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateConfig', key, value })
      });
      const data = await response.json();
      if (data.success) {
        if (key === 'questionCount') setQuestionCount(parseInt(value));
        alert('Cập nhật cấu hình thành công!');
      }
    } catch (error) {
      alert('Lỗi cập nhật cấu hình');
    } finally {
      setIsUpdatingConfig(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPass) return;
    const targetUser = selectedUserForPassChange || currentUser?.username;
    try {
      const response = await fetch('/api/save-result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'changePassword',
          username: targetUser,
          newPassword: newPass
        })
      });
      const data = await response.json();
      if (data.success) {
        alert(`Đổi mật khẩu cho tài khoản "${targetUser}" thành công!`);
        setIsChangingPass(false);
        setNewPass('');
        setSelectedUserForPassChange('');
      } else {
        alert(data.message || 'Lỗi khi đổi mật khẩu');
      }
    } catch (error) {
      alert('Lỗi kết nối hệ thống');
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/save-result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'createAccount',
          newUsername: newAccount.username,
          newPassword: newAccount.password
        })
      });
      const data = await response.json();
      if (data.success) {
        alert('Tạo tài khoản thành công!');
        setIsCreatingAccount(false);
        setNewAccount({ username: '', password: '' });
        fetchAccounts();
      }
    } catch (error) {}
  };

  const handleDeleteAccount = async (username: string) => {
    console.log('handleDeleteAccount triggered for:', username);
    
    if (username === 'admin') {
      alert('Không thể xóa tài khoản Admin hệ thống!');
      return;
    }
    
    // Bỏ qua confirm tạm thời để tránh lỗi trình duyệt chặn dialog trong iframe
    try {
      console.log('Sending delete request for:', username);
      const response = await fetch('/api/save-result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'deleteAccount',
          username: username
        })
      });
      
      const data = await response.json();
      console.log('Delete account response:', data);
      
      if (data.success) {
        // Cập nhật state local ngay lập tức để UI mượt mà
        setAccountsList(prev => prev.filter(acc => acc.username !== username));
        alert(`Đã hoàn thành xóa tài khoản: ${username}`);
      } else {
        alert(data.message || data.error || 'Lỗi khi xóa tài khoản');
        // Nếu thất bại thì fetch lại để đồng bộ
        fetchAccounts();
      }
    } catch (error) {
      console.error('Delete account error:', error);
      alert('Lỗi kết nối hệ thống');
    }
  };

  const resetQuiz = () => {
    setMessages([]);
    setStep('CHALLENGE_START');
    setScore(0);
    setAnswerLog([]);
    setSaveStatus('idle');
    setCurrentQuestionIndex(0);
    setAttempts(0);
    addGemiMessage(`Sẵn sàng chưa ${studentName}? Chúng mình bắt đầu lại nhé! 🚀`);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-8 font-sans bg-[#FFFDF5]">
      {/* Header */}
      <motion.div 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="w-full max-w-2xl flex items-center justify-between mb-6"
      >
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-yellow-400 rounded-2xl flex items-center justify-center shadow-lg border-2 border-white">
            <BrainCircuit className="text-white w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold text-slate-800">Cửa ải Toán học</h1>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Trợ lý Toán học Lớp 4</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {step === 'QUESTIONING' && (
            <div className="flex flex-col items-end">
              <div className="text-xs font-bold text-slate-400 mb-1">TIẾN ĐỘ</div>
              <div className="flex gap-1">
                {sessionQuestions.map((_, i) => (
                  <div 
                    key={i} 
                    className={`w-8 h-2 rounded-full transition-all duration-500 ${
                      i < currentQuestionIndex ? 'bg-green-500' : 
                      i === currentQuestionIndex ? 'bg-yellow-400 animate-pulse' : 'bg-slate-200'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}
          {step === 'NAME_INPUT' && (
            <button 
              onClick={() => setStep('TEACHER_LOGIN')}
              className="p-2 bg-slate-100 text-slate-500 rounded-xl hover:bg-slate-200 transition-all"
              title="Đăng nhập Giáo viên"
            >
              <Lock size={18} />
            </button>
          )}
        </div>
      </motion.div>

      {/* Main Chat Container */}
      <div className="w-full max-w-2xl h-[600px] glass-card rounded-[2.5rem] flex flex-col overflow-hidden relative border-4 border-white">
        {/* Leaderboard Overlay */}
        <AnimatePresence>
          {step === 'LEADERBOARD' && (
            <motion.div 
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 100 }}
              className="absolute inset-0 z-50 bg-white p-6 overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-display font-bold text-slate-800 flex items-center gap-2">
                  <Medal className="text-yellow-500" /> Bảng Xếp Hạng
                </h2>
                <button onClick={() => setStep('SUMMARY')} className="p-2 bg-slate-100 rounded-full hover:bg-slate-200">
                  <LogOut size={20} />
                </button>
              </div>

              {isLoadingLeaderboard ? (
                <div className="flex flex-col items-center justify-center h-64 gap-4">
                  <RefreshCw className="animate-spin text-blue-500" size={32} />
                  <p className="text-slate-500 font-medium">Đang tải bảng xếp hạng...</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {leaderboardData.length === 0 ? (
                    <p className="text-center text-slate-400 py-10 italic">Chưa có dữ liệu xếp hạng.</p>
                  ) : (
                    leaderboardData.map((entry, idx) => (
                      <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 flex items-center justify-center font-bold text-lg">
                            {idx === 0 ? <Trophy className="text-yellow-500" /> : 
                             idx === 1 ? <Trophy className="text-slate-400" /> :
                             idx === 2 ? <Trophy className="text-amber-600" /> : (idx + 1)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-800">{entry.name}</p>
                            <p className="text-xs text-slate-500">{entry.title}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-blue-600">{entry.score}/10</p>
                          <p className="text-[10px] text-slate-400 flex items-center justify-end gap-1">
                            <Timer size={10} /> {entry.duration}s
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </motion.div>
          )}

          {step === 'TEACHER_DASHBOARD' && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="absolute inset-0 z-50 bg-white flex flex-col"
            >
              {/* Dashboard Header */}
              <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-display font-bold flex items-center gap-2">
                    <LayoutDashboard className="text-yellow-400" /> 
                    {currentUser?.role === 'admin' ? 'Quản trị viên' : 'Giáo viên'}
                  </h2>
                  <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Hệ thống quản lý Cô GEMI</p>
                </div>
                <button onClick={() => { setCurrentUser(null); setStep('NAME_INPUT'); }} className="p-2 bg-white/10 rounded-xl hover:bg-white/20 transition-all">
                  <LogOut size={20} />
                </button>
              </div>

              {/* Dashboard Tabs */}
              <div className="flex border-b border-slate-100">
                <button 
                  onClick={() => setActiveTab('results')}
                  className={`flex-1 py-4 text-sm font-bold transition-all border-b-2 ${activeTab === 'results' ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
                >
                  Kết quả
                </button>
                {currentUser?.role === 'admin' && (
                  <button 
                    onClick={() => { setActiveTab('accounts'); fetchAccounts(); }}
                    className={`flex-1 py-4 text-sm font-bold transition-all border-b-2 ${activeTab === 'accounts' ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
                  >
                    Tài khoản
                  </button>
                )}
                <button 
                  onClick={() => setActiveTab('settings')}
                  className={`flex-1 py-4 text-sm font-bold transition-all border-b-2 ${activeTab === 'settings' ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
                >
                  Cấu hình
                </button>
                <button 
                  onClick={() => { setActiveTab('questions'); fetchQuestions(); }}
                  className={`flex-1 py-4 text-sm font-bold transition-all border-b-2 ${activeTab === 'questions' ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
                >
                  Câu hỏi
                </button>
              </div>

              {/* Dashboard Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {activeTab === 'results' && (
                  <div className="space-y-6">
                    {isLoadingLeaderboard ? (
                      <div className="flex flex-col items-center justify-center py-20 gap-4 text-slate-400">
                        <RefreshCw className="animate-spin text-blue-500" size={32} />
                        <p className="font-bold animate-pulse">Đang chờ nạp dữ liệu kết quả...</p>
                      </div>
                    ) : (
                      <>
                        {/* Stats */}
                        <div className="grid grid-cols-2 gap-4">
                          <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100">
                            <p className="text-[10px] font-bold text-blue-400 uppercase">Học sinh</p>
                            <p className="text-2xl font-bold text-blue-700">{leaderboardData.length}</p>
                          </div>
                          <div className="bg-green-50 p-4 rounded-2xl border border-green-100">
                            <p className="text-[10px] font-bold text-green-400 uppercase">Trung bình</p>
                            <p className="text-2xl font-bold text-green-700">
                              {leaderboardData.length > 0 ? (leaderboardData.reduce((acc, curr) => acc + curr.score, 0) / leaderboardData.length).toFixed(1) : 0}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <h3 className="font-bold text-slate-800">Danh sách bài làm</h3>
                            <button onClick={fetchLeaderboard} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-all">
                              <RefreshCw size={16} className={isLoadingLeaderboard ? 'animate-spin' : ''} />
                            </button>
                          </div>
                          {leaderboardData.length === 0 ? (
                            <div className="py-10 text-center text-slate-400 italic bg-slate-50 rounded-2xl border border-dashed border-slate-200">Chưa có học sinh nào làm bài.</div>
                          ) : (
                            leaderboardData.map((entry, idx) => (
                              <div key={idx} className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm flex justify-between items-center">
                                <div>
                                  <p className="font-bold text-slate-800">{entry.name}</p>
                                  <p className="text-[10px] text-slate-400">{entry.timestamp} • {entry.title}</p>
                                </div>
                                <div className="text-right">
                                  <p className="font-bold text-blue-600 text-lg">{entry.score}/10</p>
                                  <p className="text-[10px] text-slate-400 flex items-center justify-end gap-1"><Timer size={10} /> {entry.duration}s</p>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}

                {activeTab === 'accounts' && currentUser?.role === 'admin' && (
                  <div className="space-y-6">
                    {isLoadingAccounts ? (
                      <div className="flex flex-col items-center justify-center py-20 gap-4 text-slate-400">
                        <RefreshCw className="animate-spin text-purple-500" size={32} />
                        <p className="font-bold animate-pulse">Đang chờ nạp danh sách tài khoản...</p>
                      </div>
                    ) : (
                      <>
                        {/* Account Actions */}
                        <div className="grid grid-cols-2 gap-3">
                          <button 
                            onClick={() => setIsCreatingAccount(!isCreatingAccount)}
                            className="py-3 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
                          >
                            <User size={14} /> Thêm Giáo viên
                          </button>
                          <button 
                            onClick={() => setIsChangingPass(!isChangingPass)}
                            className="py-3 bg-slate-800 text-white rounded-xl text-xs font-bold hover:bg-slate-900 transition-all flex items-center justify-center gap-2"
                          >
                            <Lock size={14} /> Đổi mật khẩu
                          </button>
                        </div>

                        {/* Forms */}
                        <AnimatePresence>
                          {isCreatingAccount && (
                            <motion.form initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} onSubmit={handleCreateAccount} className="p-5 bg-blue-50 rounded-2xl border border-blue-100 space-y-4 overflow-hidden">
                              <h4 className="text-xs font-bold text-blue-600 uppercase">Tạo tài khoản mới</h4>
                              <input type="text" required value={newAccount.username} onChange={(e) => setNewAccount({...newAccount, username: e.target.value})} className="w-full px-4 py-2 rounded-xl border-2 border-white focus:border-blue-400 focus:outline-none text-sm" placeholder="Tên đăng nhập..." />
                              <input type="password" required value={newAccount.password} onChange={(e) => setNewAccount({...newAccount, password: e.target.value})} className="w-full px-4 py-2 rounded-xl border-2 border-white focus:border-blue-400 focus:outline-none text-sm" placeholder="Mật khẩu..." />
                              <button type="submit" className="w-full py-3 bg-blue-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-blue-100">Xác nhận tạo</button>
                            </motion.form>
                          )}

                          {isChangingPass && (
                            <motion.form initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} onSubmit={handleChangePassword} className="p-5 bg-slate-100 rounded-2xl border border-slate-200 space-y-4 overflow-hidden">
                              <h4 className="text-xs font-bold text-slate-600 uppercase">Đổi mật khẩu</h4>
                              
                              {currentUser?.role === 'admin' && (
                                <div className="space-y-1">
                                  <p className="text-[10px] font-bold text-slate-400 uppercase ml-1">Chọn tài khoản</p>
                                  <select 
                                    value={selectedUserForPassChange || currentUser?.username} 
                                    onChange={(e) => setSelectedUserForPassChange(e.target.value)}
                                    className="w-full px-4 py-2 rounded-xl border-2 border-white focus:border-slate-400 focus:outline-none text-sm bg-white"
                                  >
                                    {accountsList.map((acc, idx) => (
                                      <option key={idx} value={acc.username}>
                                        {acc.username} ({acc.role})
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              )}

                              <div className="space-y-1">
                                <p className="text-[10px] font-bold text-slate-400 uppercase ml-1">Mật khẩu mới</p>
                                <input type="password" required value={newPass} onChange={(e) => setNewPass(e.target.value)} className="w-full px-4 py-2 rounded-xl border-2 border-white focus:border-slate-400 focus:outline-none text-sm" placeholder="Nhập mật khẩu mới..." />
                              </div>
                              
                              <button type="submit" className="w-full py-3 bg-slate-800 text-white rounded-xl text-sm font-bold shadow-lg shadow-slate-200">Cập nhật mật khẩu</button>
                            </motion.form>
                          )}
                        </AnimatePresence>

                        {/* Accounts List */}
                        <div className="space-y-3">
                          <div className="flex justify-between items-center">
                            <h3 className="font-bold text-slate-800">Danh sách tài khoản hệ thống</h3>
                            <button 
                              onClick={fetchAccounts}
                              disabled={isLoadingAccounts}
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-all disabled:opacity-50"
                              title="Làm mới danh sách"
                            >
                              <RefreshCw size={16} className={isLoadingAccounts ? 'animate-spin' : ''} />
                            </button>
                          </div>
                          <div className="space-y-2">
                            {accountsList.length === 0 ? (
                              <div className="py-10 text-center text-slate-400 italic bg-slate-50 rounded-2xl border border-dashed border-slate-200">Chưa có tài khoản nào khác.</div>
                            ) : (
                              accountsList.map((acc, idx) => (
                                <div key={idx} className="p-4 bg-white rounded-2xl border border-slate-100 flex justify-between items-center shadow-sm">
                                  <div className="flex items-center gap-3">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${acc.role === 'admin' ? 'bg-purple-100 text-purple-600' : 'bg-blue-100 text-blue-600'}`}>
                                      <User size={14} />
                                    </div>
                                    <div className="flex flex-col">
                                      <span className="font-bold text-slate-700">{acc.username}</span>
                                      <div className="flex items-center gap-2">
                                        <span className={`text-[9px] font-bold uppercase tracking-wider ${acc.role === 'admin' ? 'text-purple-500' : 'text-slate-400'}`}>
                                          {acc.role}
                                        </span>
                                        {currentUser?.role === 'admin' && acc.password && (
                                          <span className="text-[10px] text-slate-400 font-mono bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100">
                                            PW: {acc.password}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                  
                                  {acc.role !== 'admin' && (
                                    <button 
                                      onClick={() => handleDeleteAccount(acc.username)}
                                      className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                                      title="Xóa tài khoản"
                                    >
                                      <Trash2 size={16} />
                                    </button>
                                  )}
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {activeTab === 'settings' && (
                  <div className="space-y-6">
                    {isFetchingConfig ? (
                      <div className="flex flex-col items-center justify-center py-20 gap-4 text-slate-400">
                        <RefreshCw className="animate-spin text-yellow-500" size={32} />
                        <p className="font-bold animate-pulse">Đang chờ nạp cấu hình hệ thống...</p>
                      </div>
                    ) : (
                      <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
                        <h4 className="text-xs font-bold text-slate-600 uppercase flex items-center gap-2">
                          <Star size={14} className="text-yellow-500" /> Cấu hình bài tập
                        </h4>
                        <div className="space-y-2">
                          <p className="text-sm text-slate-600">Số lượng câu hỏi mỗi lượt làm bài:</p>
                          <div className="flex gap-2">
                            {[3, 5, 10, 15].map((num) => (
                              <button
                                key={num}
                                onClick={() => handleUpdateConfig('questionCount', num.toString())}
                                disabled={isUpdatingConfig}
                                className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all ${
                                  questionCount === num 
                                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-100' 
                                    : 'bg-white border-2 border-slate-100 text-slate-400 hover:border-blue-200'
                                }`}
                              >
                                {num}
                              </button>
                            ))}
                          </div>
                          <p className="text-[10px] text-slate-400 italic mt-2">* Thay đổi này sẽ áp dụng ngay cho tất cả học sinh.</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'questions' && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-slate-800">Quản lý câu hỏi</h3>
                      <div className="flex gap-2">
                        <button 
                          onClick={fetchQuestions} 
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                          title="Làm mới"
                        >
                          <RefreshCw size={16} className={isLoadingQuestions ? 'animate-spin' : ''} />
                        </button>
                        <button 
                          onClick={() => setEditingQuestion({
                            id: Date.now(),
                            topic: '',
                            text: '',
                            options: ['', '', '', ''],
                            answer: '',
                            hint: '',
                            explanation: '',
                            type: 'multiple-choice'
                          })}
                          className="px-3 py-1 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-700 transition-all"
                        >
                          Thêm mới
                        </button>
                      </div>
                    </div>

                    {isLoadingQuestions ? (
                      <div className="flex flex-col items-center justify-center py-20 gap-4 text-slate-400">
                        <RefreshCw className="animate-spin text-blue-500" size={32} />
                        <p className="font-bold animate-pulse">Đang tải danh sách câu hỏi...</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {questions.length === 0 ? (
                          <div className="py-10 text-center text-slate-400 italic bg-slate-50 rounded-2xl border border-dashed border-slate-200">Chưa có câu hỏi nào.</div>
                        ) : (
                          questions.map((q) => (
                            <div key={q.id} className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm space-y-2">
                              <div className="flex justify-between items-start">
                                <span className="px-2 py-0.5 bg-blue-50 text-blue-600 text-[10px] font-bold rounded-md uppercase">{q.topic || 'Chưa có chủ đề'}</span>
                                <div className="flex gap-2">
                                  <button onClick={() => setEditingQuestion(q)} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-all">
                                    <Eye size={14} />
                                  </button>
                                  <button 
                                    onClick={async () => {
                                      const updated = questions.filter(item => String(item.id) !== String(q.id));
                                      const success = await saveQuestionsToSheet(updated);
                                      if (success) {
                                        alert(`Đã xóa câu hỏi thành công!`);
                                      }
                                    }} 
                                    disabled={isSavingQuestions}
                                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-all disabled:opacity-50"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </div>
                              <p className="text-sm font-medium text-slate-700 line-clamp-2">{q.text}</p>
                              <div className="flex items-center gap-2 text-[10px] text-slate-400">
                                <span className="font-bold text-green-600">Đáp án: {q.answer}</span>
                                <span>•</span>
                                <span>{q.type === 'multiple-choice' ? 'Trắc nghiệm' : 'Tự luận'}</span>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Question Editing Modal */}
              <AnimatePresence>
                {editingQuestion && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
                  >
                    <motion.div 
                      initial={{ scale: 0.9, y: 20 }}
                      animate={{ scale: 1, y: 0 }}
                      className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
                    >
                      <div className="p-6 bg-slate-900 text-white flex justify-between items-center">
                        <h3 className="font-bold">Chi tiết câu hỏi</h3>
                        <button onClick={() => setEditingQuestion(null)} className="p-2 hover:bg-white/10 rounded-full">
                          <LogOut size={20} />
                        </button>
                      </div>
                      
                      <div className="p-6 overflow-y-auto space-y-4">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase">Chủ đề</label>
                          <input 
                            type="text" 
                            value={editingQuestion.topic} 
                            onChange={(e) => setEditingQuestion({...editingQuestion, topic: e.target.value})}
                            className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:outline-none focus:border-blue-400"
                            placeholder="Ví dụ: Phép cộng, Hình học..."
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase">Nội dung câu hỏi</label>
                          <textarea 
                            value={editingQuestion.text} 
                            onChange={(e) => setEditingQuestion({...editingQuestion, text: e.target.value})}
                            className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:outline-none focus:border-blue-400 min-h-[80px]"
                            placeholder="Nhập nội dung câu hỏi..."
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase">Loại câu hỏi</label>
                            <select 
                              value={editingQuestion.type}
                              onChange={(e) => setEditingQuestion({...editingQuestion, type: e.target.value as any})}
                              className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:outline-none"
                            >
                              <option value="multiple-choice">Trắc nghiệm</option>
                              <option value="short-answer">Tự luận</option>
                            </select>
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase">Đáp án đúng</label>
                            <input 
                              type="text" 
                              value={editingQuestion.answer} 
                              onChange={(e) => setEditingQuestion({...editingQuestion, answer: e.target.value})}
                              className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:outline-none focus:border-blue-400"
                              placeholder="Nhập đáp án..."
                            />
                          </div>
                        </div>

                        {editingQuestion.type === 'multiple-choice' && (
                          <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-400 uppercase">Các lựa chọn</label>
                            <div className="grid grid-cols-2 gap-2">
                              {editingQuestion.options?.map((opt, idx) => (
                                <input 
                                  key={idx}
                                  type="text" 
                                  value={opt} 
                                  onChange={(e) => {
                                    const newOpts = [...(editingQuestion.options || [])];
                                    newOpts[idx] = e.target.value;
                                    setEditingQuestion({...editingQuestion, options: newOpts});
                                  }}
                                  className="w-full px-3 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs focus:outline-none focus:border-blue-400"
                                  placeholder={`Lựa chọn ${idx + 1}`}
                                />
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase">Gợi ý</label>
                          <input 
                            type="text" 
                            value={editingQuestion.hint} 
                            onChange={(e) => setEditingQuestion({...editingQuestion, hint: e.target.value})}
                            className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:outline-none focus:border-blue-400"
                            placeholder="Gợi ý cho học sinh..."
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase">Giải thích</label>
                          <textarea 
                            value={editingQuestion.explanation} 
                            onChange={(e) => setEditingQuestion({...editingQuestion, explanation: e.target.value})}
                            className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:outline-none focus:border-blue-400"
                            placeholder="Giải thích đáp án..."
                          />
                        </div>
                      </div>

                      <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
                        <button 
                          onClick={() => setEditingQuestion(null)}
                          className="flex-1 py-3 bg-white border border-slate-200 text-slate-600 rounded-2xl font-bold text-sm hover:bg-slate-100 transition-all"
                        >
                          Hủy
                        </button>
                        <button 
                          onClick={async () => {
                            let updated;
                            const exists = questions.find(q => q.id === editingQuestion.id);
                            if (exists) {
                              updated = questions.map(q => q.id === editingQuestion.id ? editingQuestion : q);
                            } else {
                              updated = [...questions, editingQuestion];
                            }
                            const success = await saveQuestionsToSheet(updated);
                            if (success) setEditingQuestion(null);
                          }}
                          disabled={isSavingQuestions}
                          className="flex-1 py-3 bg-blue-600 text-white rounded-2xl font-bold text-sm hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                          {isSavingQuestions ? <RefreshCw className="animate-spin" size={16} /> : <CheckCircle2 size={16} />}
                          Lưu thay đổi
                        </button>
                      </div>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Chat Area */}
        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-6 space-y-6 scroll-smooth"
        >
          <AnimatePresence initial={false}>
            {messages.map((msg, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className={`flex ${msg.role === 'gemi' ? 'justify-start' : 'justify-end'}`}
              >
                <div className={`max-w-[85%] flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                  <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center shadow-sm ${
                    msg.role === 'gemi' ? 'bg-yellow-100 text-yellow-600' : 'bg-blue-100 text-blue-600'
                  }`}>
                    {msg.role === 'gemi' ? <Sparkles size={16} /> : <User size={16} />}
                  </div>
                  <div className={`p-4 rounded-2xl bubble-shadow ${
                    msg.role === 'gemi' 
                      ? msg.isSummary 
                        ? 'bg-gradient-to-br from-green-50 to-blue-50 border-2 border-blue-200 text-slate-800 shadow-xl'
                        : msg.isHint 
                          ? 'bg-amber-50 text-amber-900 border border-amber-200' 
                          : 'bg-white text-slate-800 border border-slate-100' 
                      : 'bg-blue-600 text-white font-medium'
                  }`}>
                    <div className="whitespace-pre-wrap leading-relaxed text-[15px]">
                      {msg.text.split('\n').map((line, i) => (
                        <p key={i} className={
                          line.includes('BẢNG TỔNG KẾT') 
                            ? 'font-display font-black text-center text-blue-700 mb-3 tracking-wider' 
                            : line.startsWith('**') 
                              ? 'font-bold text-lg mb-2 text-slate-900' 
                              : ''
                        }>
                          {line.replace(/\*\*/g, '')}
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
            {isFetchingConfig && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex justify-start"
              >
                <div className="max-w-[85%] flex gap-3">
                  <div className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center shadow-sm bg-yellow-100 text-yellow-600">
                    <RefreshCw size={16} className="animate-spin" />
                  </div>
                  <div className="p-4 rounded-2xl bg-white text-slate-500 border border-slate-100 italic text-sm flex items-center gap-2">
                    Cô GEMI đang chuẩn bị bài tập cho bạn...
                  </div>
                </div>
              </motion.div>
            )}
            {isGeneratingQuestions && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex justify-start"
              >
                <div className="max-w-[85%] flex gap-3">
                  <div className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center shadow-sm bg-yellow-100 text-yellow-600">
                    <BrainCircuit size={16} className="animate-pulse" />
                  </div>
                  <div className="p-4 rounded-2xl bg-white text-slate-500 border border-slate-100 italic text-sm flex items-center gap-2">
                    Cô GEMI đang kết nối với Trí tuệ nhân tạo để sáng tạo thử thách mới cho bạn...
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          
          {isTyping && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex justify-start"
            >
              <div className="bg-white border border-slate-100 p-4 rounded-2xl flex gap-1 items-center bubble-shadow">
                <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce"></div>
              </div>
            </motion.div>
          )}
        </div>

        {/* Input Area */}
        <div className="p-6 bg-white/50 border-t border-slate-100">
          {step === 'NAME_INPUT' && (
            <form onSubmit={handleNameSubmit} className="flex gap-2">
              <input
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(capitalizeName(e.target.value))}
                placeholder="Nhập tên của bạn..."
                className="flex-1 px-5 py-3 rounded-xl border-2 border-slate-100 focus:border-blue-400 focus:outline-none transition-all font-medium"
                autoFocus
              />
              <button 
                type="submit"
                className="bg-blue-600 text-white p-3 rounded-xl hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200"
              >
                <Send size={20} />
              </button>
            </form>
          )}

          {step === 'CHALLENGE_START' && (
            <div className="space-y-4">
              {/* Instructions Card */}
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-blue-50 border-2 border-blue-100 rounded-2xl p-5 mb-2"
              >
                <h3 className="text-blue-700 font-bold flex items-center gap-2 mb-3">
                  <AlertCircle size={18} /> HƯỚNG DẪN LÀM BÀI
                </h3>
                <ul className="text-sm text-blue-800 space-y-2 font-medium">
                  <li className="flex gap-2">
                    <span className="text-blue-400 font-bold">1.</span>
                    Bạn sẽ vượt qua {questionCount} câu hỏi trắc nghiệm.
                  </li>
                  <li className="flex gap-2">
                    <span className="text-blue-400 font-bold">2.</span>
                    Mỗi câu trả lời đúng lần đầu được cộng 2 điểm.
                  </li>
                  <li className="flex gap-2">
                    <span className="text-blue-400 font-bold">3.</span>
                    Nếu sai lần 1, Cô GEMI sẽ gợi ý để bạn chọn lại.
                  </li>
                  <li className="flex gap-2">
                    <span className="text-blue-400 font-bold">4.</span>
                    Hãy đọc kỹ câu hỏi và các lựa chọn trước khi bấm nhé!
                  </li>
                </ul>
              </motion.div>

              <motion.button
                whileHover={!isGeneratingQuestions && !isStartingChallenge ? { scale: 1.02 } : {}}
                whileTap={!isGeneratingQuestions && !isStartingChallenge ? { scale: 0.98 } : {}}
                onClick={startChallenge}
                disabled={isGeneratingQuestions || isStartingChallenge}
                className={`w-full font-bold py-4 rounded-xl shadow-lg flex items-center justify-center gap-2 text-lg transition-all ${
                  isGeneratingQuestions || isStartingChallenge
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none' 
                    : 'bg-yellow-400 text-yellow-900 shadow-yellow-100'
                }`}
              >
                {isGeneratingQuestions ? (
                  <>
                    <RefreshCw size={20} className="animate-spin" /> Đang tạo câu hỏi...
                  </>
                ) : isStartingChallenge ? (
                  <>
                    <RefreshCw size={20} className="animate-spin" /> Đang chuẩn bị...
                  </>
                ) : (
                  <>
                    Bắt đầu thử thách ngay! <ChevronRight size={20} />
                  </>
                )}
              </motion.button>
            </div>
          )}

          {step === 'QUESTIONING' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {sessionQuestions[currentQuestionIndex]?.options?.map((option, idx) => (
                <motion.button
                  key={idx}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleOptionSelect(option)}
                  disabled={isTyping}
                  className="bg-white border-2 border-slate-100 hover:border-yellow-400 hover:bg-yellow-50 text-slate-700 font-medium py-3 px-4 rounded-xl transition-all text-left flex items-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-500 flex-shrink-0">
                    {String.fromCharCode(65 + idx)}
                  </div>
                  <span className="text-sm">{option}</span>
                </motion.button>
              ))}
            </div>
          )}

          {step === 'SUMMARY' && (
            <div className="space-y-4 p-4 bg-blue-50/50 rounded-2xl border border-blue-100/50 shadow-inner">
              {isSaving && (
                <div className="flex items-center justify-center gap-2 text-sm text-slate-500 animate-pulse bg-slate-50 py-2 rounded-lg">
                  <RefreshCw size={16} className="animate-spin" /> Đang lưu kết quả vào Google Sheet...
                </div>
              )}
              {saveStatus === 'success' && (
                <div className="flex items-center justify-center gap-2 text-sm text-green-600 bg-green-50 py-2 rounded-lg font-medium">
                  <CheckCircle2 size={16} /> Đã lưu kết quả thành công!
                </div>
              )}
              {saveStatus === 'error' && (
                <div className="flex items-center justify-center gap-2 text-sm text-red-600 bg-red-50 py-2 rounded-lg font-medium">
                  <AlertCircle size={16} /> Lỗi lưu kết quả. Kiểm tra cấu hình Secrets!
                </div>
              )}
              
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={resetQuiz}
                  className="bg-slate-800 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-slate-900 transition-all text-sm"
                >
                  <RefreshCw size={18} /> Ôn tập lại
                </button>
                <button
                  onClick={() => {
                    setStep('LEADERBOARD');
                    fetchLeaderboard();
                  }}
                  className="bg-yellow-400 text-yellow-900 font-bold py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-yellow-500 transition-all text-sm"
                >
                  <Medal size={18} /> Bảng xếp hạng
                </button>
                <button
                  onClick={() => addGemiMessage("Hẹn gặp lại bạn vào lần tới nhé! Chúc bạn học tốt! ❤️")}
                  className="col-span-2 bg-green-500 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-green-600 transition-all text-sm"
                >
                  Kết thúc <CheckCircle2 size={18} />
                </button>
              </div>
            </div>
          )}

          {step === 'TEACHER_LOGIN' && (
            <div className="space-y-4">
              <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100 flex items-center gap-3">
                <Lock className="text-blue-500" />
                <p className="text-sm text-blue-700 font-medium">Đăng nhập hệ thống quản lý.</p>
              </div>
              
              {loginStatus && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                    loginStatus.type === 'success' ? 'bg-green-100 text-green-700' :
                    loginStatus.type === 'error' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'
                  }`}
                >
                  {loginStatus.type === 'success' ? <CheckCircle2 size={14} /> : 
                   loginStatus.type === 'error' ? <AlertCircle size={14} /> : <RefreshCw size={14} className="animate-spin" />}
                  {loginStatus.message}
                </motion.div>
              )}

              <form onSubmit={handleTeacherLogin} className="space-y-3">
                <input
                  type="text"
                  value={loginForm.username}
                  onChange={(e) => setLoginForm({...loginForm, username: e.target.value})}
                  placeholder="Tên đăng nhập..."
                  className="w-full px-5 py-3 rounded-xl border-2 border-slate-100 focus:border-blue-400 focus:outline-none transition-all font-medium"
                  autoFocus
                />
                <input
                  type="password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({...loginForm, password: e.target.value})}
                  placeholder="Mật khẩu..."
                  className="w-full px-5 py-3 rounded-xl border-2 border-slate-100 focus:border-blue-400 focus:outline-none transition-all font-medium"
                />
                <div className="flex gap-2 pt-2">
                  <button 
                    type="submit"
                    disabled={isLoadingLeaderboard}
                    className="flex-1 bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
                  >
                    {isLoadingLeaderboard ? <RefreshCw className="animate-spin" size={18} /> : 'Đăng nhập'}
                  </button>
                  <button 
                    type="button"
                    onClick={() => setStep('NAME_INPUT')}
                    className="flex-1 bg-slate-100 text-slate-500 font-bold py-3 rounded-xl hover:bg-slate-200 transition-all"
                  >
                    Hủy
                  </button>
                </div>
              </form>
              <p className="text-[10px] text-center text-slate-400 italic">Mặc định: admin / 123456</p>
            </div>
          )}
        </div>
      </div>

      {/* Footer Stats */}
      {step === 'QUESTIONING' && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mt-6 flex gap-8"
        >
          <div className="flex items-center gap-2">
            <div className="p-2 bg-yellow-100 rounded-lg text-yellow-600">
              <Trophy size={18} />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase">Điểm số</p>
              <p className="text-lg font-bold text-slate-700">{score}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
              <Star size={18} />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase">Cửa ải</p>
              <p className="text-lg font-bold text-slate-700">{currentQuestionIndex + 1}/{questionCount}</p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Decorative Elements */}
      <div className="fixed top-20 left-10 opacity-10 pointer-events-none hidden lg:block">
        <BrainCircuit size={120} />
      </div>
      <div className="fixed bottom-20 right-10 opacity-10 pointer-events-none hidden lg:block">
        <Trophy size={120} />
      </div>
    </div>
  );
}
