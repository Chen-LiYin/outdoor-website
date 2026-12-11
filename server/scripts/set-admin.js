// 設定（或修改）後台帳號密碼：在 server 資料夾執行 npm run set-admin
// 會把帳號、密碼的雜湊值寫進 server/.env；密碼本身不會存在任何地方
// 也會順便產生 JWT_SECRET（已經有就沿用；加上 --rotate 會換一組新的，所有已登入的裝置都會被登出）
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const readline = require("readline");
const bcrypt = require("bcryptjs");

const ENV_PATH = path.join(__dirname, "..", ".env");

function ask(question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      // 輸入密碼時不要顯示在畫面上
      rl._writeToOutput = (s) => {
        if (s.includes(question)) rl.output.write(s);
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer);
    });
  });
}

function setEnvValue(content, key, value) {
  const line = `${key}='${value}'`;
  const pattern = new RegExp(`^${key}=.*$`, "m");
  return pattern.test(content) ? content.replace(pattern, line) : `${content.trimEnd()}\n${line}\n`;
}

(async () => {
  const username = (await ask("後台帳號：")).trim();
  if (!username) return console.error("帳號不能是空的");

  const password = await ask("密碼（至少 10 個字）：", { hidden: true });
  if (password.length < 10) return console.error("密碼至少要 10 個字");
  const confirm = await ask("再輸入一次密碼：", { hidden: true });
  if (password !== confirm) return console.error("兩次密碼不一樣");

  let env = fs.existsSync(ENV_PATH) ? fs.readFileSync(ENV_PATH, "utf8") : "";
  env = setEnvValue(env, "ADMIN_USERNAME", username);
  env = setEnvValue(env, "ADMIN_PASSWORD_HASH", await bcrypt.hash(password, 12));

  const hasSecret = /^JWT_SECRET=.+$/m.test(env);
  if (!hasSecret || process.argv.includes("--rotate")) {
    env = setEnvValue(env, "JWT_SECRET", crypto.randomBytes(48).toString("hex"));
  }

  fs.writeFileSync(ENV_PATH, env);
  console.log("✅ 已寫入 server/.env，請重新啟動後端（nodemon 會自動重啟）");
})();
