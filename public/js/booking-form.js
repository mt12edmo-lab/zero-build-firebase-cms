/**
 * Contact / booking form handler using Web3Forms relay with offline demo fallback.
 * Zero visitor PII is ever written to Firestore.
 */

import { SAFE_EMAIL_RE } from './shared.js';

function setStatus(statusEl, state, message) {
  statusEl.dataset.state = state;
  statusEl.textContent = message;
  statusEl.hidden = false;
}

/**
 * Wires validation, honeypot filtering, offline demo mode, and live Web3Forms POST.
 */
export function initBookingForm(formEl, statusEl, getContactConfig) {
  if (!formEl || !statusEl) return;

  formEl.addEventListener('submit', async (event) => {
    event.preventDefault();

    const formData = new FormData(formEl);
    const botcheck = String(formData.get('botcheck') || '').trim();
    if (botcheck) {
      formEl.reset();
      setStatus(statusEl, 'success', 'Thank you. Your inquiry has been received.');
      return;
    }

    const name = String(formData.get('name') || '').trim();
    const email = String(formData.get('email') || '').trim();
    const service = String(formData.get('service') || '').trim();
    const message = String(formData.get('message') || '').trim();

    if (name.length < 2 || name.length > 100) {
      setStatus(statusEl, 'error', 'Please enter your name (2 to 100 characters).');
      return;
    }
    if (!SAFE_EMAIL_RE.test(email) || email.length > 254) {
      setStatus(statusEl, 'error', 'Please enter a valid email address.');
      return;
    }
    if (message.length < 10 || message.length > 2000) {
      setStatus(
        statusEl,
        'error',
        'Please share a short project note (10 to 2,000 characters).',
      );
      return;
    }

    const contactCfg = getContactConfig() || {};
    const accessKey = String(contactCfg.web3formsKey || '').trim();

    // Offline demo fallback: skip network calls when Web3Forms key is unset.
    if (!accessKey || accessKey.startsWith('YOUR_')) {
      formEl.reset();
      setStatus(
        statusEl,
        'demo',
        'Demo mode: inquiry validated locally (not sent). Add a Web3Forms access key in Admin > Contact to enable live email delivery.',
      );
      return;
    }

    const submitBtn = formEl.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          access_key: accessKey,
          subject: service
            ? `New website inquiry: ${service}`
            : 'New website inquiry',
          from_name: name,
          name,
          email,
          service,
          message,
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload.success === false) {
        throw new Error(payload.message || 'Unable to submit inquiry right now.');
      }

      formEl.reset();
      setStatus(
        statusEl,
        'success',
        'Thanks for reaching out. Your message has been sent.',
      );
    } catch {
      setStatus(
        statusEl,
        'error',
        'Message could not be delivered right now. Please try again or email us directly.',
      );
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}
