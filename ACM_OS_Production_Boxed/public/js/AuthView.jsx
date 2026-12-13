window.ACM = window.ACM || {};

window.ACM.AuthView = function AuthView({
  toast, authScreen, setAuthScreen, setShowAuth,
  emailInput, setEmailInput, passwordInput, setPasswordInput,
  nameInput, setNameInput, otpInput, setOtpInput,
  handleLogin, triggerOtp, handleVerifyOtp, resend
}) {
  const { Icon, AUTH_FEATURES, AUTH_TICKS } = window.ACM;

    const inp = "w-full px-3.5 py-2.5 rounded-lg bg-white/[0.04] border border-white/10 focus:border-indigo-400 focus:bg-white/[0.07] outline-none text-sm transition placeholder:text-slate-500";
    const btn = "acm-btn w-full py-2.5 rounded-lg font-semibold text-sm text-white active:scale-[.98]";
    const link = "text-indigo-400 hover:underline";
    return (
      <div className="min-h-screen bg-[#050816] text-white flex">
        {toast && (
          <div className={`fixed top-5 right-5 z-50 max-w-sm px-5 py-3.5 rounded-xl shadow-2xl font-medium text-sm border ${toast.type === "error" ? "bg-rose-600 border-rose-400" : "bg-indigo-600 border-indigo-400"}`}>
            {toast.msg}
          </div>
        )}

        <div className="relative hidden lg:flex lg:w-[56%] overflow-hidden flex-col justify-between p-14 border-r border-white/5">
          <div className="acm-grid"></div>
          <div className="acm-blob b1"></div><div className="acm-blob b2"></div><div className="acm-blob b3"></div>
          {Array.from({ length: 16 }).map((_, i) => <span key={i} className="acm-star" style={{ left: `${(i * 37 + 11) % 100}%`, top: `${(i * 53 + 7) % 100}%`, animationDelay: `${(i % 8) * 0.55}s` }}></span>)}
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-12 acm-fade">
              <div className="flex items-center gap-3">
                <img src="./logo.jpg" alt="ACM | OS" className="w-12 h-12 rounded-xl object-cover border border-indigo-400/30 shadow-lg shadow-indigo-500/20" />
                <div>
                  <div className="font-extrabold text-lg tracking-wide">ACM <span className="text-indigo-400">|</span> OS</div>
                  <div className="text-[10px] tracking-[0.25em] text-slate-400">ACADEMIC CENTER MANAGEMENT</div>
                </div>
              </div>
              <button type="button" onClick={() => setShowAuth(false)} className="px-3.5 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-medium text-slate-300 hover:text-white transition">
                ← Bosh sahifaga
              </button>
            </div>
            <h1 className="text-5xl xl:text-6xl font-extrabold leading-[1.05] tracking-tight mb-5 acm-fade" style={{ animationDelay: ".15s" }}>
              O'quv markazingizni <span className="acm-shimmer">bitta tizimda</span> boshqaring
            </h1>
            <p className="text-slate-400 mb-9 max-w-xl acm-fade" style={{ animationDelay: ".3s" }}>Moliya, guruhlar, ustozlar KPI'si va elektron jurnal — hammasi bir joyda.</p>
            <div className="space-y-3 max-w-xl">
              {AUTH_FEATURES.map(([icon, title, text], i) => (
                <div key={title} className="acm-row flex items-center gap-4 p-3.5 rounded-xl border border-white/10 bg-white/[0.03] backdrop-blur" style={{ "--i": i }}>
                  <div className="acm-ico w-10 h-10 rounded-lg flex items-center justify-center shrink-0"><Icon name={icon} className="w-5 h-5" /></div>
                  <div><div className="font-semibold text-sm">{title}</div><div className="text-xs text-slate-400">{text}</div></div>
                </div>
              ))}
            </div>
          </div>
          <div className="relative z-10 flex items-end justify-between gap-6 mt-10 acm-fade" style={{ animationDelay: "1.2s" }}>
            <div className="flex items-center gap-3 text-sm text-slate-300">
              <span className="acm-live"></span>
              <div className="h-6 overflow-hidden"><div className="acm-tick">{[...AUTH_TICKS, AUTH_TICKS[0]].map((t, i) => <div key={i} className="h-6 leading-6">✓ {t}</div>)}</div></div>
            </div>
            <svg width="220" height="70" viewBox="0 0 220 70" aria-hidden="true">
              <defs><linearGradient id="acmg" x1="0" x2="1"><stop offset="0" stopColor="#6366f1" /><stop offset="1" stopColor="#22d3ee" /></linearGradient></defs>
              <path className="acm-draw" d="M2 60 C30 58 40 44 66 46 S110 20 138 26 S190 6 218 8" fill="none" stroke="url(#acmg)" strokeWidth="3" strokeLinecap="round" />
              <circle className="acm-dot" cx="218" cy="8" r="4" fill="#22d3ee" />
            </svg>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-[340px] acm-rise">
            <div className="lg:hidden flex items-center justify-between mb-8">
              <div className="flex items-center gap-2.5">
                <img src="./logo.jpg" alt="ACM | OS" className="w-9 h-9 rounded-lg object-cover border border-indigo-400/30" />
                <div className="font-extrabold text-xl">ACM <span className="text-indigo-400">|</span> OS</div>
              </div>
              <button type="button" onClick={() => setShowAuth(false)} className="px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 text-xs text-slate-300">← Bosh sahifa</button>
            </div>

            {authScreen === "login" && (
              <form onSubmit={handleLogin} className="space-y-3.5">
                <div className="mb-5"><h2 className="text-xl font-bold">Xush kelibsiz</h2><p className="text-slate-400 text-xs mt-1">Admin yoki ustoz hisobingiz bilan kiring</p></div>
                <input type="email" required autoComplete="email" placeholder="Email" value={emailInput} onChange={e => setEmailInput(e.target.value)} className={inp} />
                <input type="password" required autoComplete="current-password" placeholder="Parol" value={passwordInput} onChange={e => setPasswordInput(e.target.value)} className={inp} />
                <div className="text-right -mt-1"><button type="button" onClick={() => triggerOtp("forgot")} className={"text-xs " + link}>Parolni unutdingizmi?</button></div>
                <button type="submit" className={btn}>Kirish</button>
                <div className="text-center text-xs text-slate-400 pt-1">Hisobingiz yo'qmi? <button type="button" onClick={() => setAuthScreen("register")} className={"font-semibold " + link}>Ro'yxatdan o'tish</button></div>
              </form>
            )}

            {authScreen === "register" && (
              <form onSubmit={(e) => { e.preventDefault(); triggerOtp("verify"); }} className="space-y-3.5">
                <div className="mb-5"><h2 className="text-xl font-bold">Markazingizni ulang</h2><p className="text-slate-400 text-xs mt-1">Emailingizga 6 xonali tasdiqlash kodi yuboriladi</p></div>
                <input type="text" required autoComplete="name" placeholder="Ism familiya" value={nameInput} onChange={e => setNameInput(e.target.value)} className={inp} />
                <input type="email" required autoComplete="email" placeholder="Email" value={emailInput} onChange={e => setEmailInput(e.target.value)} className={inp} />
                <input type="password" required minLength={8} autoComplete="new-password" placeholder="Parol (kamida 8 belgi)" value={passwordInput} onChange={e => setPasswordInput(e.target.value)} className={inp} />
                <button type="submit" className={btn}>Davom etish</button>
                <button type="button" onClick={() => setAuthScreen("login")} className="w-full text-xs text-slate-400 hover:text-white">Hisobim bor — kirish</button>
              </form>
            )}

            {(authScreen === "verify" || authScreen === "forgot") && (
              <form onSubmit={handleVerifyOtp} className="space-y-3.5">
                <div className="mb-5"><h2 className="text-xl font-bold">{authScreen === "verify" ? "Emailni tasdiqlang" : "Parolni tiklash"}</h2><p className="text-slate-400 text-xs mt-1">{emailInput} manziliga yuborilgan 6 xonali kodni kiriting</p></div>
                <input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required placeholder="000000" value={otpInput} onChange={e => setOtpInput(e.target.value.replace(/\D/g, ""))} className={inp + " text-center text-2xl tracking-[0.5em] font-bold"} />
                {authScreen === "forgot" && (
                  <input type="password" required minLength={8} autoComplete="new-password" placeholder="Yangi parol (kamida 8 belgi)" value={passwordInput} onChange={e => setPasswordInput(e.target.value)} className={inp} />
                )}
                <button type="submit" className={btn}>Tasdiqlash</button>
                <div className="flex justify-between text-xs">
                  <button type="button" onClick={() => authScreen === "verify" ? resend() : triggerOtp("forgot")} className={link}>Kodni qayta yuborish</button>
                  <button type="button" onClick={() => setAuthScreen("login")} className="text-slate-400 hover:text-white">Orqaga</button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    );
};
