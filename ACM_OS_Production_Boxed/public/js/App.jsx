const { useState, useEffect, useMemo } = React;
const { CLEAN_DB, formatMoney, Icon, LandingPage, AuthView } = window.ACM;

function App() {
  const [db, setDb] = useState(CLEAN_DB);
  const [ready, setReady] = useState(false); // server ma'lumoti yuklangandan keyingina saqlaymiz
  const api = async (url, method, body) => {
    const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "Xatolik yuz berdi");
    return j;
  };
  useEffect(() => {
    api("/api/me", "GET").then(j => { setDb(j.db); setAuthUser(j.user); setActiveTab(j.user.role === "teacher" ? "journal" : "dashboard"); setReady(true); }).catch(() => {});
  }, []);
  useEffect(() => {
    if (!ready || !authUser) return;
    const t = setTimeout(() => api("/api/db", "PUT", db).catch(e => showToast(e.message, "error")), 600);
    return () => clearTimeout(t);
  }, [db]);

  const [darkMode, setDarkMode] = useState(true);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  // Authentication State (No Demo Buttons)
  const [authUser, setAuthUser] = useState(null);
  const [authScreen, setAuthScreen] = useState("login"); // 'login' | 'register' | 'verify' | 'forgot'
  const [showAuth, setShowAuth] = useState(false);
  const openAuth = (screen = "login") => {
    setAuthScreen(screen);
    setShowAuth(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), type === "error" ? 8000 : 3500);
  };

  const [activeTab, setActiveTab] = useState("dashboard");
  const [selectedBranch, setSelectedBranch] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeReceipt, setActiveReceipt] = useState(null);
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [journalDate, setJournalDate] = useState(() => new Date().toISOString().slice(0, 10));

  // Universal Modal State
  const [modal, setModal] = useState(null); // { type, editItem }
  const [form, setForm] = useState({});

  const openModal = (type, editItem = null) => {
    setForm(editItem ? { ...editItem } : {});
    setModal({ type, editItem });
  };

  const enter = async (j) => {
    const me = await api("/api/me", "GET");
    setDb(me.db); setAuthUser(j.user); setReady(true); setOtpInput(""); setPasswordInput("");
    setActiveTab(j.user.role === "teacher" ? "journal" : "dashboard");
    showToast(`Xush kelibsiz, ${j.user.name}!`);
  };
  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const j = await api("/api/login", "POST", { email: emailInput, password: passwordInput });
      if (j.needsVerify) { setAuthScreen("verify"); showToast("Emailingiz tasdiqlanmagan. Yangi kod yuborildi."); return; }
      await enter(j);
    } catch (err) { showToast(err.message, "error"); }
  };
  const triggerOtp = async (targetScreen) => {
    if (!emailInput) { showToast("Email manzilini kiriting!", "error"); return; }
    try {
      if (targetScreen === "verify") await api("/api/register", "POST", { name: nameInput, email: emailInput, password: passwordInput });
      else await api("/api/forgot", "POST", { email: emailInput });
      setPasswordInput(targetScreen === "verify" ? passwordInput : "");
      setAuthScreen(targetScreen);
      showToast(`Tasdiqlash kodi ${emailInput} manziliga yuborildi.`);
    } catch (err) { showToast(err.message, "error"); }
  };
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    try {
      if (authScreen === "verify") await enter(await api("/api/verify", "POST", { email: emailInput, code: otpInput }));
      else {
        await api("/api/reset", "POST", { email: emailInput, code: otpInput, password: passwordInput });
        setAuthScreen("login"); setOtpInput(""); setPasswordInput("");
        showToast("Yangi parol saqlandi! Endi tizimga kiring.");
      }
    } catch (err) { showToast(err.message, "error"); }
  };

  // Metrics
  const filteredStudents = useMemo(() => {
    return db.students.filter(s => {
      const matchBranch = selectedBranch === "all" || s.branchId === selectedBranch;
      const matchQuery = !searchQuery || s.name.toLowerCase().includes(searchQuery.toLowerCase()) || (s.phone && s.phone.includes(searchQuery));
      return matchBranch && matchQuery;
    });
  }, [db.students, selectedBranch, searchQuery]);

  const totalRevenue = useMemo(() => db.payments.reduce((acc, p) => acc + Number(p.amount || 0), 0), [db.payments]);
  const totalExpenses = useMemo(() => db.expenses.reduce((acc, e) => acc + Number(e.amount || 0), 0), [db.expenses]);
  const totalDebt = useMemo(() => db.students.filter(s => Number(s.balance) < 0).reduce((acc, s) => acc + Math.abs(Number(s.balance)), 0), [db.students]);

  const teacherPayroll = useMemo(() => {
    return db.teachers.map(t => {
      const tGroups = db.groups.filter(g => g.teacherId === t.id);
      const gIds = tGroups.map(g => g.id);
      const tStudents = db.students.filter(s => gIds.includes(s.groupId));
      const gross = tStudents.reduce((sum, s) => {
        const grp = db.groups.find(g => g.id === s.groupId);
        const crs = db.courses.find(c => c.id === grp?.courseId);
        return sum + (crs ? Number(crs.price) : 0);
      }, 0);
      const kpiAmount = (gross * Number(t.kpiPercent || 0)) / 100;
      return {
        ...t,
        groupCount: tGroups.length,
        studentCount: tStudents.length,
        gross,
        kpiAmount,
        totalSalary: kpiAmount + Number(t.fixedBonus || 0)
      };
    });
  }, [db.teachers, db.groups, db.students, db.courses]);

  // Export / Import Backup
  const exportJson = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ACM_OS_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    showToast("Zaxira nusxa (JSON) yuklab olindi!");
  };

  const importJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        setDb(parsed);
        showToast("Ma'lumotlar bazasi muvaffaqiyatli tiklandi!");
      } catch {
        showToast("Noto'g'ri JSON fayl!", "error");
      }
    };
    reader.readAsText(file);
  };

  const clearAllData = () => {
    if (!window.confirm("Barcha kiritilgan ma'lumotlarni o'chirib, tizimni bo'sh karobka holatiga qaytarasizmi?")) return;
    setDb(CLEAN_DB);
    localStorage.removeItem("ACM_OS_PRODUCTION_BOXED_V1");
    showToast("Tizim tozalandi!");
  };

  // CRUD Save Handler
  const handleSaveForm = (e) => {
    e.preventDefault();
    const { type, editItem } = modal;

    if (type === "student") {
      if (editItem) {
        setDb(prev => ({
          ...prev,
          students: prev.students.map(s => s.id === editItem.id ? { ...s, ...form, balance: Number(form.balance || 0) } : s)
        }));
        showToast("O'quvchi ma'lumotlari yangilandi!");
      } else {
        const newStudent = {
          id: "stu_" + Date.now(),
          name: form.name,
          phone: form.phone || "",
          parentPhone: form.parentPhone || "",
          email: form.email || "",
          groupId: form.groupId || "",
          branchId: form.branchId || (db.branches[0]?.id || ""),
          balance: Number(form.balance || 0),
          xp: 0
        };
        setDb(prev => ({ ...prev, students: [newStudent, ...prev.students] }));
        showToast("Yangi o'quvchi qo'shildi!");
      }
    } else if (type === "teacher") {
      if (editItem) {
        setDb(prev => ({
          ...prev,
          teachers: prev.teachers.map(t => t.id === editItem.id ? { ...t, ...form, kpiPercent: Number(form.kpiPercent || 0), fixedBonus: Number(form.fixedBonus || 0) } : t)
        }));
        showToast("Ustoz ma'lumotlari yangilandi!");
      } else {
        const newTeacher = {
          id: "tch_" + Date.now(),
          name: form.name,
          subject: form.subject || "",
          phone: form.phone || "",
          email: form.email,
          password: form.password || "123456",
          kpiPercent: Number(form.kpiPercent || 40),
          fixedBonus: Number(form.fixedBonus || 0),
          branchId: form.branchId || (db.branches[0]?.id || "")
        };
        setDb(prev => ({ ...prev, teachers: [newTeacher, ...prev.teachers] }));
        showToast("Yangi ustoz qo'shildi!");
      }
    } else if (type === "course") {
      if (editItem) {
        setDb(prev => ({
          ...prev,
          courses: prev.courses.map(c => c.id === editItem.id ? { ...c, ...form, price: Number(form.price || 0), durationMonths: Number(form.durationMonths || 1) } : c)
        }));
        showToast("Kurs yangilandi!");
      } else {
        const newCourse = {
          id: "crs_" + Date.now(),
          name: form.name,
          price: Number(form.price || 0),
          durationMonths: Number(form.durationMonths || 6),
          lessonsPerMonth: Number(form.lessonsPerMonth || 12)
        };
        setDb(prev => ({ ...prev, courses: [...prev.courses, newCourse] }));
        showToast("Yangi kurs qo'shildi!");
      }
    } else if (type === "group") {
      if (editItem) {
        setDb(prev => ({
          ...prev,
          groups: prev.groups.map(g => g.id === editItem.id ? { ...g, ...form } : g)
        }));
        showToast("Guruh yangilandi!");
      } else {
        const newGroup = {
          id: "grp_" + Date.now(),
          name: form.name,
          courseId: form.courseId || (db.courses[0]?.id || ""),
          teacherId: form.teacherId || (db.teachers[0]?.id || ""),
          branchId: form.branchId || (db.branches[0]?.id || ""),
          room: form.room || "",
          days: form.days || "",
          time: form.time || ""
        };
        setDb(prev => ({ ...prev, groups: [...prev.groups, newGroup] }));
        showToast("Yangi guruh ochildi!");
      }
    } else if (type === "lead") {
      const newLead = {
        id: "lead_" + Date.now(),
        name: form.name,
        phone: form.phone || "",
        courseId: form.courseId || "",
        source: form.source || "",
        stage: "Yangi lid",
        note: form.note || ""
      };
      setDb(prev => ({ ...prev, leads: [newLead, ...prev.leads] }));
      showToast("Yangi lid qo'shildi!");
    } else if (type === "payment") {
      const st = db.students.find(s => s.id === form.studentId);
      if (!st) {
        showToast("Avval o'quvchi tanlang!", "error");
        return;
      }
      const amt = Number(form.amount || 0);
      const payObj = {
        id: "PAY-" + Math.floor(10000 + Math.random() * 90000),
        studentId: st.id,
        amount: amt,
        method: form.method || "Naqd",
        date: new Date().toISOString().slice(0, 10),
        note: form.note || ""
      };
      setDb(prev => ({
        ...prev,
        payments: [payObj, ...prev.payments],
        students: prev.students.map(s => s.id === st.id ? { ...s, balance: Number(s.balance || 0) + amt } : s)
      }));
      setActiveReceipt({ ...payObj, studentName: st.name, studentPhone: st.phone });
      showToast("To'lov qabul qilindi!");
    } else if (type === "expense") {
      const expObj = {
        id: "exp_" + Date.now(),
        title: form.title,
        category: form.category || "Boshqa",
        amount: Number(form.amount || 0),
        date: new Date().toISOString().slice(0, 10)
      };
      setDb(prev => ({ ...prev, expenses: [expObj, ...prev.expenses] }));
      showToast("Xarajat kiritildi!");
    } else if (type === "branch") {
      const brObj = {
        id: "br_" + Date.now(),
        name: form.name,
        address: form.address || ""
      };
      setDb(prev => ({ ...prev, branches: [...prev.branches, brObj] }));
      showToast("Yangi filial qo'shildi!");
    }

    setModal(null);
    setForm({});
  };

  // Delete Helpers
  const deleteStudent = (id) => {
    if (!window.confirm("Ushbu o'quvchini bazadan o'chirishni tasdiqlaysizmi?")) return;
    setDb(prev => ({ ...prev, students: prev.students.filter(s => s.id !== id) }));
    showToast("O'quvchi o'chirildi!");
  };

  const deleteTeacher = (id) => {
    if (!window.confirm("Ushbu ustozni o'chirishni tasdiqlaysizmi?")) return;
    setDb(prev => ({ ...prev, teachers: prev.teachers.filter(t => t.id !== id) }));
    showToast("Ustoz o'chirildi!");
  };

  const deleteCourse = (id) => {
    if (!window.confirm("Ushbu kursni o'chirishni tasdiqlaysizmi?")) return;
    setDb(prev => ({ ...prev, courses: prev.courses.filter(c => c.id !== id) }));
    showToast("Kurs o'chirildi!");
  };

  const deleteGroup = (id) => {
    if (!window.confirm("Ushbu guruhni o'chirishni tasdiqlaysizmi?")) return;
    setDb(prev => ({ ...prev, groups: prev.groups.filter(g => g.id !== id) }));
    showToast("Guruh o'chirildi!");
  };

  const deleteLead = (id) => {
    setDb(prev => ({ ...prev, leads: prev.leads.filter(l => l.id !== id) }));
    showToast("Lid o'chirildi!");
  };

  const convertLeadToStudent = (lead) => {
    const newStudent = {
      id: "stu_" + Date.now(),
      name: lead.name,
      phone: lead.phone,
      parentPhone: "",
      email: "",
      groupId: db.groups[0]?.id || "",
      branchId: db.branches[0]?.id || "",
      balance: 0,
      xp: 0
    };
    setDb(prev => ({
      ...prev,
      students: [newStudent, ...prev.students],
      leads: prev.leads.filter(l => l.id !== lead.id)
    }));
    showToast(`${lead.name} o'quvchilar bazasiga o'tkazildi!`);
  };

  // LANDING & AUTH VIEW
  const resend = () => api("/api/resend", "POST", { email: emailInput }).then(() => showToast("Yangi kod yuborildi.")).catch(e => showToast(e.message, "error"));

  if (!authUser) {
    if (!showAuth) {
      return <LandingPage toast={toast} openAuth={openAuth} />;
    }
    return (
      <AuthView
        toast={toast}
        authScreen={authScreen}
        setAuthScreen={setAuthScreen}
        setShowAuth={setShowAuth}
        emailInput={emailInput}
        setEmailInput={setEmailInput}
        passwordInput={passwordInput}
        setPasswordInput={setPasswordInput}
        nameInput={nameInput}
        setNameInput={setNameInput}
        otpInput={otpInput}
        setOtpInput={setOtpInput}
        handleLogin={handleLogin}
        triggerOtp={triggerOtp}
        handleVerifyOtp={handleVerifyOtp}
        resend={resend}
      />
    );
  }

  // Navigation by Role
  const navItems = authUser.role === "admin" ? [
    { id: "dashboard", label: "Boshqaruv Paneli", icon: "dashboard" },
    { id: "leads", label: "Lidlar Voronkasi", icon: "leads" },
    { id: "students", label: "O'quvchilar Bazasi", icon: "users" },
    { id: "groups", label: "Guruhlar & Jadval", icon: "groups" },
    { id: "teachers", label: "Ustozlar & KPI", icon: "teachers" },
    { id: "finance", label: "Moliya & Kassa", icon: "finance" },
    { id: "settings", label: "Sozlamalar & Narxlar", icon: "settings" }
  ] : authUser.role === "teacher" ? [
    { id: "journal", label: "Elektron Jurnal", icon: "journal" },
    { id: "groups", label: "Mening Guruhlarim", icon: "groups" },
    { id: "teachers", label: "KPI Hisobotim", icon: "finance" }
  ] : [
    { id: "student_portal", label: "Mening Kabinetim", icon: "dashboard" }
  ];

  // Teacher Journal active group
  const availableGroups = authUser.role === "teacher"
    ? db.groups.filter(g => g.teacherId === authUser.id)
    : db.groups;
  const activeGroupId = selectedGroupId || availableGroups[0]?.id || "";
  const activeGroupStudents = db.students.filter(s => s.groupId === activeGroupId);

  const updateJournal = (studentId, field, value) => {
    const key = `${activeGroupId}_${journalDate}_${studentId}`;
    setDb(prev => ({
      ...prev,
      journal: {
        ...prev.journal,
        [key]: {
          status: prev.journal[key]?.status || "Keldi",
          score: prev.journal[key]?.score ?? 0,
          [field]: value
        }
      }
    }));
    if (field === "xpBonus") {
      setDb(prev => ({
        ...prev,
        students: prev.students.map(s => s.id === studentId ? { ...s, xp: Number(s.xp || 0) + Number(value) } : s)
      }));
      showToast(`+${value} XP qo'shildi!`);
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {toast && (
        <div className={`fixed top-5 right-5 z-50 px-5 py-3.5 rounded-xl shadow-2xl font-medium text-sm text-white ${toast.type === "error" ? "bg-rose-600" : "bg-indigo-600"}`}>
          {toast.msg}
        </div>
      )}

      {/* SIDEBAR */}
      <aside className="w-64 hidden md:flex flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-5 no-print">
        <div className="mb-8 flex items-center gap-3">
          <img src="./logo.jpg" alt="ACM | OS" className="w-10 h-10 rounded-xl object-cover border border-indigo-400/30 shrink-0" />
          <div className="min-w-0">
            <div className="text-xl font-extrabold tracking-tight truncate">{db.centerInfo.name}</div>
            <div className="text-[11px] font-semibold text-slate-400 uppercase mt-0.5">
            {authUser.role === "admin" ? "Administrator Paneli" : authUser.role === "teacher" ? "Ustoz Kabineti" : "O'quvchi Kabineti"}
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${
                activeTab === item.id ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/25" : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <Icon name={item.icon} className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <div className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-950">
            <div className="text-xs font-bold truncate">{authUser.name}</div>
            <div className="text-[11px] text-slate-400 truncate">{authUser.email}</div>
          </div>
          <button onClick={() => { api("/api/logout", "POST").catch(() => {}); setReady(false); setAuthUser(null); setDb(CLEAN_DB); }} className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10">
            <Icon name="logout" className="w-4 h-4" /> Chiqish
          </button>
        </div>
      </aside>

      {/* MAIN WORKSPACE */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 flex items-center justify-between gap-4 no-print">
          <div className="relative flex-1 max-w-md">
            <Icon name="search" className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="O'quvchi ismi yoki telefon raqami..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center gap-3">
            {db.branches.length > 0 && (
              <select value={selectedBranch} onChange={e => setSelectedBranch(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold">
                <option value="all">Barcha filiallar</option>
                {db.branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            )}
            {authUser.role === "admin" && (
              <button onClick={() => openModal("payment")} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5">
                <Icon name="plus" className="w-4 h-4" /> To'lov Qabul Qilish
              </button>
            )}
            <button onClick={() => setDarkMode(!darkMode)} className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800">
              <Icon name={darkMode ? "sun" : "moon"} className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 overflow-y-auto space-y-6">

          {/* 1. DASHBOARD */}
          {activeTab === "dashboard" && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-extrabold">{db.centerInfo.name} — Boshqaruv Paneli</h1>
                  <p className="text-sm text-slate-400">O'quv markazining umumiy holati va asosiy ko'rsatkichlar</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => openModal("student")} className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold">+ O'quvchi</button>
                  <button onClick={() => openModal("teacher")} className="px-4 py-2.5 rounded-xl bg-slate-800 text-white text-xs font-bold">+ Ustoz</button>
                  <button onClick={() => openModal("course")} className="px-4 py-2.5 rounded-xl bg-slate-800 text-white text-xs font-bold">+ Kurs</button>
                  <button onClick={() => openModal("group")} className="px-4 py-2.5 rounded-xl bg-slate-800 text-white text-xs font-bold">+ Guruh</button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="text-xs font-bold text-slate-400 uppercase mb-1">Jami Tushum</div>
                  <div className="text-2xl font-extrabold text-emerald-500">{formatMoney(totalRevenue)}</div>
                </div>
                <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="text-xs font-bold text-slate-400 uppercase mb-1">O'quvchilar Soni</div>
                  <div className="text-2xl font-extrabold">{db.students.length} nafar</div>
                </div>
                <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="text-xs font-bold text-slate-400 uppercase mb-1">Qarzdorlik</div>
                  <div className="text-2xl font-extrabold text-rose-500">{formatMoney(totalDebt)}</div>
                </div>
                <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="text-xs font-bold text-slate-400 uppercase mb-1">Sof Qoldiq</div>
                  <div className="text-2xl font-extrabold text-indigo-400">{formatMoney(totalRevenue - totalExpenses)}</div>
                </div>
              </div>

              {db.courses.length === 0 && db.students.length === 0 && (
                <div className="p-8 rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3">
                  <h3 className="text-lg font-extrabold">Tizim toza karobka holatida tayyor</h3>
                  <p className="text-sm text-slate-400 max-w-lg mx-auto">
                    Ishni boshlash uchun avval <b>Sozlamalar & Narxlar</b> bo'limidan kurslar va tariflarni, so'ngra ustozlar, guruhlar va o'quvchilarni qo'shing.
                  </p>
                  <div className="pt-2 flex justify-center gap-3">
                    <button onClick={() => openModal("course")} className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold">1. Birinchi Kursni Qo'shish</button>
                    <button onClick={() => openModal("teacher")} className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">2. Ustoz Qo'shish</button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* 2. STUDENTS (FULL CRUD: ADD, EDIT, DELETE, PAYMENT) */}
          {activeTab === "students" && (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-extrabold">O'quvchilar Bazasi</h1>
                  <p className="text-sm text-slate-400">O'quvchilarni qo'shish, tahrirlash, to'lov qabul qilish va o'chirish</p>
                </div>
                <button onClick={() => openModal("student")} className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-1.5">
                  <Icon name="plus" className="w-4 h-4" /> O'quvchi Qo'shish
                </button>
              </div>

              {filteredStudents.length === 0 ? (
                <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 text-center text-sm text-slate-400">
                  Hozircha o'quvchilar ro'yxati bo'sh. Yangi o'quvchi qo'shish tugmasini bosing.
                </div>
              ) : (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-400 bg-slate-50 dark:bg-slate-950">
                          <th className="py-3.5 px-4">F.I.Sh</th>
                          <th className="py-3.5 px-4">Telefon</th>
                          <th className="py-3.5 px-4">Guruh</th>
                          <th className="py-3.5 px-4">Balans</th>
                          <th className="py-3.5 px-4 text-right">Boshqarish</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                        {filteredStudents.map(st => {
                          const grp = db.groups.find(g => g.id === st.groupId);
                          return (
                            <tr key={st.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                              <td className="py-3.5 px-4 font-bold">{st.name}</td>
                              <td className="py-3.5 px-4 text-slate-400">{st.phone || "—"}</td>
                              <td className="py-3.5 px-4 text-indigo-400 font-semibold">{grp?.name || "Biriktirilmagan"}</td>
                              <td className={`py-3.5 px-4 font-extrabold ${Number(st.balance) < 0 ? "text-rose-500" : "text-emerald-500"}`}>
                                {formatMoney(st.balance)}
                              </td>
                              <td className="py-3.5 px-4 text-right space-x-1.5">
                                <button onClick={() => { setForm({ studentId: st.id }); setModal({ type: "payment" }); }} className="px-3 py-1.5 rounded-lg bg-emerald-600/10 text-emerald-500 hover:bg-emerald-600 hover:text-white text-xs font-bold">
                                  To'lov
                                </button>
                                <button onClick={() => openModal("student", st)} className="px-2.5 py-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500 hover:text-white text-xs font-bold">
                                  Tahrirlash
                                </button>
                                <button onClick={() => deleteStudent(st.id)} className="px-2.5 py-1.5 rounded-lg bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white text-xs font-bold">
                                  O'chirish
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}

          {/* 3. TEACHERS & KPI (FULL CRUD) */}
          {activeTab === "teachers" && (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-extrabold">Ustozlar & KPI Oylik Hisob-Kitobi</h1>
                  <p className="text-sm text-slate-400">Har bir ustoz uchun alohida login-parol yarating, KPI foizini belgilang yoki o'chiring</p>
                </div>
                {authUser.role === "admin" && (
                  <button onClick={() => openModal("teacher")} className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-1.5">
                    <Icon name="plus" className="w-4 h-4" /> Ustoz Qo'shish
                  </button>
                )}
              </div>

              {teacherPayroll.length === 0 ? (
                <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 text-center text-sm text-slate-400">
                  Hozircha ustozlar kiritilmagan.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {teacherPayroll.map(t => (
                    <div key={t.id} className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="text-lg font-extrabold">{t.name}</h3>
                          <div className="text-xs text-indigo-400 font-semibold">{t.subject || "Fan kiritilmagan"}</div>
                        </div>
                        {authUser.role === "admin" && (
                          <div className="flex gap-1">
                            <button onClick={() => openModal("teacher", t)} className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-indigo-400"><Icon name="edit" className="w-4 h-4" /></button>
                            <button onClick={() => deleteTeacher(t.id)} className="p-1.5 rounded-lg bg-rose-500/10 text-rose-500"><Icon name="trash" className="w-4 h-4" /></button>
                          </div>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 space-y-1">
                        <div>Login: <span className="text-slate-200 font-semibold">{t.email}</span></div>
                        
                        <div>Guruhlar: <b>{t.groupCount}</b> • O'quvchilar: <b>{t.studentCount}</b></div>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
                        <div className="flex justify-between"><span>KPI ({t.kpiPercent}%):</span><span className="font-bold text-indigo-400">{formatMoney(t.kpiAmount)}</span></div>
                        <div className="flex justify-between"><span>Bonus:</span><span className="font-bold">{formatMoney(t.fixedBonus)}</span></div>
                        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between text-sm font-extrabold">
                          <span>Jami oylik:</span><span className="text-emerald-500">{formatMoney(t.totalSalary)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* 4. GROUPS (FULL CRUD) */}
          {activeTab === "groups" && (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-extrabold">Guruhlar va Dars Jadvali</h1>
                  <p className="text-sm text-slate-400">Guruhlarni boshqarish, tahrirlash va o'chirish</p>
                </div>
                {authUser.role === "admin" && (
                  <button onClick={() => openModal("group")} className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-1.5">
                    <Icon name="plus" className="w-4 h-4" /> Yangi Guruh
                  </button>
                )}
              </div>

              {db.groups.length === 0 ? (
                <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 text-center text-sm text-slate-400">
                  Hozircha guruhlar ochilmagan.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {db.groups.map(grp => {
                    const crs = db.courses.find(c => c.id === grp.courseId);
                    const tch = db.teachers.find(t => t.id === grp.teacherId);
                    const count = db.students.filter(s => s.groupId === grp.id).length;
                    return (
                      <div key={grp.id} className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-xs font-bold text-indigo-400">{crs?.name || "Kurs biriktirilmagan"}</span>
                            <h3 className="text-xl font-extrabold">{grp.name}</h3>
                          </div>
                          {authUser.role === "admin" && (
                            <div className="flex gap-1">
                              <button onClick={() => openModal("group", grp)} className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-indigo-400"><Icon name="edit" className="w-4 h-4" /></button>
                              <button onClick={() => deleteGroup(grp.id)} className="p-1.5 rounded-lg bg-rose-500/10 text-rose-500"><Icon name="trash" className="w-4 h-4" /></button>
                            </div>
                          )}
                        </div>
                        <div className="text-xs text-slate-400 space-y-1">
                          <div>Ustoz: <b className="text-slate-200">{tch?.name || "—"}</b></div>
                          <div>Kunlar va vaqt: <b className="text-slate-200">{grp.days || "—"} {grp.time}</b> • Xona: <b className="text-slate-200">{grp.room || "—"}</b></div>
                          <div>O'quvchilar soni: <b className="text-emerald-400">{count} nafar</b></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* 5. LEADS (ADD, MOVE STAGE, CONVERT TO STUDENT, DELETE) */}
          {activeTab === "leads" && (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-extrabold">Lidlar Voronkasi</h1>
                  <p className="text-sm text-slate-400">Yangi murojaatlarni qabul qiling, o'quvchiga aylantiring yoki o'chiring</p>
                </div>
                <button onClick={() => openModal("lead")} className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-1.5">
                  <Icon name="plus" className="w-4 h-4" /> Yangi Lid
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {["Yangi lid", "Bog'lanildi", "Sinov darsida", "To'lov kutilmoqda"].map(stage => {
                  const items = db.leads.filter(l => l.stage === stage);
                  return (
                    <div key={stage} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-800">
                        <span className="font-bold text-sm">{stage}</span>
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-400">{items.length}</span>
                      </div>
                      {items.map(lead => (
                        <div key={lead.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                          <div className="flex justify-between items-start">
                            <div className="font-bold text-sm">{lead.name}</div>
                            <button onClick={() => deleteLead(lead.id)} className="text-rose-500 hover:text-rose-400 text-xs font-bold">✕</button>
                          </div>
                          <div className="text-xs text-slate-400">{lead.phone}</div>
                          {lead.note && <div className="text-[11px] text-slate-500">{lead.note}</div>}
                          <select
                            value={lead.stage}
                            onChange={e => setDb(prev => ({
                              ...prev,
                              leads: prev.leads.map(x => x.id === lead.id ? { ...x, stage: e.target.value } : x)
                            }))}
                            className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
                          >
                            <option value="Yangi lid">Yangi lid</option>
                            <option value="Bog'lanildi">Bog'lanildi</option>
                            <option value="Sinov darsida">Sinov darsida</option>
                            <option value="To'lov kutilmoqda">To'lov kutilmoqda</option>
                          </select>
                          <button onClick={() => convertLeadToStudent(lead)} className="w-full py-1.5 rounded-lg bg-emerald-600/15 text-emerald-400 hover:bg-emerald-600 hover:text-white text-xs font-bold transition">
                            O'quvchiga aylantirish →
                          </button>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* 6. FINANCE (PAYMENTS & EXPENSES WITH DELETE) */}
          {activeTab === "finance" && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-extrabold">Moliya, Kassa va Xarajatlar</h1>
                  <p className="text-sm text-slate-400">Kirimlar, elektron cheklar va xarajatlarni boshqarish</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => openModal("payment")} className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">+ Kirim (To'lov)</button>
                  <button onClick={() => openModal("expense")} className="px-4 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold">+ Xarajat Kiritish</button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                  <h3 className="font-bold">Kirimlar ({db.payments.length})</h3>
                  {db.payments.length === 0 ? <p className="text-xs text-slate-400">To'lovlar hali kiritilmagan.</p> : db.payments.map(p => {
                    const st = db.students.find(s => s.id === p.studentId);
                    return (
                      <div key={p.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 flex items-center justify-between">
                        <div>
                          <div className="font-bold text-sm">{st?.name || "O'quvchi"} <span className="text-xs text-slate-400">({p.id})</span></div>
                          <div className="text-xs text-slate-400">{p.date} • {p.method}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-emerald-500">+{formatMoney(p.amount)}</span>
                          <button onClick={() => setActiveReceipt({ ...p, studentName: st?.name })} className="text-xs text-indigo-400 underline">Chek</button>
                          <button onClick={() => setDb(prev => ({ ...prev, payments: prev.payments.filter(x => x.id !== p.id) }))} className="text-xs text-rose-500 ml-1">✕</button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                  <h3 className="font-bold">Xarajatlar ({db.expenses.length})</h3>
                  {db.expenses.length === 0 ? <p className="text-xs text-slate-400">Xarajatlar hali kiritilmagan.</p> : db.expenses.map(ex => (
                    <div key={ex.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-sm">{ex.title}</div>
                        <div className="text-xs text-slate-400">{ex.date} • {ex.category}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm text-rose-500">-{formatMoney(ex.amount)}</span>
                        <button onClick={() => setDb(prev => ({ ...prev, expenses: prev.expenses.filter(x => x.id !== ex.id) }))} className="text-xs text-rose-500">✕</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* 7. SETTINGS & PRICES (FULL CONTROL) */}
          {activeTab === "settings" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-extrabold">Sozlamalar, Narxlar va Tizim Boshqaruvi</h1>
                  <p className="text-sm text-slate-400">Kurs narxlari, filiallar, markaz rekvizitlari va zaxira nusxalar</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button onClick={exportJson} className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold">JSON Eksport</button>
                  <label className="px-4 py-2.5 rounded-xl bg-slate-800 text-white text-xs font-bold cursor-pointer">
                    JSON Import
                    <input type="file" accept=".json" onChange={importJson} className="hidden" />
                  </label>
                  <button onClick={clearAllData} className="px-4 py-2.5 rounded-xl bg-rose-600/15 text-rose-500 border border-rose-500/30 text-xs font-bold">
                    Barchasini Tozalash
                  </button>
                </div>
              </div>

              {/* Center Info */}
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                <h3 className="font-bold text-base">1. O'quv Markaz Ma'lumotlari</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Markaz Nomi</label>
                    <input value={db.centerInfo.name} onChange={e => setDb(p => ({ ...p, centerInfo: { ...p.centerInfo, name: e.target.value } }))} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Telefon</label>
                    <input value={db.centerInfo.phone} onChange={e => setDb(p => ({ ...p, centerInfo: { ...p.centerInfo, phone: e.target.value } }))} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Chek ostidagi yozuv</label>
                    <input value={db.centerInfo.receiptFooter} onChange={e => setDb(p => ({ ...p, centerInfo: { ...p.centerInfo, receiptFooter: e.target.value } }))} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
                  </div>
                </div>
              </div>

              {/* Courses & Prices */}
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-base">2. Kurslar va Oylik Narxlar</h3>
                  <button onClick={() => openModal("course")} className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold">+ Yangi Kurs</button>
                </div>
                {db.courses.length === 0 ? <p className="text-xs text-slate-400">Kurslar kiritilmagan.</p> : (
                  <div className="space-y-2.5">
                    {db.courses.map(c => (
                      <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                        <div>
                          <div className="font-bold text-sm">{c.name}</div>
                          <div className="text-xs text-slate-400">{c.durationMonths} oy • Oyiga {c.lessonsPerMonth} dars</div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-extrabold text-sm text-emerald-500">{formatMoney(c.price)}</span>
                          <button onClick={() => openModal("course", c)} className="px-2.5 py-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 text-xs font-bold">Tahrirlash</button>
                          <button onClick={() => deleteCourse(c.id)} className="px-2.5 py-1.5 rounded-lg bg-rose-500/10 text-rose-500 text-xs font-bold">O'chirish</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Branches */}
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-base">3. Filiallar</h3>
                  <button onClick={() => openModal("branch")} className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold">+ Filial Qo'shish</button>
                </div>
                {db.branches.length === 0 ? <p className="text-xs text-slate-400">Filiallar kiritilmagan.</p> : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {db.branches.map(b => (
                      <div key={b.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex justify-between items-center">
                        <div>
                          <div className="font-bold text-sm">{b.name}</div>
                          <div className="text-xs text-slate-400">{b.address}</div>
                        </div>
                        <button onClick={() => setDb(p => ({ ...p, branches: p.branches.filter(x => x.id !== b.id) }))} className="text-xs text-rose-500 font-bold">O'chirish</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 8. TEACHER JOURNAL */}
          {activeTab === "journal" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-extrabold">Elektron Jurnal & Baholash</h1>
                  <p className="text-sm text-slate-400">Davomat belgilash va dars baholarini kiritish</p>
                </div>
                <div className="flex gap-2">
                  <select value={activeGroupId} onChange={e => setSelectedGroupId(e.target.value)} className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold">
                    {availableGroups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                  <input type="date" value={journalDate} onChange={e => setJournalDate(e.target.value)} className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold" />
                </div>
              </div>

              {activeGroupStudents.length === 0 ? (
                <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 text-center text-sm text-slate-400">
                  Ushbu guruhda hozircha o'quvchilar yo'q.
                </div>
              ) : (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-400 bg-slate-50 dark:bg-slate-950">
                        <th className="py-3.5 px-4">O'quvchi</th>
                        <th className="py-3.5 px-4">Davomat</th>
                        <th className="py-3.5 px-4">Baho (0-100)</th>
                        <th className="py-3.5 px-4 text-right">XP Rag'bat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                      {activeGroupStudents.map(st => {
                        const entry = db.journal[`${activeGroupId}_${journalDate}_${st.id}`] || { status: "Keldi", score: 0 };
                        return (
                          <tr key={st.id}>
                            <td className="py-3.5 px-4 font-bold">{st.name} <span className="text-xs text-amber-400 ml-2">({st.xp || 0} XP)</span></td>
                            <td className="py-3.5 px-4 flex gap-1.5">
                              {["Keldi", "Kechikdi", "Kelmadi", "Sababli"].map(status => (
                                <button
                                  key={status}
                                  onClick={() => updateJournal(st.id, "status", status)}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${entry.status === status ? "bg-indigo-600 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-400"}`}
                                >
                                  {status}
                                </button>
                              ))}
                            </td>
                            <td className="py-3.5 px-4">
                              <input type="number" min="0" max="100" value={entry.score} onChange={e => updateJournal(st.id, "score", Number(e.target.value))} className="w-20 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-bold text-center" />
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <button onClick={() => updateJournal(st.id, "xpBonus", 50)} className="px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-400 text-xs font-bold">+50 XP</button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* 9. STUDENT PORTAL */}
          {activeTab === "student_portal" && (() => {
            const me = db.students.find(s => s.id === authUser.id);
            const myGroup = db.groups.find(g => g.id === me?.groupId);
            return (
              <div className="p-8 rounded-3xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white flex flex-wrap items-center justify-between gap-6">
                <div>
                  <div className="text-xs uppercase font-bold text-indigo-200">O'quvchi Shaxsiy Kabineti</div>
                  <h1 className="text-3xl font-extrabold mt-1">{me?.name}</h1>
                  <p className="text-sm text-indigo-100 mt-1">Guruh: {myGroup?.name || "—"}</p>
                </div>
                <div className="flex gap-4">
                  <div className="px-5 py-3 rounded-2xl bg-white/15">
                    <div className="text-xs">XP Ballar</div>
                    <div className="text-2xl font-extrabold">{me?.xp || 0} XP</div>
                  </div>
                  <div className="px-5 py-3 rounded-2xl bg-white/15">
                    <div className="text-xs">Balans</div>
                    <div className="text-2xl font-extrabold">{formatMoney(me?.balance || 0)}</div>
                  </div>
                </div>
              </div>
            );
          })()}
        </main>
      </div>

      {/* RECEIPT MODAL */}
      {activeReceipt && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div className="text-center border-b border-dashed border-slate-300 pb-4">
              <div className="text-xl font-extrabold">{db.centerInfo.name}</div>
              <div className="text-xs text-slate-500">{db.centerInfo.phone}</div>
              <div className="mt-2 inline-block px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">TO'LOV CHEKI</div>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-slate-500">Chek №:</span><span className="font-bold">{activeReceipt.id}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Sana:</span><span className="font-bold">{activeReceipt.date}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">O'quvchi:</span><span className="font-bold">{activeReceipt.studentName}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Usul:</span><span className="font-bold">{activeReceipt.method}</span></div>
              <div className="flex justify-between text-base pt-2 border-t border-slate-200"><span className="font-bold">Summa:</span><span className="font-extrabold text-emerald-600">{formatMoney(activeReceipt.amount)}</span></div>
            </div>
            <p className="text-center text-xs text-slate-400">{db.centerInfo.receiptFooter}</p>
            <div className="flex gap-2 no-print">
              <button onClick={() => window.print()} className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold">Chop etish</button>
              <button onClick={() => setActiveReceipt(null)} className="flex-1 py-2.5 rounded-xl bg-slate-200 text-slate-800 text-xs font-bold">Yopish</button>
            </div>
          </div>
        </div>
      )}

      {/* UNIVERSAL ADD/EDIT MODAL */}
      {modal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form onSubmit={handleSaveForm} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-extrabold">
              {modal.type === "student" && (modal.editItem ? "O'quvchini Tahrirlash" : "Yangi O'quvchi Qo'shish")}
              {modal.type === "teacher" && (modal.editItem ? "Ustozni Tahrirlash" : "Yangi Ustoz Qo'shish")}
              {modal.type === "course" && (modal.editItem ? "Kursni Tahrirlash" : "Yangi Kurs Qo'shish")}
              {modal.type === "group" && (modal.editItem ? "Guruhni Tahrirlash" : "Yangi Guruh Ochish")}
              {modal.type === "lead" && "Yangi Lid Qo'shish"}
              {modal.type === "payment" && "To'lov Qabul Qilish"}
              {modal.type === "expense" && "Yangi Xarajat Kiritish"}
              {modal.type === "branch" && "Yangi Filial Qo'shish"}
            </h3>

            {modal.type === "student" && (
              <>
                <input required placeholder="F.I.Sh" value={form.name || ""} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
                <input placeholder="Telefon raqami" value={form.phone || ""} onChange={e => setForm({ ...form, phone: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
                <input placeholder="Ota-ona telefoni" value={form.parentPhone || ""} onChange={e => setForm({ ...form, parentPhone: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
                <select value={form.groupId || ""} onChange={e => setForm({ ...form, groupId: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm">
                  <option value="">Guruhni tanlang</option>
                  {db.groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
                <input type="number" placeholder="Balans (so'm)" value={form.balance ?? ""} onChange={e => setForm({ ...form, balance: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
              </>
            )}

            {modal.type === "teacher" && (
              <>
                <input required placeholder="Ustoz F.I.Sh" value={form.name || ""} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
                <input placeholder="Yo'nalishi / Fani" value={form.subject || ""} onChange={e => setForm({ ...form, subject: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
                <input required type="email" placeholder="Login Email (ustoz@markaz.uz)" value={form.email || ""} onChange={e => setForm({ ...form, email: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
                <input required placeholder="Kirish paroli" value={form.password || ""} onChange={e => setForm({ ...form, password: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" placeholder="KPI foizi (%)" value={form.kpiPercent ?? ""} onChange={e => setForm({ ...form, kpiPercent: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
                  <input type="number" placeholder="Fiks bonus (so'm)" value={form.fixedBonus ?? ""} onChange={e => setForm({ ...form, fixedBonus: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
                </div>
              </>
            )}

            {modal.type === "course" && (
              <>
                <input required placeholder="Kurs nomi" value={form.name || ""} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
                <input required type="number" placeholder="Oylik narxi (so'm)" value={form.price ?? ""} onChange={e => setForm({ ...form, price: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" placeholder="Davomiyligi (oy)" value={form.durationMonths ?? ""} onChange={e => setForm({ ...form, durationMonths: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
                  <input type="number" placeholder="Oyiga darslar soni" value={form.lessonsPerMonth ?? ""} onChange={e => setForm({ ...form, lessonsPerMonth: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
                </div>
              </>
            )}

            {modal.type === "group" && (
              <>
                <input required placeholder="Guruh nomi" value={form.name || ""} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
                <select value={form.courseId || ""} onChange={e => setForm({ ...form, courseId: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm">
                  <option value="">Kursni tanlang</option>
                  {db.courses.map(c => <option key={c.id} value={c.id}>{c.name} ({formatMoney(c.price)})</option>)}
                </select>
                <select value={form.teacherId || ""} onChange={e => setForm({ ...form, teacherId: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm">
                  <option value="">Ustozni tanlang</option>
                  {db.teachers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input placeholder="Kunlar (Du-Chor-Ju)" value={form.days || ""} onChange={e => setForm({ ...form, days: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
                  <input placeholder="Vaqt (14:00 - 16:00)" value={form.time || ""} onChange={e => setForm({ ...form, time: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
                </div>
                <input placeholder="Xona nomi" value={form.room || ""} onChange={e => setForm({ ...form, room: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
              </>
            )}

            {modal.type === "lead" && (
              <>
                <input required placeholder="Mijoz F.I.Sh" value={form.name || ""} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
                <input required placeholder="Telefon raqami" value={form.phone || ""} onChange={e => setForm({ ...form, phone: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
                <input placeholder="Izoh" value={form.note || ""} onChange={e => setForm({ ...form, note: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
              </>
            )}

            {modal.type === "payment" && (
              <>
                <select required value={form.studentId || ""} onChange={e => setForm({ ...form, studentId: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm">
                  <option value="">O'quvchini tanlang</option>
                  {db.students.map(s => <option key={s.id} value={s.id}>{s.name} ({formatMoney(s.balance)})</option>)}
                </select>
                <input required type="number" placeholder="Summa (so'm)" value={form.amount || ""} onChange={e => setForm({ ...form, amount: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold" />
                <select value={form.method || "Naqd"} onChange={e => setForm({ ...form, method: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm">
                  <option value="Naqd">Naqd</option>
                  <option value="Payme">Payme</option>
                  <option value="Click">Click</option>
                  <option value="Karta o'tkazma">Karta o'tkazma</option>
                </select>
                <input placeholder="Izoh" value={form.note || ""} onChange={e => setForm({ ...form, note: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
              </>
            )}

            {modal.type === "expense" && (
              <>
                <input required placeholder="Xarajat nomi" value={form.title || ""} onChange={e => setForm({ ...form, title: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
                <input required type="number" placeholder="Summa (so'm)" value={form.amount || ""} onChange={e => setForm({ ...form, amount: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
                <input placeholder="Kategoriya (Ijara, Marketing, Kommunal...)" value={form.category || ""} onChange={e => setForm({ ...form, category: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
              </>
            )}

            {modal.type === "branch" && (
              <>
                <input required placeholder="Filial nomi" value={form.name || ""} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
                <input placeholder="Manzil" value={form.address || ""} onChange={e => setForm({ ...form, address: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
              </>
            )}

            <div className="flex gap-2 pt-2">
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold">Saqlash</button>
              <button type="button" onClick={() => setModal(null)} className="flex-1 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold">Bekor qilish</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
