/**
 * Firebase Web SDK — Đăng nhập Google cho VI HOPDONG
 * Các giá trị cấu hình Firebase Web là định danh công khai phía client (bảo mật xác thực được thực thi
 * phía server bằng cách xác minh ID token RS256 tại FastAPI /api/v1/auth/google).
 */
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDWvZL0ChrctpxSBzdHUQeRxws_5BcYCyI',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'web-ai-hop-dong.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'web-ai-hop-dong',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'web-ai-hop-dong.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '12933383875',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:12933383875:web:85842583456f6353e68476',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-GXZ1EJ2HH4',
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function signInWithGoogleFirebase() {
  const result = await signInWithPopup(firebaseAuth, googleProvider);
  const idToken = await result.user.getIdToken(true);
  return { idToken, firebaseUser: result.user };
}

export async function signOutFirebase() {
  try {
    await signOut(firebaseAuth);
  } catch {
    // Bỏ qua nếu người dùng không đăng nhập qua Firebase
  }
}

export function formatFirebaseAuthError(err) {
  const code = err?.code || '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Bạn đã đóng cửa sổ đăng nhập Google.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Trình duyệt đang chặn cửa sổ popup. Vui lòng cho phép popup rồi thử lại.';
  }
  if (code === 'auth/unauthorized-domain') {
    return `Tên miền "${window.location.hostname}" chưa có trong Authorized domains của Firebase Console. Hãy thử mở bằng http://localhost:5173 hoặc thêm "${window.location.hostname}" trong Firebase Authentication → Settings → Authorized domains.`;
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Bạn chưa bật nhà cung cấp Google trong Firebase Console (Authentication → Sign-in method → Google).';
  }
  return err?.message || 'Đăng nhập bằng Google thất bại.';
}
