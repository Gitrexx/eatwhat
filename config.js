// Firebase Web 配置：在 Firebase 控制台 → 项目设置 → 你的应用 → SDK 配置 里复制过来。
// 这些值本来就是公开的（会出现在每个访问者的浏览器里），安全靠的是 firestore.rules，不是藏 key。
export const firebaseConfig = {
  apiKey: "AIzaSyAjgtoysc64Jd6Fbe1IVrraOsMbY0p_2XI",
  authDomain: "eatwhat-af23f.firebaseapp.com",
  projectId: "eatwhat-af23f",
  appId: "1:36849656515:web:72132e66b84f6fad7b3876",
};

// "今天"按这个时区算，不要用 UTC
export const TIMEZONE = "Asia/Singapore";

// 最近 N 天内吃过的会变灰（不含今天）
export const GREY_DAYS = 2;

// 加载多少天的历史记录（用来算"上次吃：N 天前"）
export const HISTORY_DAYS = 60;

// 两个人的称呼，显示在头像上。按 Firebase Auth 的 UID 对应（控制台 → Authentication → Users 的 User UID 列）。
// UID 不是秘密（安全靠 firestore.rules），可以 push。没填或者对不上时，头像显示「你」/「TA」。
// 第一个人的头像用主色，第二个人用点缀色（随配色变）。
export const MEMBERS = [
  { uid: "tCZbnITEqjUkhTXNBko935YQHIT2", name: "Rex" },
  { uid: "KkvWRAWosoUKmSTqI2SKYREBWis1", name: "Tian" },
];
