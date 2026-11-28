// Google 登录 / 登出
import { auth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "./firebase.js";

export const onUserChanged = (cb) => onAuthStateChanged(auth, cb);

export function login() {
  // 用 popup 而不是 redirect：站点在 github.io、authDomain 在 firebaseapp.com，
  // redirect 在 Safari 这种阻止第三方存储的浏览器上容易失败
  return signInWithPopup(auth, new GoogleAuthProvider());
}

export const logout = () => signOut(auth);
