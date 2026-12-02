/* =========================================================================
   НАЛАШТУВАННЯ INNERCHARGE MVP
   Усі ключі аналітики та Google Forms змінюються тільки в цьому об'єкті.
   ========================================================================= */
const CONFIG = {
  // 1. Google Analytics 4 (замініть на свій ID формату G-XXXXXXXXXX)
  GA4_MEASUREMENT_ID: 'G-XXXXXXXXXX',

  // 2. Microsoft Clarity (замініть на свій ID проєкту)
  CLARITY_PROJECT_ID: 'CLARITY_PROJECT_ID',

  // 3. Google Forms (URL форми із закінченням /formResponse та коди полів entry.*)
  GOOGLE_FORM_ACTION: 'https://docs.google.com/forms/d/e/YOUR_FORM_ID/formResponse',
  ENTRY_NAME: 'entry.1111111111',
  ENTRY_EMAIL: 'entry.2222222222',
  ENTRY_MODE: 'entry.3333333333'
};

/* ---------- 1. Підключення GA4 та Microsoft Clarity ---------- */
function initAnalytics() {
  // Google Analytics 4
  if (CONFIG.GA4_MEASUREMENT_ID && CONFIG.GA4_MEASUREMENT_ID !== 'G-XXXXXXXXXX') {
    const gaScript = document.createElement('script');
    gaScript.async = true;
    gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${CONFIG.GA4_MEASUREMENT_ID}`;
    document.head.appendChild(gaScript);

    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', CONFIG.GA4_MEASUREMENT_ID);
  }

  // Microsoft Clarity
  if (CONFIG.CLARITY_PROJECT_ID && CONFIG.CLARITY_PROJECT_ID !== 'CLARITY_PROJECT_ID') {
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r);
      t.async = 1;
      t.src = 'https://www.clarity.ms/tag/' + i;
      y = l.getElementsByTagName(r)[0];
      y.parentNode.insertBefore(t, y);
    })(window, document, 'clarity', 'script', CONFIG.CLARITY_PROJECT_ID);
  }
}

function trackEvent(eventName, params = {}) {
  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, params);
  }
}

/* ---------- 2. Зчитування UTM-міток ---------- */
function getUtmParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    utm_source: params.get('utm_source') || 'direct',
    utm_medium: params.get('utm_medium') || 'none',
    utm_campaign: params.get('utm_campaign') || 'none'
  };
}

/* ---------- 3. A/B-тест блоку приватності (HYP-008) ---------- */
// Перевірка вручну: додайте ?variant=A (без бейджа) або ?variant=B (із бейджем)
function initAbTest() {
  const params = new URLSearchParams(window.location.search);
  const forced = params.get('variant');
  let variant = localStorage.getItem('innercharge_ab_variant');

  if (forced === 'A' || forced === 'B') {
    variant = forced;
    localStorage.setItem('innercharge_ab_variant', variant);
  } else if (variant !== 'A' && variant !== 'B') {
    variant = Math.random() < 0.5 ? 'A' : 'B';
    localStorage.setItem('innercharge_ab_variant', variant);
  }

  const badge = document.getElementById('privacyBadge');
  if (badge) {
    badge.hidden = variant === 'A';
  }

  trackEvent('ab_variant_view', { variant, ...getUtmParams() });
  return variant;
}

/* ---------- 4. Інтерактивний 1-клік віджет (Телефон 2) ---------- */
function initLockWidget() {
  const responses = {
    calm: 'Чудовий баланс! Зберігайте поточний темп — організм добре справляється з навантаженням дня.',
    moderate: 'Помірне навантаження зафіксовано. Зробіть ковток води й коротку 5-хвилинну перерву від екрана.',
    tense: 'Пік напруги зафіксовано. Спробуйте 2-хвилинну дихальну паузу перед наступним завданням.',
    exhausted: 'Високе виснаження зафіксовано. У вечірньому плані запропонуємо м’яке відновлення без зайвих навантажень.'
  };

  const buttons = document.querySelectorAll('.tag-btn');
  const output = document.getElementById('widgetResponse');

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      buttons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      const mood = btn.dataset.mood;
      if (output && responses[mood]) {
        output.textContent = responses[mood];
      }

      trackEvent('widget_demo_click', { mood });
    });
  });
}

/* ---------- 5. Відстеження CTA-кнопок ---------- */
function initCtaTracking(variant) {
  document.querySelectorAll('[data-cta]').forEach((el) => {
    el.addEventListener('click', () => {
      trackEvent('CTA_click', {
        button_location: el.dataset.cta,
        ab_variant: variant,
        ...getUtmParams()
      });
    });
  });
}

/* ---------- 6. Відправка форми Waitlist у Google Forms ---------- */
function initWaitlistForm(variant) {
  const form = document.getElementById('waitlistForm');
  const successBox = document.getElementById('formSuccess');
  const confirmedMode = document.getElementById('confirmedMode');
  const submitBtn = document.getElementById('submitBtn');

  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('userName').value.trim();
    const email = document.getElementById('userEmail').value.trim();
    const modeInput = form.querySelector('input[name="mode"]:checked');
    const mode = modeInput ? modeInput.value : '';

    if (!name || !email || !mode) return;

    submitBtn.disabled = true;
    submitBtn.textContent = 'Надсилаємо...';

    // Відстеження подій у GA4
    trackEvent('CTA_click', {
      button_location: 'waitlist_submit',
      user_mode: mode,
      ab_variant: variant,
      ...getUtmParams()
    });
    trackEvent('waitlist_signup', {
      user_mode: mode,
      ab_variant: variant,
      ...getUtmParams()
    });

    // Реальна відправка в Google Forms, якщо вказано ваш URL
    const isConfigured =
      CONFIG.GOOGLE_FORM_ACTION &&
      !CONFIG.GOOGLE_FORM_ACTION.includes('YOUR_FORM_ID');

    if (isConfigured) {
      const formData = new FormData();
      formData.append(CONFIG.ENTRY_NAME, name);
      formData.append(CONFIG.ENTRY_EMAIL, email);
      formData.append(CONFIG.ENTRY_MODE, mode);

      try {
        await fetch(CONFIG.GOOGLE_FORM_ACTION, {
          method: 'POST',
          mode: 'no-cors',
          body: formData
        });
      } catch (err) {
        console.warn('Google Forms request warning:', err);
      }
    }

    // Показ підтвердження
    form.hidden = true;
    if (confirmedMode) confirmedMode.textContent = mode;
    if (successBox) successBox.hidden = false;
  });
}

/* ---------- 7. Акордеон FAQ ---------- */
function initFaq() {
  const items = document.querySelectorAll('.faq-item');
  items.forEach((item) => {
    const btn = item.querySelector('.faq-q');
    const icon = item.querySelector('.faq-icon');
    if (!btn) return;

    btn.addEventListener('click', () => {
      const isOpen = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(isOpen));
      if (icon) icon.textContent = isOpen ? '−' : '+';
    });
  });
}

/* ---------- Запуск усіх модулів ---------- */
document.addEventListener('DOMContentLoaded', () => {
  initAnalytics();
  const variant = initAbTest();
  initLockWidget();
  initCtaTracking(variant);
  initWaitlistForm(variant);
  initFaq();
});