import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle, Send } from 'lucide-react';

const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const TURNSTILE_SITE_KEY = import.meta.env.PUBLIC_TURNSTILE_SITE_KEY || '';

const initialFormState = {
  name: '',
  email: '',
  phone: '',
  company: '',
  message: '',
  consent: false,
  website: ''
};

export default function QuoteForm({ systems = [], applications = [] }) {
  const [form, setForm] = useState(initialFormState);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [selectedSystem, setSelectedSystem] = useState('');
  const [selectedApplication, setSelectedApplication] = useState('');
  const formRef = useRef(null);
  const turnstileContainerRef = useRef(null);
  const turnstileWidgetIdRef = useRef(null);
  const turnstileTokenRef = useRef('');
  const turnstileScriptPromiseRef = useRef(null);
  const turnstileResolveRef = useRef(null);
  const turnstileRejectRef = useRef(null);
  const turnstileTimeoutRef = useRef(null);

  const clearTurnstileWait = () => {
    if (turnstileTimeoutRef.current) {
      clearTimeout(turnstileTimeoutRef.current);
      turnstileTimeoutRef.current = null;
    }
    turnstileResolveRef.current = null;
    turnstileRejectRef.current = null;
  };

  const teardownTurnstile = () => {
    clearTurnstileWait();
    if (typeof window !== 'undefined' && window.turnstile && turnstileWidgetIdRef.current != null) {
      try {
        window.turnstile.remove(turnstileWidgetIdRef.current);
      } catch {
        // The widget may already be gone.
      }
      turnstileWidgetIdRef.current = null;
    }
    turnstileTokenRef.current = '';
  };

  const loadTurnstile = () => {
    if (typeof window === 'undefined') {
      return Promise.reject(new Error('Проверката за сигурност не е налична.'));
    }
    if (window.turnstile) return Promise.resolve(window.turnstile);
    if (turnstileScriptPromiseRef.current) return turnstileScriptPromiseRef.current;

    turnstileScriptPromiseRef.current = new Promise((resolve, reject) => {
      let script = document.querySelector('script[data-efl-turnstile]');
      const handleLoad = () => {
        if (window.turnstile) resolve(window.turnstile);
        else reject(new Error('Проверката за сигурност не се зареди.'));
      };
      const handleError = () => {
        script?.remove();
        turnstileScriptPromiseRef.current = null;
        reject(new Error('Проверката за сигурност не се зареди.'));
      };

      if (script) {
        script.addEventListener('load', handleLoad, { once: true });
        script.addEventListener('error', handleError, { once: true });
        return;
      }

      script = document.createElement('script');
      script.src = TURNSTILE_SCRIPT;
      script.async = true;
      script.defer = true;
      script.dataset.eflTurnstile = 'true';
      script.addEventListener('load', handleLoad, { once: true });
      script.addEventListener('error', handleError, { once: true });
      document.head.appendChild(script);
    });

    return turnstileScriptPromiseRef.current;
  };

  const ensureTurnstileWidget = async () => {
    if (!TURNSTILE_SITE_KEY) {
      throw new Error('Формата временно не е активна. Свържете се с нас по телефона.');
    }

    const turnstile = await loadTurnstile();
    if (turnstileWidgetIdRef.current != null) return turnstile;
    if (!turnstileContainerRef.current) {
      throw new Error('Проверката за сигурност не е налична.');
    }

    turnstileWidgetIdRef.current = turnstile.render(turnstileContainerRef.current, {
      sitekey: TURNSTILE_SITE_KEY,
      action: 'quote',
      language: 'bg',
      theme: 'light',
      size: 'flexible',
      appearance: 'interaction-only',
      execution: 'execute',
      callback: (token) => {
        turnstileTokenRef.current = token;
        const resolve = turnstileResolveRef.current;
        clearTurnstileWait();
        resolve?.(token);
      },
      'error-callback': () => {
        const reject = turnstileRejectRef.current;
        clearTurnstileWait();
        const error = new Error('Проверката за сигурност не премина. Опитайте отново.');
        if (reject) reject(error);
        else setSubmitError(error.message);
      },
      'expired-callback': () => {
        turnstileTokenRef.current = '';
      },
    });

    return turnstile;
  };

  const getTurnstileToken = async () => {
    const turnstile = await ensureTurnstileWidget();
    const widgetId = turnstileWidgetIdRef.current;
    const existing = turnstile.getResponse(widgetId);
    if (existing) return existing;

    return new Promise((resolve, reject) => {
      turnstileResolveRef.current = resolve;
      turnstileRejectRef.current = reject;
      turnstileTimeoutRef.current = setTimeout(() => {
        clearTurnstileWait();
        reject(new Error('Проверката за сигурност се забави. Опитайте отново.'));
      }, 20000);

      try {
        turnstile.reset(widgetId);
        turnstile.execute(widgetId);
      } catch {
        clearTurnstileWait();
        reject(new Error('Проверката за сигурност не премина. Опитайте отново.'));
      }
    });
  };

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || submitted) return undefined;
    const formElement = formRef.current;
    if (!formElement) return undefined;
    let started = false;
    const warmUp = () => {
      if (started) return;
      started = true;
      ensureTurnstileWidget().catch(() => {
        // The error is shown when the visitor submits the form.
      });
    };

    formElement.addEventListener('focusin', warmUp, { once: true });
    formElement.addEventListener('pointerdown', warmUp, { once: true });

    return () => {
      formElement.removeEventListener('focusin', warmUp);
      formElement.removeEventListener('pointerdown', warmUp);
      teardownTurnstile();
    };
  }, [submitted]);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('sistema');
    if (systems.some(system => system.id === requested)) setSelectedSystem(requested);
    const requestedApplication = new URLSearchParams(window.location.search).get('prilozhenie');
    if (applications.some(application => application.id === requestedApplication)) setSelectedApplication(requestedApplication);
  }, [systems, applications]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSubmitError('');
    let succeeded = false;

    try {
      const turnstileToken = await getTurnstileToken();
      const sistema = systems.find(system => system.id === selectedSystem)?.label || '';
      const prilozhenie = applications.find(application => application.id === selectedApplication)?.label || '';
      const response = await fetch('/api/quote', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ ...form, sistema, prilozhenie, turnstileToken })
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.error || 'Заявката не можа да бъде изпратена.');
      }

      setSubmitted(true);
      succeeded = true;
      if (typeof window !== 'undefined') {
        window.eflTrack?.('generate_lead', { form: 'quote' });
      }
      setForm(initialFormState);
      setTimeout(() => {
        setSubmitted(false);
      }, 4000);
    } catch (error) {
      setSubmitError(error.message || 'Заявката не можа да бъде изпратена. Опитайте отново.');
    } finally {
      setLoading(false);
      if (!succeeded && typeof window !== 'undefined' && window.turnstile && turnstileWidgetIdRef.current != null) {
        window.turnstile.reset(turnstileWidgetIdRef.current);
        turnstileTokenRef.current = '';
      }
    }
  };

  const handleChange = (e) => {
    setForm((currentForm) => ({
      ...currentForm,
      [e.target.name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value
    }));
  };

  return (<>
{submitted ? (
    <div

      className="flex flex-col items-center justify-center py-16"
    >
      <CheckCircle className="mb-4 h-16 w-16 text-primary" />
      <h4 className="mb-2 text-xl font-bold text-foreground">Заявката е изпратена!</h4>
      <p className="text-center text-muted-foreground">
        Наш представител ще се свърже с Вас скоро.
      </p>
    </div>
  ) : (
    <form ref={formRef} action="/api/quote" method="post" onSubmit={handleSubmit} className="grid gap-5 md:grid-cols-2">
      <noscript>За изпращане на заявката включете JavaScript или се свържете с нас на +359 898 512 776.</noscript>
      <div className="hidden">
        <label htmlFor="website">Website</label>
        <input
          id="website"
          type="text"
          name="website"
          value={form.website}
          onChange={handleChange}
          autoComplete="off"
          tabIndex="-1"
        />
      </div>

      <div>
        <label htmlFor="quote-name" className="mb-1.5 block text-sm font-medium text-foreground">
          Име, Фамилия <span className="text-primary">*</span>
        </label>
        <input
          type="text"
          name="name"
          id="quote-name"
          value={form.name}
          onChange={handleChange}
          required
          className="w-full rounded border border-border px-4 py-2.5 text-sm text-foreground transition-colors focus:border-primary focus:outline-none"
          placeholder="Иван Иванов"
        />
      </div>

      <div>
        <label htmlFor="quote-email" className="mb-1.5 block text-sm font-medium text-foreground">
          Email <span className="text-primary">*</span>
        </label>
        <input
          type="email"
          name="email"
          id="quote-email"
          value={form.email}
          onChange={handleChange}
          required
          className="w-full rounded border border-border px-4 py-2.5 text-sm text-foreground transition-colors focus:border-primary focus:outline-none"
          placeholder="ivan@company.bg"
        />
      </div>

      <div>
        <label htmlFor="quote-phone" className="mb-1.5 block text-sm font-medium text-foreground">
          Телефон <span className="text-primary">*</span>
        </label>
        <input
          type="tel"
          name="phone"
          id="quote-phone"
          value={form.phone}
          onChange={handleChange}
          required
          className="w-full rounded border border-border px-4 py-2.5 text-sm text-foreground transition-colors focus:border-primary focus:outline-none"
          placeholder="+359 888 123 456"
        />
      </div>

      <div>
        <label htmlFor="quote-company" className="mb-1.5 block text-sm font-medium text-foreground">Дружество</label>
        <input
          type="text"
          name="company"
          id="quote-company"
          value={form.company}
          onChange={handleChange}
          className="w-full rounded border border-border px-4 py-2.5 text-sm text-foreground transition-colors focus:border-primary focus:outline-none"
          placeholder="Фирма ООД"
        />
      </div>

      <div className="md:col-span-2">
        {systems.length > 0 && <div className="mb-6"><label htmlFor="quote-system" className="mb-1.5 block text-sm font-medium text-foreground">Система</label><select id="quote-system" name="sistema" value={selectedSystem} onChange={event => setSelectedSystem(event.target.value)} className="w-full rounded border border-border bg-white px-4 py-3 text-sm text-foreground"><option value="">Изберете система</option>{systems.map(system => <option key={system.id} value={system.id}>{system.label}</option>)}</select></div>}
        {applications.length > 0 && <div className="mb-6"><label htmlFor="quote-application" className="mb-1.5 block text-sm font-medium text-foreground">Вид обект</label><select id="quote-application" name="prilozhenie" value={selectedApplication} onChange={event => setSelectedApplication(event.target.value)} className="w-full rounded border border-border bg-white px-4 py-3 text-sm text-foreground"><option value="">Изберете вид обект</option>{applications.map(application => <option key={application.id} value={application.id}>{application.label}</option>)}</select></div>}
        <label htmlFor="quote-message" className="mb-1.5 block text-sm font-medium text-foreground">
          Опишете Вашия обект <span className="text-primary">*</span>
        </label>
        <textarea
          name="message"
          id="quote-message"
          value={form.message}
          onChange={handleChange}
          required
          rows={4}
          className="w-full resize-none rounded border border-border px-4 py-2.5 text-sm text-foreground transition-colors focus:border-primary focus:outline-none"
          placeholder="Площ, местоположение, вид на обекта..."
        />
      </div>

      {TURNSTILE_SITE_KEY && (
        <div className="md:col-span-2">
          <div ref={turnstileContainerRef} />
          <p className="mt-2 text-xs text-muted-foreground">
            Защитено от Cloudflare Turnstile.{' '}
            <a
              href="https://www.cloudflare.com/turnstile-privacy-policy/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2"
            >
              Поверителност
            </a>
          </p>
        </div>
      )}

      <div className="md:col-span-2">
        <label htmlFor="quote-consent" className="mb-3 flex items-start gap-3 text-sm text-foreground">
          <input
            type="checkbox"
            name="consent"
            id="quote-consent"
            checked={form.consent}
            onChange={handleChange}
            required
            className="mt-1 h-4 w-4 flex-shrink-0 accent-primary"
          />
          <span>
            Запознат/а съм с{' '}
            <a href="/privacy-policy" className="underline underline-offset-2">политиката за поверителност</a>
            {' '}и{' '}
            <a href="/politika-za-biskvitki" className="underline underline-offset-2">политиката за бисквитки</a>.
            <span className="text-primary"> *</span>
          </span>
        </label>

        {submitError && (
          <p role="alert" className="mb-3 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {submitError}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded bg-primary py-3.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-primary/90 disabled:opacity-60"
        >
          {loading ? (
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          ) : (
            <>
              Изпрати заявка
              <Send className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </form>
  )}
</>);
}
