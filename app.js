const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

const storage = {
  get(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }
};

const app = {
  users: storage.get("gym_users", []),
  currentUser: storage.get("gym_current_user", null),
  bookings: storage.get("gym_bookings", []),
  messages: storage.get("gym_messages", [])
};
let revealObserver = null;

function saveState() {
  storage.set("gym_users", app.users);
  storage.set("gym_current_user", app.currentUser);
  storage.set("gym_bookings", app.bookings);
  storage.set("gym_messages", app.messages);
}

function showError(el, message) {
  if (el) el.textContent = message;
}

function clearError(el) {
  if (el) el.textContent = "";
}

function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validPhone(phone) {
  return /^[0-9+\-\s]{7,15}$/.test(phone);
}

function setupThemeAndNav() {
  const themeToggle = $("#themeToggle");
  const mobileToggle = $("#mobileToggle");
  const navLinks = $("#navLinks");
  const storedTheme = localStorage.getItem("gym_theme");
  if (storedTheme === "light") document.body.classList.add("light-theme");

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      document.body.classList.toggle("light-theme");
      localStorage.setItem(
        "gym_theme",
        document.body.classList.contains("light-theme") ? "light" : "dark"
      );
    });
  }

  if (mobileToggle && navLinks) {
    mobileToggle.addEventListener("click", () => navLinks.classList.toggle("open"));
  }
}

function setupSignup() {
  const form = $("#signupForm");
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#fullName").value.trim();
    const email = $("#signupEmail").value.trim().toLowerCase();
    const phone = $("#phone").value.trim();
    const password = $("#signupPassword").value.trim();
    const confirmPassword = $("#confirmPassword").value.trim();
    const errorEl = $("#signupError");
    const successEl = $("#signupSuccess");

    clearError(errorEl);
    if (successEl) successEl.textContent = "";

    if (!name || !email || !phone || !password || !confirmPassword) {
      return showError(errorEl, "Please fill all required fields.");
    }
    if (!validEmail(email)) return showError(errorEl, "Enter a valid email.");
    if (!validPhone(phone)) return showError(errorEl, "Enter a valid phone number.");
    if (password.length < 6) {
      return showError(errorEl, "Password must be at least 6 characters.");
    }
    if (password !== confirmPassword) {
      return showError(errorEl, "Passwords do not match.");
    }
    if (app.users.some((u) => u.email === email)) {
      return showError(errorEl, "This email is already registered.");
    }

    const user = {
      id: Date.now(),
      name,
      email,
      phone,
      password,
      membership: "Basic",
      expiryDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      progress: 25,
      plan: "Weight Loss Starter"
    };
    app.users.push(user);
    app.currentUser = user;
    saveState();
    if (successEl) successEl.textContent = "Registration successful. Redirecting...";
    setTimeout(() => (window.location.href = "dashboard.html"), 900);
  });
}

function setupLogin() {
  const form = $("#loginForm");
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const identifier = $("#loginIdentifier").value.trim().toLowerCase();
    const password = $("#loginPassword").value.trim();
    const errorEl = $("#loginError");
    clearError(errorEl);

    const user = app.users.find(
      (u) => (u.email === identifier || u.name.toLowerCase() === identifier) && u.password === password
    );
    if (!user) return showError(errorEl, "Invalid credentials.");

    app.currentUser = user;
    saveState();
    window.location.href = "dashboard.html";
  });
}

function setupForgotPassword() {
  const form = $("#forgotForm");
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = $("#forgotEmail").value.trim().toLowerCase();
    const newPassword = $("#newPassword").value.trim();
    const msg = $("#forgotMsg");
    const err = $("#forgotError");
    clearError(err);
    if (msg) msg.textContent = "";

    if (!validEmail(email)) return showError(err, "Please enter a valid email.");
    if (newPassword.length < 6) {
      return showError(err, "New password must be at least 6 characters.");
    }

    const user = app.users.find((u) => u.email === email);
    if (!user) return showError(err, "No account found for this email.");
    user.password = newPassword;
    saveState();
    if (msg) msg.textContent = "Password updated. You can now login.";
  });
}

function requireAuth() {
  if (window.location.pathname.endsWith("dashboard.html") && !app.currentUser) {
    window.location.href = "login.html";
  }
}

