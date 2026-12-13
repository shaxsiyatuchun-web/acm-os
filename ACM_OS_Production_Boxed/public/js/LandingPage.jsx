window.ACM = window.ACM || {};

window.ACM.LandingPage = function LandingPage({ toast, openAuth }) {
  const { useState } = React;
  const { Icon, AUTH_FEATURES } = window.ACM;
  const [landingRole, setLandingRole] = useState("admin");
  const [landingMockTab, setLandingMockTab] = useState("dashboard");
  const [openFaq, setOpenFaq] = useState(0);

      const roleData = {
        admin: {
          badge: "Administrator / Direktor",
          title: "Markaz balansi bir qarashda.",
          desc: "Tushum, xarajatlar, qarzdorlik va filiallar tahlili real vaqtda. Ustozlar KPI'si va maosh hisob-kitobi, to'lov cheklari va zaxira nusxa — hammasi bir joyda.",
          pills: ["Moliya & Kassa", "Filiallar tahlili", "Ustozlar KPI", "JSON Zaxira"],
          cards: [
            { k: "Oylik tushum", v: "48 500 000 so'm", c: "text-emerald-400" },
            { k: "Sof foyda", v: "31 200 000 so'm", c: "text-indigo-400" },
            { k: "Qarzdorlik", v: "3 400 000 so'm", c: "text-rose-400" },
            { k: "Faol o'quvchilar", v: "184 nafar", c: "text-cyan-400" }
          ]
        },
        teacher: {
          badge: "Ustoz Kabineti",
          title: "Faqat o'z guruhlaringiz va elektron jurnal.",
          desc: "Ustoz tizimga kirganda faqat o'ziga biriktirilgan guruhlar, o'quvchi ismlari va elektron jurnalni ko'radi. Davomat belgilash, baho qo'yish va XP berish bir necha soniyada.",
          pills: ["Elektron Jurnal", "Davomat & Baho", "XP Rag'batlantirish", "Shaxsiy KPI"],
          cards: [
            { k: "Mening guruhlarim", v: "4 ta faol guruh", c: "text-indigo-400" },
            { k: "Bugungi darslar", v: "14:00 · IELTS B2", c: "text-cyan-400" },
            { k: "Jurnal holati", v: "12/12 belgilandi", c: "text-emerald-400" },
            { k: "Hisoblangan KPI", v: "40% · Avtomatik", c: "text-violet-400" }
          ]
        },
        leads: {
          badge: "Lidlar & Qabul",
          title: "Hech bir murojaat e'tibordan chetda qolmaydi.",
          desc: "Yangi lidlarni bosqichma-bosqich kuzating: Yangi lid, Qo'ng'iroq qilindi, Sinov darsi. O'quvchi rozilik bildirganda esa bir bosishda asosiy bazaga o'tkazing.",
          pills: ["Lidlar Voronkasi", "Sinov darslari", "1 klikda o'tkazish", "Manba tahlili"],
          cards: [
            { k: "Yangi lidlar", v: "18 ta murojaat", c: "text-cyan-400" },
            { k: "Sinov darsida", v: "9 nafar", c: "text-amber-400" },
            { k: "O'quvchiga aylandi", v: "14 nafar (78%)", c: "text-emerald-400" },
            { k: "Asosiy manba", v: "Instagram & Telegram", c: "text-indigo-400" }
          ]
        }
      };

      const faqs = [
        ["Tizimni ishga tushirish qancha vaqt oladi?", "Ro'yxatdan o'tib emailingizni 6 xonali kod bilan tasdiqlagan zahotingiz markazingiz uchun toza panel ochiladi. Filial, kurs, ustoz va guruhlarni 5 daqiqada qo'shishingiz mumkin."],
        ["Ustozlar markazning moliya va boshqa guruhlarini ko'radimi?", "Yo'q. Ustozlar alohida kabinetga kiradi va server darajasida cheklangan: ular faqat o'z guruhlari, o'quvchi ismlari va elektron jurnalni ko'radi. To'lovlar, qarzlar va lidlar yopiq turadi."],
        ["Ma'lumotlar xavfsizligi qanday ta'minlangan?", "Barcha ma'lumotlar brauzerda emas, serverda saqlanadi. Parollar bcrypt bilan shifrlanadi, sessiyalar httpOnly cookie orqali ishlaydi, tasdiqlash kodlari esa emailga yuboriladi."],
        ["Ma'lumotlarni zaxira (backup) qilib olish mumkinmi?", "Ha, Administrator panelidagi Sozlamalar bo'limidan istalgan vaqtda barcha bazani JSON formatida yuklab olishingiz va kerak bo'lganda qayta tiklashingiz mumkin."]
      ];

      const activeRole = roleData[landingRole];

      return (
        <div className="min-h-screen bg-[#050816] text-white selection:bg-indigo-500 selection:text-white overflow-x-hidden">
          {toast && (
            <div className={`fixed top-5 right-5 z-50 max-w-sm px-5 py-3.5 rounded-xl shadow-2xl font-medium text-sm border ${toast.type === "error" ? "bg-rose-600 border-rose-400" : "bg-indigo-600 border-indigo-400"}`}>
              {toast.msg}
            </div>
          )}

          {/* Top Promo Strip */}
          <div className="bg-indigo-950/60 border-b border-white/10 text-center py-2 px-4 text-xs text-slate-300">
            <span className="inline-flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span><strong className="text-white">ACM | OS</strong> — O'quv markazlari uchun yagona boshqaruv tizimi · Email tasdiqlash va rolga qarab alohida kabinet</span>
            </span>
          </div>

          {/* Sticky Navbar */}
          <header className="sticky top-0 z-40 backdrop-blur-xl bg-[#050816]/80 border-b border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
              <a href="#" className="flex items-center gap-3 shrink-0">
                <img src="./logo.jpg" alt="ACM | OS" className="w-10 h-10 rounded-xl object-cover border border-indigo-400/30 shadow-lg shadow-indigo-500/20" />
                <div>
                  <div className="font-extrabold text-base tracking-wide leading-none">ACM <span className="text-indigo-400">|</span> OS</div>
                  <div className="text-[9px] tracking-[0.22em] text-slate-400 mt-0.5">ACADEMIC CENTER OS</div>
                </div>
              </a>

              <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
                <a href="#imkoniyatlar" className="hover:text-white transition">Imkoniyatlar</a>
                <a href="#rollar" className="hover:text-white transition">Panellar</a>
                <a href="#afzalliklar" className="hover:text-white transition">Nega ACM | OS?</a>
                <a href="#savollar" className="hover:text-white transition">Savollar</a>
              </nav>

              <div className="flex items-center gap-2.5">
                <button onClick={() => openAuth("login")} className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-200 hover:text-white hover:bg-white/5 border border-white/10 transition">
                  Kirish
                </button>
                <button onClick={() => openAuth("register")} className="acm-btn px-4 py-2 rounded-lg text-sm font-semibold text-white shadow-lg shadow-indigo-500/25">
                  Bepul boshlash →
                </button>
              </div>
            </div>
          </header>

          {/* Hero Section */}
          <section className="relative pt-14 pb-20 lg:pt-20 lg:pb-28 overflow-hidden">
            <div className="acm-grid"></div>
            <div className="acm-blob b1"></div>
            <div className="acm-blob b2"></div>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
              <div className="text-center max-w-3xl mx-auto">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.05] border border-white/10 text-xs font-medium text-indigo-300 mb-6 acm-fade">
                  <span className="acm-live"></span>
                  O'quv markazlari va akademiyalar uchun zamonaviy CRM
                </div>
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] mb-6 acm-fade" style={{ animationDelay: ".1s" }}>
                  O'quv markazingiz. <span className="acm-shimmer">Bitta tizimda.</span>
                </h1>
                <p className="text-base sm:text-lg text-slate-300/90 leading-relaxed mb-8 acm-fade" style={{ animationDelay: ".2s" }}>
                  Lidlar voronkasi, guruhlar va dars jadvali, elektron jurnal, to'lov cheklari, qarzdorlik va ustozlar KPI'si — direktor va ustozlar uchun yagona platforma.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3.5 mb-14 acm-fade" style={{ animationDelay: ".3s" }}>
                  <button onClick={() => openAuth("register")} className="acm-btn px-7 py-3.5 rounded-xl font-semibold text-sm sm:text-base text-white shadow-xl shadow-indigo-500/30">
                    Markazni ulash — Bepul →
                  </button>
                  <button onClick={() => openAuth("login")} className="px-7 py-3.5 rounded-xl font-semibold text-sm sm:text-base bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 text-white transition">
                    Tizimga kirish
                  </button>
                </div>
              </div>

              {/* Interactive Dashboard Mockup (educrm.pro style) */}
              <div className="max-w-5xl mx-auto rounded-2xl border border-white/15 bg-[#0b1024]/90 backdrop-blur-xl shadow-2xl shadow-indigo-950/50 overflow-hidden acm-rise">
                <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-white/10 bg-white/[0.02]">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-rose-500/80"></span>
                    <span className="w-3 h-3 rounded-full bg-amber-500/80"></span>
                    <span className="w-3 h-3 rounded-full bg-emerald-500/80"></span>
                    <span className="ml-3 text-xs font-semibold text-slate-400">ACM | OS — Administrator Paneli (Namuna)</span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-white/[0.04] p-1 rounded-lg border border-white/10">
                    {[["dashboard", "Boshqaruv"], ["schedule", "Guruhlar & Jadval"], ["finance", "Moliya"]].map(([id, lbl]) => (
                      <button key={id} onClick={() => setLandingMockTab(id)} className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${landingMockTab === id ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"}`}>
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12">
                  {/* Mock Sidebar */}
                  <div className="hidden md:block md:col-span-3 border-r border-white/10 p-4 space-y-1.5 bg-white/[0.01]">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-3 mb-2">Asosiy bo'limlar</div>
                    {[
                      ["dashboard", "Boshqaruv Paneli", "dashboard"],
                      ["leads", "Lidlar Voronkasi", "leads"],
                      ["students", "O'quvchilar Bazasi", "users"],
                      ["schedule", "Guruhlar & Jadval", "groups"],
                      ["teachers", "Ustozlar & KPI", "teachers"],
                      ["finance", "Moliya & Kassa", "finance"]
                    ].map(([id, label, ico]) => (
                      <div key={id} onClick={() => ["dashboard", "schedule", "finance"].includes(id) && setLandingMockTab(id)} className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer transition ${landingMockTab === id ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/30" : "text-slate-400 hover:bg-white/[0.04]"}`}>
                        <Icon name={ico} className="w-4 h-4 shrink-0" />
                        <span>{label}</span>
                      </div>
                    ))}
                  </div>

                  {/* Mock Content */}
                  <div className="md:col-span-9 p-5 sm:p-6">
                    {landingMockTab === "dashboard" && (
                      <div className="space-y-5">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          {[
                            ["O'quvchilar", "184 nafar", "+14 bu oy", "text-indigo-400"],
                            ["Oylik tushum", "48.5 mln", "Naqd & Karta", "text-emerald-400"],
                            ["Qarzdorlik", "3.4 mln", "11 o'quvchi", "text-rose-400"],
                            ["Faol guruhlar", "16 ta", "4 xonada", "text-cyan-400"]
                          ].map(([t, val, sub, cls]) => (
                            <div key={t} className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                              <div className="text-[11px] text-slate-400">{t}</div>
                              <div className={`text-lg font-extrabold mt-1 ${cls}`}>{val}</div>
                              <div className="text-[10px] text-slate-500 mt-0.5">{sub}</div>
                            </div>
                          ))}
                        </div>
                        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                          <div className="flex items-center justify-between mb-3">
                            <div className="text-xs font-bold text-slate-200">Oxirgi to'lovlar va cheklar</div>
                            <span className="text-[11px] text-indigo-400">Avtomatik balans yangilanishi</span>
                          </div>
                          <div className="space-y-2 text-xs">
                            {[
                              ["PAY-84921", "Azizbek Karimov", "IELTS 7.0", "+650 000 so'm", "Karta"],
                              ["PAY-84920", "Madina Usmonova", "Frontend React", "+800 000 so'm", "Naqd"],
                              ["PAY-84919", "Javohir Tursunov", "Matematika", "+500 000 so'm", "Click / Payme"]
                            ].map(([id, name, grp, amt, m]) => (
                              <div key={id} className="flex items-center justify-between py-2 px-3 rounded-lg bg-white/[0.02] border border-white/5">
                                <div className="flex items-center gap-3">
                                  <span className="font-mono text-[11px] text-slate-500">{id}</span>
                                  <span className="font-semibold text-slate-200">{name}</span>
                                  <span className="hidden sm:inline text-slate-400">· {grp}</span>
                                </div>
                                <div className="flex items-center gap-2.5">
                                  <span className="text-[10px] px-2 py-0.5 rounded bg-white/5 text-slate-300">{m}</span>
                                  <span className="font-bold text-emerald-400">{amt}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {landingMockTab === "schedule" && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-sm font-bold">Bugungi guruhlar va dars jadvali</div>
                            <div className="text-xs text-slate-400">Chilonzor filiali · Dushanba / Chorshanba / Juma</div>
                          </div>
                          <span className="text-xs px-2.5 py-1 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">6 ta faol guruh</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          {[
                            ["09:00 – 10:30", "General English B1", "Dilnoza K. · 2-xona", "14/15 o'quvchi"],
                            ["10:45 – 12:15", "Matematika DTM", "Jasur T. · 3-xona", "16/16 o'quvchi"],
                            ["14:00 – 15:30", "Frontend & React", "Sardor U. · IT-xona", "12/14 o'quvchi"],
                            ["16:00 – 17:30", "IELTS Intensive", "Dilnoza K. · 1-xona", "11/12 o'quvchi"]
                          ].map(([time, title, meta, cnt]) => (
                            <div key={title} className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col justify-between gap-2">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-semibold text-cyan-400">{time}</span>
                                <span className="text-[11px] text-slate-400">{cnt}</span>
                              </div>
                              <div className="font-bold text-sm text-white">{title}</div>
                              <div className="text-[11px] text-slate-400">{meta}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {landingMockTab === "finance" && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-sm font-bold">Ustozlar KPI va oylik hisob-kitobi</div>
                            <div className="text-xs text-slate-400">Guruhdagi o'quvchilar va KPI foizi asosida avtomatik hisoblanadi</div>
                          </div>
                        </div>
                        <div className="space-y-2.5 text-xs">
                          {[
                            ["Dilnoza Karimova", "Ingliz tili", "3 guruh · 38 o'quvchi", "40% KPI", "9 120 000 so'm"],
                            ["Sardorbek Yusupov", "IT / Frontend", "2 guruh · 24 o'quvchi", "45% KPI", "8 640 000 so'm"],
                            ["Jasur Tursunov", "Matematika", "3 guruh · 42 o'quvchi", "35% KPI", "7 350 000 so'm"]
                          ].map(([name, subj, info, kpi, sal]) => (
                            <div key={name} className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <div className="font-bold text-sm text-white">{name}</div>
                                <div className="text-[11px] text-slate-400">{subj} · {info}</div>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="px-2.5 py-1 rounded-md bg-indigo-500/20 text-indigo-300 font-semibold">{kpi}</span>
                                <span className="font-extrabold text-sm text-emerald-400">{sal}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <p className="text-center text-sm text-slate-400 max-w-2xl mx-auto mt-8">
                Excel jadvallari, daftarlar va tarqoq chatlar o'rniga — bitta tizim. Kim keldi, kim to'lamadi, qaysi guruh to'ldi — ertalab ochganingizda hammasi tayyor turadi.
              </p>
            </div>
          </section>

          {/* Role-Based Panels Section */}
          <section id="rollar" className="py-20 border-t border-white/10 bg-white/[0.01]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center max-w-2xl mx-auto mb-12">
                <div className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-400 mb-2">Har bir rol — o'z paneli</div>
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Kim nima qilishi kerakligini tizim biladi.</h2>
              </div>

              <div className="flex flex-wrap justify-center gap-2.5 mb-10">
                {[
                  ["admin", "Direktor / Admin"],
                  ["teacher", "Ustoz kabineti"],
                  ["leads", "Lidlar & Qabul"]
                ].map(([key, label]) => (
                  <button key={key} onClick={() => setLandingRole(key)} className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition border ${landingRole === key ? "bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-500/25" : "bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.07]"}`}>
                    {label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center rounded-2xl border border-white/10 bg-[#0b1024]/70 p-6 sm:p-10">
                <div className="lg:col-span-6 space-y-5">
                  <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                    {activeRole.badge}
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold">{activeRole.title}</h3>
                  <p className="text-slate-300 leading-relaxed text-sm sm:text-base">{activeRole.desc}</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {activeRole.pills.map(pill => (
                      <span key={pill} className="px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-xs font-medium text-slate-200">
                        ✓ {pill}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {activeRole.cards.map(item => (
                    <div key={item.k} className="p-4 rounded-xl bg-white/[0.03] border border-white/10">
                      <div className="text-xs text-slate-400">{item.k}</div>
                      <div className={`text-lg font-extrabold mt-1.5 ${item.c}`}>{item.v}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Stats Strip */}
          <section id="afzalliklar" className="py-14 border-t border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
              {[
                ["06+", "asosiy modul — hammasi bitta tizimda"],
                ["02", "alohida kabinet: Direktor va Ustoz"],
                ["100%", "server xavfsizligi: bcrypt + httpOnly"],
                ["1 daqiqa", "ro'yxatdan o'tish va ishga tushirish"]
              ].map(([num, txt]) => (
                <div key={num} className="p-6 rounded-2xl bg-white/[0.02] border border-white/10">
                  <div className="text-3xl sm:text-4xl font-extrabold acm-shimmer">{num}</div>
                  <div className="text-xs sm:text-sm text-slate-400 mt-2">{txt}</div>
                </div>
              ))}
            </div>
          </section>

          {/* Features Grid */}
          <section id="imkoniyatlar" className="py-20 border-t border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center max-w-2xl mx-auto mb-14">
                <div className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-400 mb-2">Imkoniyatlar</div>
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Davomat va to'lovdan ancha ko'proq.</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {AUTH_FEATURES.map(([icon, title, text]) => (
                  <div key={title} className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 hover:border-indigo-500/40 hover:bg-white/[0.05] transition group">
                    <div className="acm-ico w-12 h-12 rounded-xl flex items-center justify-center mb-4 group-hover:scale-105 transition">
                      <Icon name={icon} className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-bold mb-2">{title}</h3>
                    <p className="text-sm text-slate-400 leading-relaxed">{text}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* FAQ Section */}
          <section id="savollar" className="py-20 border-t border-white/10 bg-white/[0.01]">
            <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center mb-12">
                <div className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-400 mb-2">Savollar</div>
                <h2 className="text-3xl font-extrabold tracking-tight">Ko'p beriladigan savollar</h2>
              </div>
              <div className="space-y-3">
                {faqs.map(([q, a], idx) => (
                  <div key={q} className="rounded-xl border border-white/10 bg-white/[0.02] overflow-hidden">
                    <button onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)} className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-sm sm:text-base hover:bg-white/[0.03] transition">
                      <span>{q}</span>
                      <span className="text-indigo-400 text-xl leading-none">{openFaq === idx ? "−" : "+"}</span>
                    </button>
                    {openFaq === idx && (
                      <div className="px-5 pb-4 text-sm text-slate-400 leading-relaxed border-t border-white/5 pt-3">
                        {a}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Bottom CTA Banner */}
          <section className="py-20 border-t border-white/10">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="relative rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/80 via-[#0b1024] to-cyan-950/50 p-8 sm:p-12 text-center overflow-hidden">
                <h2 className="text-3xl sm:text-4xl font-extrabold mb-4">Ertangi ertalabdan — tartibli markaz.</h2>
                <p className="text-slate-300 max-w-xl mx-auto mb-8 text-sm sm:text-base">
                  Ro'yxatdan o'ting, filial va guruhlarni qo'shing — qolganini tizim o'zi bajaradi.
                </p>
                <div className="flex flex-wrap justify-center gap-3.5">
                  <button onClick={() => openAuth("register")} className="acm-btn px-7 py-3.5 rounded-xl font-semibold text-white shadow-xl shadow-indigo-500/30">
                    Ro'yxatdan o'tish →
                  </button>
                  <button onClick={() => openAuth("login")} className="px-7 py-3.5 rounded-xl font-semibold bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white transition">
                    Kirish
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Footer */}
          <footer className="border-t border-white/10 py-10 text-sm text-slate-400">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="font-extrabold text-white">ACM <span className="text-indigo-400">|</span> OS</span>
                <span className="text-xs text-slate-500">· Academic Center Management Operating System</span>
              </div>
              <div className="flex flex-wrap items-center gap-6 text-xs">
                <a href="#imkoniyatlar" className="hover:text-white transition">Imkoniyatlar</a>
                <a href="#rollar" className="hover:text-white transition">Panellar</a>
                <a href="#savollar" className="hover:text-white transition">Savollar</a>
                <button onClick={() => openAuth("login")} className="hover:text-white transition">Kirish</button>
                <button onClick={() => openAuth("register")} className="text-indigo-400 hover:underline">Ro'yxatdan o'tish</button>
              </div>
              <div className="text-xs text-slate-500">© 2026 ACM | OS. Barcha huquqlar himoyalangan.</div>
            </div>
          </footer>
        </div>
      );
};
