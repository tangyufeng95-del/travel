import {
  firebaseConfig,
  isAppCheckConfigured,
  isFirebaseConfigured,
  recaptchaEnterpriseSiteKey,
} from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.4.0';
export async function createFirebaseServices(fallback) {
  if (!isFirebaseConfigured) return { ...fallback, firebaseEnabled: false };

  const [{ initializeApp }, authSdk] = await Promise.all([
    import(`${SDK}/firebase-app.js`),
    import(`${SDK}/firebase-auth.js`),
  ]);
  const app = initializeApp(firebaseConfig);
  if (!isAppCheckConfigured) {
    const firebaseAuthOnly = authSdk.getAuth(app);
    const provider = new authSdk.GoogleAuthProvider();
    const authService = {
      ready: new Promise(resolve => {
        const stop = authSdk.onAuthStateChanged(firebaseAuthOnly, user => {
          stop();
          resolve(user);
        });
      }),
      currentUser: () => firebaseAuthOnly.currentUser,
      signIn: async () => (await authSdk.signInWithPopup(firebaseAuthOnly, provider)).user,
      signOut: () => authSdk.signOut(firebaseAuthOnly),
    };
    return {
      auth: authService,
      ai: fallback.ai,
      repo: fallback.repo,
      routes: fallback.routes,
      firebaseEnabled: true,
      firebaseAIEnabled: false,
    };
  }

  const [{ initializeAppCheck, ReCaptchaEnterpriseProvider }, aiSdk] = await Promise.all([
    import(`${SDK}/firebase-app-check.js`),
    import(`${SDK}/firebase-ai.js`),
  ]);
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(recaptchaEnterpriseSiteKey),
    isTokenAutoRefreshEnabled: true,
  });
  const auth = authSdk.getAuth(app);
  const provider = new authSdk.GoogleAuthProvider();
  const ai = aiSdk.getAI(app, { backend: new aiSdk.GoogleAIBackend() });
  const model = aiSdk.getGenerativeModel(ai, {
    model: 'gemini-3.8-flash',
    generationConfig: { responseMimeType: 'application/json', temperature: 0.4 },
  });
  const chatModel = aiSdk.getGenerativeModel(ai, {
    model: 'gemini-3.8-flash',
    systemInstruction: '你是 Roamwise 旅遊助理，請用繁體中文回答旅行規劃問題。資訊不確定時要明確說明，不可捏造營業時間、票價或即時交通資訊。',
  });
  const generate = async prompt => {
    const result = await model.generateContent(prompt);
    return JSON.parse(result.response.text());
  };

  const firebaseAuth = {
    ready: new Promise(resolve => {
      const stop = authSdk.onAuthStateChanged(auth, user => {
        stop();
        resolve(user);
      });
    }),
    currentUser: () => auth.currentUser,
    signIn: async () => (await authSdk.signInWithPopup(auth, provider)).user,
    signOut: () => authSdk.signOut(auth),
  };
  const firebaseAI = {
    createChat() {
      const chat = chatModel.startChat();
      return {
        async sendMessage(message) {
          const result = await chat.sendMessage(message);
          return result.response.text();
        },
      };
    },
    async discover(prompt, destination) {
      const result = await generate(`You are a travel planner. Suggest 4 real places in ${destination} for this preference: ${prompt}. Return JSON only: {"items":[{"name":"...","description":"...","locationText":"...","officialUrl":null,"ticketUrl":null,"priceAmount":null,"currency":null,"priceLabel":"","priceSourceUrl":null,"priceCheckedAt":null}]}. Never invent prices or URLs; use null when unknown.`);
      if (!Array.isArray(result.items)) throw Error('AI 回覆格式錯誤，請重試。');
      return { items: result.items.slice(0, 8).map(item => ({ ...item, priceAmount: null, currency: null, priceSourceUrl: null, priceCheckedAt: null })) };
    },
    async schedule(trip, items) {
      const result = await generate(`為 ${trip.destination} 的 ${trip.daysCount} 天旅程安排以下已選景點。交通偏好：${trip.preferredTransport}；節奏：${trip.pacePreference}。只安排提供的景點，輸出 JSON：{"days":[{"dayNumber":1,"items":[{"placeName":"景點名稱","startTime":"09:00","endTime":"10:30","aiReason":"安排原因"}]}]}. 每天都要出現在 days，時間使用 24 小時 HH:mm。景點：${JSON.stringify(items.map(x => x.name))}`);
      if (!Array.isArray(result.days) || result.days.length !== trip.daysCount) throw Error('AI 排程格式錯誤，請重試。');
      return result;
    },
    async review(trip) {
      const result = await generate(`檢查以下旅行計畫的節奏、時間衝突和交通風險，回傳繁體中文 JSON：{"warnings":["..."]}。只指出可由資料判斷的問題，不要聲稱已查證營業時間或即時路線。行程：${JSON.stringify(trip)}`);
      if (!Array.isArray(result.warnings)) throw Error('AI 健檢格式錯誤，請重試。');
      return { warnings: result.warnings.slice(0, 5) };
    },
  };

  return { auth: firebaseAuth, ai: firebaseAI, repo: fallback.repo, routes: fallback.routes, firebaseEnabled: true, firebaseAIEnabled: true };
}