function setupDashboard() {
  if (!window.location.pathname.endsWith("dashboard.html")) return;
  if (!app.currentUser) return;

  $("#welcomeName").textContent = app.currentUser.name;
  $("#profileName").textContent = app.currentUser.name;
  $("#profileEmail").textContent = app.currentUser.email;
  $("#profilePhone").textContent = app.currentUser.phone;
  $("#membershipStatus").textContent = app.currentUser.membership;
  $("#membershipExpiry").textContent = app.currentUser.expiryDate;
  $("#workoutPlan").textContent = app.currentUser.plan;
  $("#progressValue").textContent = `${app.currentUser.progress}%`;
  $("#progressBar").style.width = `${app.currentUser.progress}%`;

  const updateForm = $("#profileUpdateForm");
  updateForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#updateName").value.trim();
    const phone = $("#updatePhone").value.trim();
    const msg = $("#updateMsg");
    if (!name || !validPhone(phone)) {
      msg.textContent = "Enter valid name and phone.";
      msg.className = "error";
      return;
    }

    app.currentUser.name = name;
    app.currentUser.phone = phone;
    const idx = app.users.findIndex((u) => u.id === app.currentUser.id);
    if (idx !== -1) app.users[idx] = app.currentUser;
    saveState();
    msg.textContent = "Profile updated.";
    msg.className = "success";
    setupDashboard();
  });

  const logoutBtn = $("#logoutBtn");
  logoutBtn.addEventListener("click", () => {
    app.currentUser = null;
    saveState();
    window.location.href = "login.html";
  });
}

