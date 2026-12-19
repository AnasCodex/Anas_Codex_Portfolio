import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import emailjs from '@emailjs/browser';

import { styles } from '../styles';
import { EarthCanvas } from './canvas';
import { SectionWrapper } from '../hoc';
import { slideIn } from '../utils/motion';

const Contact = () => {
  const sending = useRef(false);
  const lastSent = useRef(0);
  const captchaHost = useRef(null);
  const captchaWidget = useRef(null);
  const siteKey = import.meta.env.VITE_APP_EMAILJS_RECAPTCHA_SITE_KEY;

  useEffect(() => {
    if (!siteKey) return;
    const scriptUrl = 'https://www.google.com/recaptcha/api.js?render=explicit';
    let script = document.querySelector('script[data-contact-captcha]');
    if (!script) {
      script = document.createElement('script');
      script.src = scriptUrl;
      script.async = true;
      script.dataset.contactCaptcha = '';
      document.head.append(script);
    }
    let active = true;
    const render = () => window.grecaptcha?.ready(() => {
      if (active && captchaHost.current && captchaWidget.current === null) {
        captchaWidget.current = window.grecaptcha.render(captchaHost.current, {
          sitekey: siteKey,
          size: 'compact',
        });
      }
    });
    if (window.grecaptcha) render();
    else script.addEventListener('load', render, { once: true });
    return () => {
      active = false;
      script.removeEventListener('load', render);
    };
  }, [siteKey]);
  const [form, setForm] = useState({
    name: '',
    email: '',
    message: '',
  });

  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { target } = e;
    const { name, value } = target;

    setForm({
      ...form,
      [name]: value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (sending.current) return;
    if (Date.now() - lastSent.current < 30000) {
      window.alert('Please wait 30 seconds before sending another message.');
      return;
    }
    const name = form.name.trim();
    const email = form.email.trim();
    const message = form.message.trim();
    if (
      !name || name.length > 150 || /[\r\n]/.test(name) ||
      email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      message.length < 10 || message.length > 5000
    ) {
      window.alert('Enter your name, a valid email address, and a message of at least 10 characters.');
      return;
    }
    if (new FormData(e.currentTarget).get('company_website')) return;
    const widget = captchaWidget.current;
    const token = widget === null ? '' : window.grecaptcha?.getResponse(widget);
    if (siteKey && !token) {
      window.alert('Complete the security check. If it does not appear, reload or email me directly.');
      return;
    }
    sending.current = true;
    setLoading(true);

    emailjs
      .send(
        import.meta.env.VITE_APP_EMAILJS_SERVICE_ID,
        import.meta.env.VITE_APP_EMAILJS_TEMPLATE_ID,
        {
          from_name: name,
          from_email: email,
          user_name: name,
          user_email: email,
          reply_to: email,
          subject: 'Portfolio inquiry',
          message,
          ...(token ? { 'g-recaptcha-response': token } : {}),
        },
        import.meta.env.VITE_APP_EMAILJS_PUBLIC_KEY
      )
      .then(
        () => {
          lastSent.current = Date.now();
          setLoading(false);
          alert('Thank you for your message 😃');

          setForm({
            name: '',
            email: '',
            message: '',
          });
        },
        () => {
          setLoading(false);

          alert('Ahh, something went wrong. Please try again.');
        }
      )
      .finally(() => {
        sending.current = false;
        if (widget !== null) window.grecaptcha?.reset(widget);
      });
  };

  return (
    <div
      className={`xl:mt-12 flex xl:flex-row flex-col-reverse gap-10 overflow-hidden`}
    >
      <motion.div
        variants={slideIn('left', 'tween', 0.2, 1)}
        className="flex-[0.75] bg-black-100 p-8 rounded-2xl"
      >
        <p className={styles.sectionSubText}>Get in touch</p>
        <h3 className={styles.sectionHeadText}>Contact.</h3>

        <form
          onSubmit={handleSubmit}
          className="mt-12 flex flex-col gap-8"
        >
          <label className="flex flex-col">
            <span className="text-white font-medium mb-4">Your Name</span>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="What's your good name?"
              className="bg-tertiary py-4 px-6 placeholder:text-secondary text-white rounded-lg outline-none border-none font-medium"
            />
          </label>
          <label className="flex flex-col">
            <span className="text-white font-medium mb-4">Your email</span>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="What's your web address?"
              className="bg-tertiary py-4 px-6 placeholder:text-secondary text-white rounded-lg outline-none border-none font-medium"
            />
          </label>
          <label className="flex flex-col">
            <span className="text-white font-medium mb-4">Your Message</span>
            <textarea
              rows={7}
              name="message"
              value={form.message}
              onChange={handleChange}
              placeholder="What you want to say?"
              className="bg-tertiary py-4 px-6 placeholder:text-secondary text-white rounded-lg outline-none border-none font-medium"
            />
          </label>

          <div hidden>
            <label>
              Leave this field empty
              <input name="company_website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          {siteKey && <div ref={captchaHost} />}
          <button
            type="submit"
            className="bg-tertiary py-3 px-8 rounded-xl outline-none w-fit text-white font-bold shadow-md shadow-primary"
          >
            {loading ? 'Sending...' : 'Send'}
          </button>
        </form>
      </motion.div>

      <motion.div
        variants={slideIn('right', 'tween', 0.2, 1)}
        className="xl:flex-1 xl:h-auto md:h-[550px] h-[350px]"
      >
        <EarthCanvas />
      </motion.div>
    </div>
  );
};

export default SectionWrapper(Contact, 'contact');