function setupBMICalculator() {
  const form = $("#bmiForm");
  const dietPdfBtn = $("#dietPdfBtn");
  const dietPlanCard = $("#dietPlanCard");
  const dietPlanList = $("#dietPlanList");
  const dietPlanGoal = $("#dietPlanGoal");
  const dietPlanCalories = $("#dietPlanCalories");
  const dietPlanProtein = $("#dietPlanProtein");
  if (!form) return;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const w = parseFloat($("#weight").value);
    const h = parseFloat($("#height").value) / 100;
    const result = $("#bmiResult");
    const score = $("#bmiScore");
    const badge = $("#bmiBadge");
    const tip = $("#bmiTip");
    const pointer = $("#bmiPointer");
    if (!w || !h) {
      result.textContent = "Please enter valid values.";
      return;
    }
    const bmi = w / (h * h);
    let status = "Normal";
    let badgeClass = "good";
    let advice = "Great zone! Keep your workout and nutrition consistent.";
    let goal = "Body Recomposition";
    let calories = "Maintenance calories";
    let protein = "1.6g/kg protein";
    let planLines = [
      "Breakfast: eggs + oats + fruit for sustained energy.",
      "Lunch: grilled chicken/fish + rice + large salad bowl.",
      "Snack: yogurt + nuts or whey + banana.",
      "Dinner: lean protein + vegetables + sweet potato.",
      "Hydration: 2.5-3L water, add electrolytes after intense training.",
      "Recovery: sleep 7-8 hours and include 1 rest day weekly."
    ];
    if (bmi < 18.5) {
      status = "Underweight";
      badgeClass = "warn";
      advice = "Add strength training and a nutrient-rich calorie surplus.";
      goal = "Lean Mass Gain";
      calories = "Calorie surplus (+300 to +450 kcal)";
      protein = "1.8-2.2g/kg protein";
      planLines = [
        "Meal 1: eggs, whole-grain toast, milk, and banana smoothie.",
        "Meal 2: chicken wrap + nuts + yogurt.",
        "Meal 3: rice, lean meat, avocado, and mixed vegetables.",
        "Meal 4: peanut butter sandwich + dates + whey shake.",
        "Meal 5: paneer/fish + potatoes + salad before bedtime.",
        "Train 4x/week with progressive overload and limit long cardio."
      ];
    } else if (bmi >= 25 && bmi < 30) {
      status = "Overweight";
      badgeClass = "warn";
      advice = "Focus on cardio + balanced meals to gradually reduce fat.";
      goal = "Fat Loss";
      calories = "Mild deficit (-300 to -500 kcal)";
      protein = "1.6-2.0g/kg protein";
      planLines = [
        "Breakfast: oats + chia + boiled eggs (or tofu scramble).",
        "Lunch: grilled protein + quinoa/brown rice + veggies.",
        "Snack: apple + almonds or Greek yogurt.",
        "Dinner: stir-fry vegetables + lean protein, low oil.",
        "Avoid liquid calories; replace sugary drinks with water/green tea.",
        "Cardio 30-40 min (4-5 days) + 3 days strength training."
      ];
    } else if (bmi >= 30) {
      status = "Obese";
      badgeClass = "risk";
      advice = "Start with low-impact workouts and consult a health professional.";
      goal = "Safe Weight Reduction";
      calories = "Controlled deficit (-500 kcal)";
      protein = "1.4-1.8g/kg protein";
      planLines = [
        "Start with high-volume meals: soups, salads, steamed vegetables.",
        "Breakfast: high-fiber oats + seeds + low-fat yogurt.",
        "Lunch: grilled fish/chicken + legumes + vegetables.",
        "Snack: cucumber/carrots + hummus or fruit.",
        "Dinner: light protein + steamed veggies, avoid late heavy meals.",
        "Daily movement: 25-30 min brisk walk + mobility work."
      ];
    }

    if (score) score.textContent = bmi.toFixed(1);
    if (badge) {
      badge.textContent = status;
      badge.className = `bmi-badge ${badgeClass}`;
    }
    if (tip) tip.textContent = advice;

    const clamped = Math.max(12, Math.min(40, bmi));
    const percentage = ((clamped - 12) / (40 - 12)) * 100;
    if (pointer) pointer.style.left = `${percentage}%`;

    result.textContent = `Your BMI is ${bmi.toFixed(1)} (${status}).`;

    if (dietPlanCard && dietPlanList) {
      dietPlanGoal.textContent = `Goal: ${goal}`;
      dietPlanCalories.textContent = calories;
      dietPlanProtein.textContent = protein;
      dietPlanList.innerHTML = "";
      planLines.forEach((line) => {
        const li = document.createElement("li");
        li.textContent = line;
        dietPlanList.appendChild(li);
      });
      dietPlanCard.classList.remove("hidden");
      observeReveal(dietPlanCard, true);
    }

    if (dietPdfBtn) {
      dietPdfBtn.classList.remove("hidden");
      dietPdfBtn.onclick = () => {
        if (!window.jspdf || !window.jspdf.jsPDF) {
          result.textContent = "PDF library not loaded. Please check internet and try again.";
          return;
        }
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        let y = 20;

        doc.setFontSize(18);
        doc.text("PowerFit Gym - Personalized Diet Plan", 14, y);
        y += 10;
        doc.setFontSize(12);
        doc.text(`BMI Score: ${bmi.toFixed(1)}`, 14, y);
        y += 7;
        doc.text(`Category: ${status}`, 14, y);
        y += 7;
        doc.text(`Guidance: ${advice}`, 14, y, { maxWidth: 180 });
        y += 12;

        doc.setFontSize(13);
        doc.text("Diet Recommendations", 14, y);
        y += 8;
        doc.setFontSize(11);
        planLines.forEach((line) => {
          const wrapped = doc.splitTextToSize(`- ${line}`, 178);
          doc.text(wrapped, 14, y);
          y += wrapped.length * 6;
        });

        y += 4;
        doc.setFontSize(10);
        doc.text("Note: This is a general guideline, not a medical prescription.", 14, y);
        doc.save(`PowerFit-Diet-Plan-${status}.pdf`);
      };
    }
  });
}

function setupBookings() {
  const form = $("#bookingForm");
  const list = $("#bookingList");
  if (!form || !list) return;

  const render = () => {
    list.innerHTML = "";
    app.bookings.forEach((b) => {
      const li = document.createElement("li");
      li.textContent = `${b.name} booked ${b.type} with ${b.trainer} on ${b.date}`;
      list.appendChild(li);
    });
  };
  render();

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#bookName").value.trim();
    const type = $("#bookType").value;
    const trainer = $("#bookTrainer").value;
    const date = $("#bookDate").value;
    const msg = $("#bookMsg");
    if (!name || !type || !trainer || !date) {
      msg.textContent = "Please fill all fields.";
      msg.className = "error";
      return;
    }
    app.bookings.push({ name, type, trainer, date });
    saveState();
    msg.textContent = "Booking created successfully.";
    msg.className = "success";
    form.reset();
    render();
  });
}

function setupContactForm() {
  const form = $("#contactForm");
  if (!form) return;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#contactName").value.trim();
    const email = $("#contactEmail").value.trim();
    const message = $("#contactMessage").value.trim();
    const msg = $("#contactStatus");
    if (!name || !validEmail(email) || !message) {
      msg.textContent = "Enter valid details before submitting.";
      msg.className = "error";
      return;
    }
    app.messages.push({ name, email, message, createdAt: new Date().toISOString() });
    saveState();
    msg.textContent = "Message sent. We will contact you soon.";
    msg.className = "success";
    form.reset();
  });
}

function setupAdminPanel() {
  if (!window.location.pathname.endsWith("admin.html")) return;
  const usersEl = $("#adminUsers");
  const bookingsEl = $("#adminBookings");
  const messagesEl = $("#adminMessages");
  if (!usersEl || !bookingsEl || !messagesEl) return;

  usersEl.textContent = app.users.length;
  bookingsEl.textContent = app.bookings.length;
  messagesEl.textContent = app.messages.length;
}

function markActiveLinks() {
  const file = window.location.pathname.split("/").pop() || "index.html";
  $$(".nav-links a").forEach((a) => {
    if (a.getAttribute("href") === file) a.classList.add("active");
  });
}

function setupSocialButtons() {
  const google = $("#googleBtn");
  const fb = $("#facebookBtn");
  const socialMsg = $("#socialMsg");
  [google, fb].forEach((btn) => {
    if (!btn) return;
    btn.addEventListener("click", () => {
      if (socialMsg) socialMsg.textContent = "Demo mode: Social login is not connected to backend.";
    });
  });
}

function setupAnimations() {
  const animated = [...$$(".section"), ...$$(".card"), ...$$(".hero > div"), ...$$(".footer")];
  animated.forEach((el, index) => {
    el.classList.add("reveal");
    const stagger = (index % 4) + 1;
    if (stagger <= 3) el.classList.add(`stagger-${stagger}`);
  });

  revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.14 }
  );

  animated.forEach((el) => revealObserver.observe(el));
}

function observeReveal(el, reset = false) {
  if (!el) return;
  if (!revealObserver) {
    el.classList.add("visible");
    return;
  }
  el.classList.add("reveal");
  if (reset) el.classList.remove("visible");
  revealObserver.observe(el);
}

function setupTestimonialSlider() {
  const slider = $("#testimonialSlider");
  const track = $("#testimonialTrack");
  const dotsWrap = $("#testimonialDots");
  const prevBtn = $("#testimonialPrev");
  const nextBtn = $("#testimonialNext");
  if (!slider || !track || !dotsWrap) return;

  const slides = [...track.querySelectorAll(".testimonial-slide")];
  if (!slides.length) return;

  let current = 0;
  let timer = null;

  slides.forEach((_, i) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "testimonial-dot";
    dot.setAttribute("aria-label", `Go to testimonial ${i + 1}`);
    dot.addEventListener("click", () => {
      current = i;
      render();
      restartAuto();
    });
    dotsWrap.appendChild(dot);
  });

  const dots = [...dotsWrap.querySelectorAll(".testimonial-dot")];

  const render = () => {
    track.classList.add("is-switching");
    track.style.transform = `translateX(-${current * 100}%)`;
    dots.forEach((dot, i) => dot.classList.toggle("active", i === current));
    setTimeout(() => track.classList.remove("is-switching"), 260);
  };

  const next = () => {
    current = (current + 1) % slides.length;
    render();
  };

  const startAuto = () => {
    timer = setInterval(next, 4500);
  };

  const stopAuto = () => {
    if (timer) clearInterval(timer);
    timer = null;
  };

  const restartAuto = () => {
    stopAuto();
    startAuto();
  };

  slider.addEventListener("mouseenter", stopAuto);
  slider.addEventListener("mouseleave", startAuto);
  if (prevBtn) {
    prevBtn.addEventListener("click", () => {
      current = (current - 1 + slides.length) % slides.length;
      render();
      restartAuto();
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      next();
      restartAuto();
    });
  }

  render();
  startAuto();
}

setupThemeAndNav();
setupSignup();
setupLogin();
setupForgotPassword();
requireAuth();
setupDashboard();
setupBMICalculator();
setupBookings();
setupContactForm();
setupAdminPanel();
markActiveLinks();
setupSocialButtons();
setupAnimations();
setupTestimonialSlider();
