/*
 * app.js — Kurdish Proverbs web app (iPhone / iPad / any browser).
 * Screens and behaviour follow the Android app 2.0.
 *
 *   start → (iPhone in Safari: install guide) → registration → dictionary download → main list
 *
 * Settings, favourites and registration: localStorage.
 * The encrypted dictionary: IndexedDB (kept on the device, works offline).
 */
(function () {
  'use strict';

  // ───────────────────────── configuration ─────────────────────────
  var CFG = {
    version: '3.0.0',
    registrationUrl: 'https://script.google.com/macros/s/AKfycbySFYsh1_b5FrBat_nINGnxV1DnKrJAsCsuUzBzCuFAZHHxNZcR4ZBqBEMn0Nk2RKE-/exec',
    website: 'https://tecush.github.io/Comparative-Dictionary-of-Proverbs-Kurdish-Persian-Turkish-/',
    androidApk: 'https://tecush.github.io/Comparative-Dictionary-of-Proverbs-Kurdish-Persian-Turkish-/download',
    email: 'kurdishproverbs2026@gmail.com',
    dbInfo: 'data/db.json',
    telegramBot: 'Kurdish_Proverbs_Bot',         // inserted by the release tool from kp.telegramBot
    telegramServer: 'https://script.google.com/macros/s/AKfycby1UQhWASOnFDDDEYidQJgNvsXltBe7lYHtdrt37lH5iM8rRQdUSEOnN4XTNNvDPAQr/exec'    // desktop registration script (owns the bot) — kp.telegramServerUrl
  };
  var TG_ON = CFG.telegramBot.indexOf('__') !== 0 && CFG.telegramBot !== '' && CFG.telegramServer.indexOf('https://') === 0;
  // database key (lightly obfuscated; the same kp.dbKey as in secrets.properties)
  var DBK = (function () {
    var m = 'KurdishProverbs-Khalil-Mohammadi', h = '1f3e2b1d10354531371b372445322c552c50380159097a7f37042a392754261107581d2d074105331e3c4e', o = '';
    for (var i = 0; i < h.length; i += 2) o += String.fromCharCode(parseInt(h.substr(i, 2), 16) ^ m.charCodeAt((i / 2) % m.length));
    return o;
  })();

  // Texts for "Suggest a correction" (added to the five interface languages)
  (function () {
    var X = {
      en: {fb_suggest: 'Suggest a correction', fb_category: 'What is wrong?', fb_comment: 'Your note (what should it be?)',
           fb_all: 'This applies everywhere this proverb appears (%1$s other places)', fb_send: 'Send',
           fb_thanks: 'Thank you! Your suggestion was sent.', fb_saved: 'Saved — it will be sent automatically when you are online.',
           fb_where: 'Collection %1$s · position %2$s · %3$s · %4$s', fb_need_comment: 'Please write a short note.',
           cat_spelling: 'Spelling', cat_dialect: 'Dialect', cat_role: 'Role (main / synonym / reference)', cat_translation: 'Translation',
           cat_duplicate: 'Duplicate', cat_missing: 'Something is missing', cat_meaning: 'Meaning', cat_other: 'Other',
           daily_hide_today: 'Hide for today', daily_hide_always: 'Don\'t show any more', daily_off_hint: 'You can turn it on again in Settings.'},
      ckb: {fb_suggest: 'پێشنیاری ڕاستکردنەوە', fb_category: 'چی هەڵەیە؟', fb_comment: 'تێبینییەکەت (دەبێت چۆن بێت؟)',
           fb_all: 'ئەمە بۆ هەموو ئەو شوێنانەیە کە ئەم پەندە تێیاندا هاتووە (%1$s شوێنی تر)', fb_send: 'ناردن',
           fb_thanks: 'سوپاس! پێشنیارەکەت نێردرا.', fb_saved: 'پاشەکەوت کرا — کاتێک ئینتەرنێتت هەبێت خۆکارانە دەنێردرێت.',
           fb_where: 'کۆکراوە %1$s · شوێن %2$s · %3$s · %4$s', fb_need_comment: 'تکایە تێبینییەکی کورت بنووسە.',
           cat_spelling: 'ڕێنووس', cat_dialect: 'شێوەزار', cat_role: 'ڕۆڵ (سەرەکی / هاوواتا / ئاماژە)', cat_translation: 'وەرگێڕان',
           cat_duplicate: 'دووبارە', cat_missing: 'شتێک کەمە', cat_meaning: 'مانا', cat_other: 'هی تر',
           daily_hide_today: 'بۆ ئەمڕۆ بیشارەوە', daily_hide_always: 'چیتر پیشانی مەدە', daily_off_hint: 'دەتوانیت لە ڕێکخستنەکان دووبارە چالاکی بکەیتەوە.'},
      kmr: {fb_suggest: 'Rastkirinekê pêşniyar bike', fb_category: 'Çi şaş e?', fb_comment: 'Nota te (divê çawa be?)',
           fb_all: 'Ev ji bo hemû cihên ku ev pend tê de ye derbas dibe (%1$s cihên din)', fb_send: 'Bişîne',
           fb_thanks: 'Spas! Pêşniyara te hate şandin.', fb_saved: 'Hate tomarkirin — dema ku înternet hebe bi xwe tê şandin.',
           fb_where: 'Kom %1$s · cih %2$s · %3$s · %4$s', fb_need_comment: 'Ji kerema xwe notek kurt binivîse.',
           cat_spelling: 'Rastnivîsîn', cat_dialect: 'Zarava', cat_role: 'Rol (sereke / hevwate / referans)', cat_translation: 'Werger',
           cat_duplicate: 'Dubare', cat_missing: 'Tiştek kêm e', cat_meaning: 'Wate', cat_other: 'Yên din',
           daily_hide_today: 'Ji bo îro veşêre', daily_hide_always: 'Êdî nîşan nede', daily_off_hint: 'Tu dikarî di Mîhengan de dîsa veke.'},
      fa: {fb_suggest: 'پیشنهاد اصلاح', fb_category: 'چه چیزی نادرست است؟', fb_comment: 'یادداشت شما (درست آن چیست؟)',
           fb_all: 'این مورد در همهٔ جاهایی که این ضرب‌المثل آمده صدق می‌کند (%1$s جای دیگر)', fb_send: 'ارسال',
           fb_thanks: 'سپاس! پیشنهاد شما ارسال شد.', fb_saved: 'ذخیره شد — وقتی آنلاین شوید خودکار ارسال می‌شود.',
           fb_where: 'مجموعه %1$s · جایگاه %2$s · %3$s · %4$s', fb_need_comment: 'لطفاً یک یادداشت کوتاه بنویسید.',
           cat_spelling: 'املا', cat_dialect: 'گویش', cat_role: 'نقش (اصلی / مترادف / ارجاع)', cat_translation: 'ترجمه',
           cat_duplicate: 'تکراری', cat_missing: 'چیزی کم است', cat_meaning: 'معنا', cat_other: 'دیگر',
           daily_hide_today: 'برای امروز پنهان کن', daily_hide_always: 'دیگر نشان نده', daily_off_hint: 'می‌توانید دوباره آن را در تنظیمات فعال کنید.'},
      tr: {fb_suggest: 'Düzeltme öner', fb_category: 'Ne yanlış?', fb_comment: 'Notunuz (doğrusu ne olmalı?)',
           fb_all: 'Bu, atasözünün geçtiği her yer için geçerli (%1$s başka yer)', fb_send: 'Gönder',
           fb_thanks: 'Teşekkürler! Öneriniz gönderildi.', fb_saved: 'Kaydedildi — çevrimiçi olduğunuzda otomatik gönderilecek.',
           fb_where: 'Koleksiyon %1$s · sıra %2$s · %3$s · %4$s', fb_need_comment: 'Lütfen kısa bir not yazın.',
           cat_spelling: 'Yazım', cat_dialect: 'Lehçe', cat_role: 'Rol (ana / eş anlamlı / atıf)', cat_translation: 'Çeviri',
           cat_duplicate: 'Tekrar', cat_missing: 'Eksik bir şey var', cat_meaning: 'Anlam', cat_other: 'Diğer',
           daily_hide_today: 'Bugünlük gizle', daily_hide_always: 'Artık gösterme', daily_off_hint: 'Ayarlar\'dan tekrar açabilirsiniz.'}
    };
    var A = {   // two alphabets
      en:  {alphabet_kurdish: 'Kurdish alphabet', alphabet_latin: 'Latin alphabet', alphabet_switch: 'Switch alphabet',
            alphabet_setting: 'Proverb alphabet', alphabet_no_match: 'The same collection could not be found in the other alphabet.',
            alphabet_need_dict: 'The Latin alphabet needs the new dictionary with both alphabets (%1$s). Install it now?',
            settings_text_size_kurdish: 'Text size — Kurdish alphabet', settings_text_size_latin: 'Text size — Latin alphabet',
            search_exact: 'Exact', search_exact_long: 'Search for the exact word or phrase only', undo: 'Undo', alphabet_install: 'Install', alphabet_not_available: 'The dictionary with both alphabets is not available yet. Please try again later.'},
      ckb: {alphabet_kurdish: 'ئەلفوبێی کوردی', alphabet_latin: 'ئەلفوبێی لاتینی', alphabet_switch: 'گۆڕینی ئەلفوبێ',
            alphabet_setting: 'ئەلفوبێی پەندەکان', alphabet_no_match: 'هەمان کۆمەڵە لە ئەلفوبێکەی تردا نەدۆزرایەوە.',
            alphabet_need_dict: 'ئەلفوبێی لاتینی پێویستی بە فەرهەنگە نوێیەکەیە کە هەردوو ئەلفوبێکەی تێدایە (%1$s). ئێستا دایدەمەزرێنیت؟',
            settings_text_size_kurdish: 'قەبارەی نووسین — ئەلفوبێی کوردی', settings_text_size_latin: 'قەبارەی نووسین — ئەلفوبێی لاتینی',
            search_exact: 'تەواو', search_exact_long: 'تەنها بۆ وشە یان دەستەواژەی تەواو بگەڕێ', undo: 'گەڕاندنەوە', alphabet_install: 'دامەزراندن', alphabet_not_available: 'فەرهەنگی هەردوو ئەلفوبێکە هێشتا بەردەست نییە. تکایە دواتر هەوڵ بدەرەوە.'},
      kmr: {alphabet_kurdish: 'Alfabeya kurdî', alphabet_latin: 'Alfabeya latînî', alphabet_switch: 'Alfabeyê biguhêre',
            alphabet_setting: 'Alfabeya pendan', alphabet_no_match: 'Heman kom di alfabeya din de nehat dîtin.',
            alphabet_need_dict: 'Ji bo alfabeya latînî ferhenga nû ya bi her du alfabeyan pêwîst e (%1$s). Niha saz bikî?',
            settings_text_size_kurdish: 'Mezinahiya nivîsê — alfabeya kurdî', settings_text_size_latin: 'Mezinahiya nivîsê — alfabeya latînî',
            search_exact: 'Tam', search_exact_long: 'Tenê li peyv an hevoka tam bigere', undo: 'Paşve vegerîne', alphabet_install: 'Saz bike', alphabet_not_available: 'Ferhenga bi her du alfabeyan hîn ne amade ye. Ji kerema xwe paşê dîsa biceribîne.'},
      fa:  {alphabet_kurdish: 'الفبای کردی', alphabet_latin: 'الفبای لاتین', alphabet_switch: 'تغییر الفبا',
            alphabet_setting: 'الفبای ضرب‌المثل‌ها', alphabet_no_match: 'همین مجموعه در الفبای دیگر پیدا نشد.',
            alphabet_need_dict: 'الفبای لاتین به فرهنگ جدید با هر دو الفبا نیاز دارد (%1$s). اکنون نصب شود؟',
            settings_text_size_kurdish: 'اندازهٔ متن — الفبای کردی', settings_text_size_latin: 'اندازهٔ متن — الفبای لاتین',
            search_exact: 'دقیق', search_exact_long: 'فقط واژه یا عبارت دقیق را جست‌وجو کن', undo: 'بازگردانی', alphabet_install: 'نصب', alphabet_not_available: 'فرهنگ با هر دو الفبا هنوز در دسترس نیست. لطفاً بعداً دوباره امتحان کنید.'},
      tr:  {alphabet_kurdish: 'Kürt alfabesi', alphabet_latin: 'Latin alfabesi', alphabet_switch: 'Alfabeyi değiştir',
            alphabet_setting: 'Atasözü alfabesi', alphabet_no_match: 'Aynı koleksiyon diğer alfabede bulunamadı.',
            alphabet_need_dict: 'Latin alfabesi için iki alfabeli yeni sözlük gerekli (%1$s). Şimdi yüklensin mi?',
            settings_text_size_kurdish: 'Yazı boyutu — Kürt alfabesi', settings_text_size_latin: 'Yazı boyutu — Latin alfabesi',
            search_exact: 'Tam', search_exact_long: 'Yalnızca tam kelime veya ifadeyi ara', undo: 'Geri al', alphabet_install: 'Yükle', alphabet_not_available: 'İki alfabeli sözlük henüz hazır değil. Lütfen daha sonra tekrar deneyin.'}
    };
    for (var a in A) for (var ak in A[a]) X[a][ak] = A[a][ak];
    for (var l in X) { if (!KP_I18N[l]) KP_I18N[l] = {}; for (var k in X[l]) KP_I18N[l][k] = X[l][k]; }
  })();

  var LANGS = ['ckb', 'kmr', 'fa', 'tr', 'en'];
  var LANG_NAMES = {ckb: 'کوردی (سۆرانی)', kmr: 'Kurdî (Kurmancî)', fa: 'فارسی', tr: 'Türkçe', en: 'English'};
  var DIALECT_COLORS = {
    light: ['#140DCC', '#BD0104', '#1078A2', '#AA5C10', '#037F6E', '#28811F', '#903AFF', '#2E6103', '#C22468', '#6D4C41', '#00695C', '#AD1457'],
    dark: ['#8DDCFF', '#FF8486', '#6BFFEB', '#FFDB33', '#81FF8C', '#FFAD66', '#CC8FFF', '#D9FFD8', '#FFD3FE', '#D7CCC8', '#80CBC4', '#F48FB1']
  };

  // ───────────────────────── small helpers ─────────────────────────
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var app = document.getElementById('app');
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  function ls(k, d) { try { var v = localStorage.getItem('kp_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem('kp_' + k, JSON.stringify(v)); } catch (e) {} }

  var ua = navigator.userAgent;
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/.test(ua);
  var isStandalone = window.navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  var isInApp = /FBAN|FBAV|Instagram|Line\/|Telegram|WhatsApp|Snapchat|TikTok|GSA\//.test(ua);
  var isIOSSafari = isIOS && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) && !isInApp;

  // ───────────────────────── settings ─────────────────────────
  function defaultLang() {
    var n = (navigator.language || 'en').toLowerCase();
    if (n.indexOf('ckb') === 0 || n === 'ku-iq' || n === 'ku-arab') return 'ckb';
    if (n.indexOf('ku') === 0 || n.indexOf('kmr') === 0) return 'kmr';
    if (n.indexOf('fa') === 0) return 'fa';
    if (n.indexOf('tr') === 0) return 'tr';
    if (n.indexOf('ar') === 0) return 'ckb';
    return 'en';
  }
  var P = {
    lang: ls('lang', null) || defaultLang(), alphabet: ls('alphabet', 'latin'), exact: ls('exact', false),   // Latin first; the user's choice is remembered
    theme: ls('theme', 0), scale: ls('scale', 1), latScale: ls('latScale', 1), showDialect: ls('showDialect', true),
    colorDialect: ls('colorDialect', true), daily: ls('daily', true), sort: ls('sort', 0), dialect: ls('dialect', 0)
  };
  function setPref(k, v) { P[k] = v; lsSet(k, v); }
  function favKey() { return store && store.twoSets && store.alphabet === 'latin' ? 'favorites_latin' : 'favorites'; }
  function favs() { return ls(favKey(), []); }
  function isFav(id) { return favs().indexOf(id) >= 0; }
  function toggleFav(id) {
    var f = favs(), i = f.indexOf(id);
    if (i >= 0) f.splice(i, 1); else f.unshift(id);
    lsSet(favKey(), f); return i < 0;
  }

  // ───────────────────────── texts ─────────────────────────
  function T(key) {
    var s = (KP_I18N[P.lang] && KP_I18N[P.lang][key]) || KP_I18N.en[key] || key;
    for (var i = 1; i < arguments.length; i++) s = s.split('%' + i + '$s').join(arguments[i]);
    return s.split('%%').join('%');
  }
  function rtl() { return P.lang === 'ckb' || P.lang === 'fa'; }
  function num(n) {
    var s = Number(n).toLocaleString('en-US');
    if (P.lang === 'ckb') return s.replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }).replace(/,/g, '٬');
    if (P.lang === 'fa') return s.replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }).replace(/,/g, '٬');
    return s;
  }
  function mb(bytes) { return (bytes / 1048576).toFixed(1) + ' MB'; }
  function isDark() {
    return P.theme === 2 || (P.theme === 0 && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  }
  function dColor(id) { var a = DIALECT_COLORS[isDark() ? 'dark' : 'light']; return id > 0 ? a[(id - 1) % a.length] : 'var(--text2)'; }
  function applyLook() {
    document.documentElement.lang = P.lang;
    document.documentElement.dir = rtl() ? 'rtl' : 'ltr';
    document.documentElement.dataset.theme = P.theme === 1 ? 'light' : P.theme === 2 ? 'dark' : 'auto';
    document.documentElement.style.setProperty('--scale', P.scale);
    document.documentElement.style.setProperty('--lscale', P.latScale);   // Latin text has its own size
    document.title = T('app_name');
  }

  // ───────────────────────── IndexedDB (dictionary file) ─────────────────────────
  function idb() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open('kp', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('files'); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function idbGet(key) {
    return idb().then(function (db) { return new Promise(function (res, rej) {
      var q = db.transaction('files').objectStore('files').get(key);
      q.onsuccess = function () { res(q.result); }; q.onerror = function () { rej(q.error); };
    }); });
  }
  function idbPut(key, val) {
    return idb().then(function (db) { return new Promise(function (res, rej) {
      var tx = db.transaction('files', 'readwrite'); tx.objectStore('files').put(val, key);
      tx.oncomplete = function () { res(); }; tx.onerror = function () { rej(tx.error); };
    }); });
  }

  // ───────────────────────── UI pieces ─────────────────────────
  var ICON = {
    back: '<svg viewBox="0 0 24 24" class="mirror"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>',
    menu: '<svg viewBox="0 0 24 24"><path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z"/></svg>',
    home: '<svg viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>',
    starO: '<svg viewBox="0 0 24 24"><path d="M22 9.24l-7.19-.62L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.63-7.03L22 9.24zM12 15.4l-3.76 2.27 1-4.28-3.32-2.88 4.38-.38L12 6.1l1.71 4.04 4.38.38-3.32 2.88 1 4.28L12 15.4z"/></svg>',
    stats: '<svg viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/></svg>',
    share: '<svg viewBox="0 0 24 24"><path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>',
    search: '<svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>',
    clear: '<svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>',
    iosShare: '<svg viewBox="0 0 24 24" class="inl"><path d="M16 5l-1.42 1.42-1.59-1.59V16h-1.98V4.83L9.42 6.42 8 5l4-4 4 4zm4 5v11c0 1.1-.9 2-2 2H6c-1.11 0-2-.9-2-2V10c0-1.11.89-2 2-2h3v2H6v11h12V10h-3V8h3c1.1 0 2 .89 2 2z"/></svg>',
    today: '<svg viewBox="0 0 24 24"><path d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V9h14v11zM7 11h5v5H7z"/></svg>'
  };

  function titlebar(title, opts) {
    opts = opts || {};
    var nav = opts.menu ? '<button class="tb" data-act="menu" aria-label="' + esc(T('menu')) + '">' + ICON.menu + '</button>'
      : opts.back ? '<button class="tb" data-act="back" aria-label="' + esc(T('back')) + '">' + ICON.back + '</button>'
      : '<span class="tb"></span>';
    var acts = (opts.actions || []).map(function (a) {
      return '<button class="tb" data-act="' + a[0] + '" aria-label="' + esc(T(a[2])) + '">' + ICON[a[1]] + '</button>';
    }).join('');
    var abc = opts.alphabet && store
      ? '<div class="abc" role="group" aria-label="' + esc(T('alphabet_switch')) + '">' +
        '<button data-abc="latin" class="lat' + (store.alphabet === 'latin' ? ' on' : '') + '" lang="ku-Latn" aria-label="' + esc(T('alphabet_latin')) + '">Av</button>' +
        '<button data-abc="kurdish" class="' + (store.alphabet === 'kurdish' ? 'on' : '') + '" lang="ckb" aria-label="' + esc(T('alphabet_kurdish')) + '">ئاو</button></div>'
      : '';
    return '<header class="titlebar">' + nav + '<h1' + (opts.dir ? ' dir="' + opts.dir + '"' : '') + (opts.dir === 'ltr' ? ' class="lat"' : '') + '>' +
      esc(title) + '</h1>' + abc + '<div class="acts">' + acts + '</div></header>';
  }

  var toastTimer;
  function toast(msg) {
    var t = $('#toast') || document.body.appendChild(Object.assign(document.createElement('div'), {id: 'toast'}));
    t.textContent = msg; t.className = 'show';
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.className = ''; }, 2600);
  }

  function sheet(title, items) {           // items: [[label, fn], ...]
    var ov = document.createElement('div');
    ov.className = 'sheet-ov';
    ov.innerHTML = '<div class="sheet"><div class="sheet-title' + (isLatinLine(title, 0) ? ' lat" dir="ltr' : '" dir="rtl') + '">' + esc(title) + '</div>' +
      items.map(function (it, i) { return '<button data-i="' + i + '">' + esc(it[0]) + '</button>'; }).join('') +
      '<button class="cancel">' + esc(T('cancel')) + '</button></div>';
    document.body.appendChild(ov);
    requestAnimationFrame(function () { ov.classList.add('open'); });
    function close() { ov.classList.remove('open'); setTimeout(function () { ov.remove(); }, 200); }
    ov.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (e.target === ov || (b && b.classList.contains('cancel'))) return close();
      if (b && b.dataset.i != null) { close(); items[+b.dataset.i][1](); }
    });
  }

  function alertBox(msg, buttons) {         // buttons: [[label, fn], ...]
    var ov = document.createElement('div');
    ov.className = 'sheet-ov center';
    ov.innerHTML = '<div class="dialog"><p>' + esc(msg).replace(/\n/g, '<br>') + '</p><div class="dlg-btns">' +
      (buttons || [[T('ok'), null]]).map(function (b, i) { return '<button data-i="' + i + '">' + esc(b[0]) + '</button>'; }).join('') + '</div></div>';
    document.body.appendChild(ov);
    requestAnimationFrame(function () { ov.classList.add('open'); });
    ov.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-i]');
      if (!b) return;
      ov.remove();
      var f = (buttons || [])[+b.dataset.i]; if (f && f[1]) f[1]();
    });
  }

  function copyText(s) {
    (navigator.clipboard ? navigator.clipboard.writeText(s) : Promise.reject()).then(function () { toast(T('copied')); }, function () {
      var ta = document.createElement('textarea'); ta.value = s; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast(T('copied')); } catch (e) {} ta.remove();
    });
  }
  function shareText(s) {
    if (navigator.share) navigator.share({text: s}).catch(function () {});
    else copyText(s);
  }
  function shareProverb(s) { shareText(s + '\n\n' + T('share_footer', CFG.website)); }

  function proverbActions(pid, text, cid, entry) {
    var items = [
      [T('copy'), function () { copyText(text); }],
      [T('share'), function () { shareProverb(text); }],
      [T(isFav(pid) ? 'favorite_remove' : 'favorite_add'), function () {
        toast(T(toggleFav(pid) ? 'favorite_added' : 'favorite_removed'));
        if (route.name === 'fav') render();
      }],
      [T('details'), function () { go('#/p/' + pid); }]
    ];
    if (fbOn()) items.push([T('fb_suggest'), function () { openFeedback(pid, text, cid, entry); }]);
    if (cid && route.name !== 'c') items.push([T('open_collection'), function () { go('#/c/' + cid + '/p' + pid); }]);
    sheet(text.length > 60 ? text.slice(0, 57) + '…' : text, items);
  }

  // long press on list rows (touch and mouse)
  function enableLongPress(el, onLong) {
    var timer = null, sx = 0, sy = 0, fired = false;
    el.addEventListener('pointerdown', function (e) {
      fired = false; sx = e.clientX; sy = e.clientY;
      var target = e.target;
      timer = setTimeout(function () { fired = true; onLong(target); }, 550);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { el.addEventListener(ev, function () { clearTimeout(timer); }); });
    el.addEventListener('pointermove', function (e) { if (Math.abs(e.clientX - sx) > 10 || Math.abs(e.clientY - sy) > 10) clearTimeout(timer); });
    el.addEventListener('click', function (e) { if (fired) { e.stopPropagation(); e.preventDefault(); fired = false; } }, true);
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); onLong(e.target); });
  }

  // highlight search words (character-by-character folding keeps positions)
  function fold(s) {
    var o = '';
    for (var i = 0; i < s.length; i++) {
      var c = s[i].toLowerCase();
      if (c.charCodeAt(0) > 127) { var d = c.normalize('NFKD'); if (d.length) c = d[0]; }
      if (c === '\u064A' || c === '\u0649') c = '\u06CC'; else if (c === '\u0643') c = '\u06A9'; else if (c === '\u0131') c = 'i';
      o += c.length === 1 ? c : s[i];
    }
    return o;
  }
  function highlight(text, raw) {
    if (!raw) return esc(text);
    var f = fold(text), words = fold(raw).split(/[\s.,;:!?،؛؟()«»"']+/).filter(Boolean), marks = [];
    words.forEach(function (w) { var i = 0; while ((i = f.indexOf(w, i)) >= 0) { marks.push([i, i + w.length]); i += w.length; } });
    if (!marks.length) return esc(text);
    marks.sort(function (a, b) { return a[0] - b[0]; });
    var out = '', pos = 0;
    marks.forEach(function (m) { if (m[0] < pos) return; out += esc(text.slice(pos, m[0])) + '<mark>' + esc(text.slice(m[0], m[1])) + '</mark>'; pos = m[1]; });
    return out + esc(text.slice(pos));
  }

  // ───────────────────────── state ─────────────────────────
  var store = null, dialectNames = {}, route = {name: 'main'}, searchQuery = '', mainScroll = 0, deferredPrompt = null, dialectCache = {};

  function dname(id) { return dialectNames[id]; }
  function buildDialectNames() {
    dialectNames = {};
    store.dialects().forEach(function (d) {
      dialectNames[d.id] = (rtl() || !d.nameEn) ? (d.nameKu || '#' + d.id) : d.nameEn;
    });
  }

  // ───────────────────────── router ─────────────────────────
  function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
  function parseRoute() {
    var h = location.hash.replace(/^#\/?/, '').split('/');
    switch (h[0]) {
      case 'c': return {name: 'c', id: +h[1], target: h[2] || ''};
      case 'p': return {name: 'p', id: +h[1]};
      case 'fav': return {name: 'fav'};
      case 'stats': return {name: 'stats'};
      case 'settings': return {name: 'settings'};
      case 'about': return {name: 'about'};
      default: return {name: 'main'};
    }
  }
  window.addEventListener('hashchange', function () { if (store) render(); });

  function render() {
    if (route.name === 'main' && $('#list')) mainScroll = $('#list').scrollTop;
    route = parseRoute();
    routeAlphabetHandled();
    closeDrawer();
    ({main: renderMain, c: renderCollection, p: renderProverb, fav: renderFavorites,
      stats: renderStats, settings: renderSettings, about: renderAbout})[route.name]();
  }

  // global clicks for title bar buttons
  /**
   * Switches the proverb alphabet. Everything on screen came from the other set, so it is all rebuilt;
   * an open collection is replaced by the same collection in the new set (or none, with a message).
   */
  function switchAlphabet(a) {
    if (!store || a === store.alphabet) return;
    if (!store.twoSets) { if (a === 'latin') offerTwoAlphabets(); return; }
    var from = store.alphabet;
    setPref('alphabet', a);
    store.setAlphabet(a);
    buildDialectNames();
    dialectCache = {};
    mainScroll = 0;
    if (route.name === 'c') {
      var m = store.matchCollection(route.id, from, a);
      if (!m) toast(T('alphabet_no_match'));
      history.replaceState({kpA: a}, '', m ? '#/c/' + m : '#/');
    } else if (route.name === 'p') {
      history.replaceState({kpA: a}, '', '#/');
    }
    render();
  }

  /** The installed dictionary has only the Kurdish alphabet: offer the dictionary with both alphabets. */
  function offerTwoAlphabets() {
    fetchDbInfo().then(function (info) {
      if (!(info.parts || /mobile2/.test(info.file || ''))) return alertBox(T('alphabet_not_available'));
      alertBox(T('alphabet_need_dict', mb(info.size || 0)), [[T('alphabet_install'), function () {
        app.innerHTML = '<div class="splash"><img src="icons/icon-192.png" alt=""><p>' + esc(T('update_downloading')) +
          '</p><div class="bar" style="width:70%"><div id="ibar"></div></div><p class="sub" id="iprog"></p></div>';
        downloadDb(info, function (d, t) {
          var b = $('#ibar'); if (b) b.style.width = (t ? Math.round(d * 100 / t) : 50) + '%';
          var pr = $('#iprog'); if (pr) pr.textContent = T('setup_progress', mb(d), mb(t));
        }).then(function (bytes) {
          setPref('alphabet', 'latin');
          return openStore(bytes);
        }).then(function () {
          history.replaceState({kpA: store.alphabet}, '', '#/');
          render(); toast(T('update_db_done'));
        }, function () { render(); alertBox(T('network_error')); });
      }], [T('cancel'), null]]);
    }, function () { alertBox(T('network_error')); });
  }

  /** Pages remembered in the browser history from the other alphabet: map them, never reuse their numbers. */
  function routeAlphabetHandled() {
    if (!store || !store.twoSets) return false;
    var was = history.state && history.state.kpA;
    if (was && was !== store.alphabet && (route.name === 'c' || route.name === 'p')) {
      var m = route.name === 'c' ? store.matchCollection(route.id, was, store.alphabet) : 0;
      if (route.name === 'c' && !m) toast(T('alphabet_no_match'));
      history.replaceState({kpA: store.alphabet}, '', m ? '#/c/' + m : '#/');
      route = parseRoute();
      return false;
    }
    if (!was || was !== store.alphabet) history.replaceState({kpA: store.alphabet}, '');
    return false;
  }

  document.addEventListener('click', function (e) {
    var ab = e.target.closest('[data-abc]');
    if (ab) { switchAlphabet(ab.dataset.abc); return; }
    var b = e.target.closest('[data-act]');
    if (!b) return;
    var a = b.dataset.act;
    if (a === 'back') { if (history.length > 1) history.back(); else go('#/'); }
    else if (a === 'home') go('#/');
    else if (a === 'menu') openDrawer();
    else if (a === 'fav') go('#/fav');
    else if (a === 'stats') go('#/stats');
  });

  // ───────────────────────── first-run screens ─────────────────────────
  function langChips(onChange) {
    return '<div class="chips center">' + LANGS.map(function (l) {
      return '<button class="chip' + (l === P.lang ? ' on' : '') + '" data-lang="' + l + '">' + esc(LANG_NAMES[l]) + '</button>';
    }).join('') + '</div>';
  }
  function bindLangChips(root, rerender) {
    root.querySelectorAll('[data-lang]').forEach(function (b) {
      b.addEventListener('click', function () { setPref('lang', b.dataset.lang); applyLook(); rerender(); });
    });
  }

  /** Opens the "Add to Home Screen" guide; "continue in the browser" returns to the dictionary. */
  function showInstallGuide() { screenInstall(function () { render(); }); }

  /** Green bar on the main screen while the dictionary runs in Safari instead of as a Home Screen app. */
  function installBanner() {
    if (!isIOS || isStandalone) return '';
    try { if (sessionStorage.getItem('kp_hideBanner')) return ''; } catch (e) {}
    return '<div id="ibanner" style="display:flex;align-items:center;gap:8px;margin:8px 12px 0;padding:8px 10px;border-radius:12px;' +
      'background:var(--daily);color:var(--daily-text);font-size:13px"><span style="flex:1">📲 ' + esc(T('install_banner')) + '</span>' +
      '<button id="ibtn" style="background:var(--primary);color:#fff;border-radius:16px;padding:6px 12px;font-weight:700;white-space:nowrap">' +
      esc(T('install_btn')) + '</button><button id="ix" aria-label="' + esc(T('cancel')) + '" style="padding:4px 6px;font-size:18px;line-height:1">×</button></div>';
  }

  function screenInstall(onSkip) {
    var link = location.href.split('#')[0];
    app.innerHTML = titlebar(T('install_title')) +
      '<main class="page narrow"><img class="logo" src="icons/icon-192.png" alt="">' +
      '<h2 class="center">' + esc(T('brand_title')) + '</h2>' + langChips() +
      '<p class="lead">' + esc(T('install_intro')) + '</p>' +
      (isInApp || !isIOSSafari && isIOS
        ? '<div class="card warn"><p>' + esc(T('install_inapp')) + '</p><div class="linkbox" dir="ltr">' + esc(link) + '</div>' +
          '<button class="btn" id="copyLink">' + esc(T('copy_link')) + '</button></div>'
        : '<ol class="steps"><li>' + T('install_step1', ICON.iosShare) + '</li><li>' + esc(T('install_step2')) + '</li><li>' + esc(T('install_step3')) + '</li></ol>') +
      '<button class="linkbtn" id="skip">' + esc(T('install_browser')) + '</button></main>' +
      (isIOSSafari ? '<div class="arrow ' + (/iPad/.test(ua) || (navigator.maxTouchPoints > 1 && !/iPhone/.test(ua)) ? 'top' : 'bottom') + '">' + ICON.iosShare + '</div>' : '');
    bindLangChips(app, function () { screenInstall(onSkip); });
    var cl = $('#copyLink'); if (cl) cl.onclick = function () { copyText(link); toast(T('link_copied')); };
    $('#skip').onclick = function () { lsSet('skipInstall', true); onSkip(); };
  }

  function registered() { var r = ls('reg', null); return !!(r && r.token); }
  function deviceId() {
    var d = ls('device', null);
    if (!d) { d = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()).replace(/-/g, '').slice(0, 32); lsSet('device', d); }
    return d;
  }
  function server(body) {
    body.device_id = deviceId();
    body.platform = isIOS ? 'ios' : isAndroid ? 'android-web' : 'web';
    body.device_model = isIOS ? (/iPad/.test(ua) ? 'iPad' : 'iPhone') : (navigator.platform || 'browser');
    body.android = '';
    body.app_version = 'web-' + CFG.version;
    body.lang = P.lang;
    return fetch(CFG.registrationUrl, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify(body)})
      .then(function (r) { return r.text(); })
      .then(function (t) {
        var j; try { j = JSON.parse(t); } catch (e) { throw new Error('network'); }
        if (!j.ok) { var er = new Error(j.error || 'server_error'); er.server = true; throw er; }
        return j;
      });
  }

  /** Codes typed on Kurdish / Persian / Arabic keyboards (٠-٩, ۰-۹) → 0-9; everything else removed. */
  function normCode(c) {
    return String(c || '').replace(/[\u0660-\u0669]/g, function (d) { return d.charCodeAt(0) - 0x0660; })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return d.charCodeAt(0) - 0x06F0; }).replace(/\D/g, '');
  }

  function screenRegister(done) {
    var step = TG_ON ? 3 : 1, resendAt = 0, timer, tgToken = null, tgAt = 0, tgTimer = null, tgBusy = false;   // Telegram first
    function describe(e) {
      if (!e.server) return T('network_error');
      return {bad_code: T('register_invalid_code'), expired: T('register_invalid_code'), invalid_email: T('register_invalid_email'),
              rate_limited: T('register_rate_limited')}[e.message] || T('register_error', e.message);
    }
    function draw() {
      var name = ($('#rName') || {}).value || '', email = ($('#rEmail') || {}).value || '';
      app.innerHTML = titlebar(T('register_title')) +
        '<main class="page narrow"><img class="logo" src="icons/icon-192.png" alt="">' +
        '<h2 class="center">' + esc(T('brand_title')) + '</h2><p class="center sub">' + esc(T('brand_subtitle')) + '</p>' +
        langChips() + '<p>' + esc(T('register_body')) + '</p>' +
        '<div id="s1"' + (step === 1 ? '' : ' hidden') + '>' +
        '<label class="field"><span>' + esc(T('register_name')) + '</span><input id="rName" autocomplete="name" value="' + esc(name) + '"></label>' +
        '<label class="field"><span>' + esc(T('register_email')) + '</span><input id="rEmail" type="email" dir="ltr" autocomplete="email" value="' + esc(email) + '"></label>' +
        '<button class="btn" id="send">' + esc(T('register_send_code')) + '</button>' +
        (TG_ON ? '<p class="center sub">' + esc(T('register_or')) + '</p><button class="btn tg" id="tgBtn">' + esc(T('register_telegram')) + '</button>' : '') + '</div>' +
        '<div id="s3"' + (step === 3 ? '' : ' hidden') + '><p class="pre">' + esc(T('register_tg_wait', '@' + CFG.telegramBot)) + '</p>' +
        '<button class="btn tg" id="tgOpen">' + esc(T('register_tg_open_again')) + '</button>' +
        '<label class="field"><span>' + esc(T('register_code')) + '</span><input id="tgCode" inputmode="numeric" maxlength="6" class="code" dir="ltr"></label>' +
        '<button class="btn" id="tgVerify">' + esc(T('register_verify')) + '</button>' +
        '<div class="row2"><button class="linkbtn" id="tgBack">' + esc(T('register_use_email')) + '</button></div></div>' +
        '<div id="s2"' + (step === 2 ? '' : ' hidden') + '><p>' + esc(T('register_code_sent', email)) + '</p>' +
        '<label class="field"><span>' + esc(T('register_code')) + '</span><input id="rCode" inputmode="numeric" maxlength="6" class="code" dir="ltr"></label>' +
        '<button class="btn" id="verify">' + esc(T('register_verify')) + '</button>' +
        '<div class="row2"><button class="linkbtn" id="resend"></button><button class="linkbtn" id="change">' + esc(T('register_change_email')) + '</button></div></div>' +
        '<div class="spinner" id="busy" hidden></div><p class="error" id="err" hidden></p>' +
        '<button class="linkbtn" id="privacy">' + esc(T('privacy')) + '</button></main>';
      bindLangChips(app, draw);
      $('#privacy').onclick = function () { window.open(CFG.website + 'privacy', '_blank'); };
      $('#send').onclick = send; $('#verify').onclick = verify; $('#resend').onclick = send;
      $('#change').onclick = function () { step = 1; draw(); };
      if (TG_ON) {
        $('#tgBtn').onclick = function () { step = 3; draw(); tgOpen(); };
        $('#tgOpen').onclick = tgOpen; $('#tgVerify').onclick = tgVerify;
        $('#tgBack').onclick = function () { tgStop(); tgToken = null; step = 1; draw(); };
      }
      tick();
    }
    // One tap: t.me/<bot>?start=kp<token> shows "Start" (also in a chat used before). After Start the
    // desktop script links the token to the user; this page checks every few seconds and finishes by itself.
    // Fallback: the bot also sends a 6-digit code that can be typed in.
    function tgOpen() {
      if (!tgToken || Date.now() - tgAt > 15 * 60000) {
        var r = new Uint8Array(8); crypto.getRandomValues(r);
        tgToken = Array.from(r).map(function (x) { return x.toString(16).padStart(2, '0'); }).join('');
        tgAt = Date.now();
      }
      window.open('https://t.me/' + CFG.telegramBot + '?start=kp' + tgToken, '_blank');
      tgStop(); tgTimer = setInterval(tgCheck, 3000);
    }
    function tgStop() { clearInterval(tgTimer); tgTimer = null; }
    function tgPost(body) {
      body.machine_id = deviceId(); body.version = 'web-' + CFG.version; body.lang = P.lang;
      body.hostname = isIOS ? (/iPad/.test(ua) ? 'iPad' : 'iPhone') : (navigator.platform || 'browser');
      body.platform = isIOS ? 'ios' : 'web';
      return fetch(CFG.telegramServer, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify(body)})
        .then(function (r) { return r.text(); })
        .then(function (t) { try { return JSON.parse(t); } catch (e) { throw {server: false}; } });
    }
    function tgApproved(j) {
      tgStop();
      lsSet('reg', {name: j.name || 'Telegram', email: j.email, token: 'tg', at: Date.now()});
      toast(T('register_done')); done();
    }
    function tgCheck() {
      if (step !== 3 || !tgToken || tgBusy || document.visibilityState !== 'visible') return;
      if (Date.now() - tgAt > 15 * 60000) return tgStop();          // the code field still works
      tgBusy = true;
      tgPost({action: 'telegram_status', token: tgToken}).then(function (j) {
        tgBusy = false;
        if (j.status === 'approved' && String(j.email || '').indexOf('tg:') === 0) return tgApproved(j);
        if (j.status === 'revoked' || j.status === 'limit_reached') { tgStop(); err(T('register_error', j.status + (j.message ? ': ' + j.message : ''))); }
      }, function () { tgBusy = false; });                          // no network: try again next time
    }
    document.addEventListener('visibilitychange', function () { if (step === 3 && tgTimer) tgCheck(); });
    // Same as the desktop program: the bot sends a 6-digit code; the desktop script checks it.
    function tgVerify() {
      var code = normCode($('#tgCode').value);
      if (!/^\d{6}$/.test(code)) return err(T('register_invalid_code'));
      busy(true);
      tgPost({action: 'telegram_verify', code: code})
        .then(function (j) {
          if (j.status === 'approved' && String(j.email || '').indexOf('tg:') === 0) return tgApproved(j);
          busy(false);
          if (j.status === 'wrong_code' || j.status === 'code_expired') return err(T('register_invalid_code'));
          err(T('register_error', (j.status || 'server_error') + (j.message ? ': ' + j.message : '')));
        })
        .catch(function () { busy(false); err(T('network_error')); });
    }

    function tick() {
      var b = $('#resend'); if (!b) return;
      var left = Math.ceil((resendAt - Date.now()) / 1000);
      if (left > 0) { b.disabled = true; b.textContent = T('register_resend_wait', num(left)); clearTimeout(timer); timer = setTimeout(tick, 1000); }
      else { b.disabled = false; b.textContent = T('register_resend'); }
    }
    function busy(on) { $('#busy').hidden = !on; app.querySelectorAll('.btn').forEach(function (b) { b.disabled = on; }); if (on) $('#err').hidden = true; }
    function err(m) { var e = $('#err'); e.textContent = m; e.hidden = false; }
    function send() {
      var name = $('#rName').value.trim(), email = $('#rEmail').value.trim();
      if (name.length < 2) return err(T('register_invalid_name'));
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) return err(T('register_invalid_email'));
      busy(true);
      server({action: 'request_code', name: name, email: email.toLowerCase()}).then(function () {
        busy(false); step = 2; resendAt = Date.now() + 60000; draw(); $('#rCode').focus();
      }, function (e) { busy(false); err(describe(e)); });
    }
    function verify() {
      var code = normCode($('#rCode').value), name = $('#rName').value.trim(), email = $('#rEmail').value.trim().toLowerCase();
      if (!/^\d{6}$/.test(code)) return err(T('register_invalid_code'));
      busy(true);
      server({action: 'verify', name: name, email: email, code: code}).then(function (j) {
        lsSet('reg', {name: name, email: email, token: j.token, at: Date.now()});
        toast(T('register_done')); done();
      }, function (e) { busy(false); err(describe(e)); });
    }
    draw();
  }

  function fetchDbInfo() {
    // A two-alphabet dictionary is published as data/db2.json (+ its own file); older code only knows db.json.
    function get(u) {
      return fetch(u + '?t=' + Math.floor(Date.now() / 60000), {cache: 'no-store'})
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
    }
    return get('data/db2.json').catch(function () { return get(CFG.dbInfo); });
  }

  /** Downloads data/<file>, checks it, stores it. Progress callback gets (done, total). */
  function downloadDb(info, onProgress) {
    var files = info.parts && info.parts.length ? info.parts : [info.file];
    var total = info.size || 0, done = 0, chunks = [];
    function one(i) {
      if (i >= files.length) return Promise.resolve();
      return fetch('data/' + files[i] + '?v=' + encodeURIComponent(info.version), {cache: 'no-store'}).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        if (!total) total = +r.headers.get('Content-Length') || 0;
        var reader = r.body.getReader();
        function pump() {
          return reader.read().then(function (x) {
            if (x.done) return;
            chunks.push(x.value); done += x.value.length; onProgress(done, total); return pump();
          });
        }
        return pump();
      }).then(function () { return one(i + 1); });
    }
    return one(0).then(function () { return new Blob(chunks).arrayBuffer(); }).then(function (buf) {
      return crypto.subtle.digest('SHA-256', buf).then(function (h) {
        var hex = Array.from(new Uint8Array(h)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
        if (info.sha256 && hex !== info.sha256) throw new Error('checksum');
        return KPCore.openKpdb(buf, DBK);      // proves the key and the file before storing
      }).then(function (bytes) {
        return idbPut('db', buf).then(function () { return idbPut('dbmeta', {version: info.version, size: info.size}); })
          .then(function () { return bytes; });
      });
    });
  }

  function screenSetup(done) {
    app.innerHTML = titlebar(T('app_name')) +
      '<main class="page narrow center"><img class="logo big" src="icons/icon-192.png" alt="">' +
      '<h2>' + esc(T('setup_title')) + '</h2><p id="msg" class="lead">' + esc(T('loading')) + '</p>' +
      '<div class="bar" id="bar" hidden><div></div></div><p id="prog" class="sub"></p>' +
      '<button class="btn" id="start" disabled>' + esc(T('setup_start')) + '</button></main>';
    var info = null;
    function fail(m) { $('#bar').hidden = true; $('#prog').textContent = m; var b = $('#start'); b.disabled = false; b.textContent = T('retry'); }
    function load() {
      $('#start').disabled = true;
      fetchDbInfo().then(function (i) {
        info = i; $('#msg').textContent = T('web_setup_msg', mb(i.size));
        var b = $('#start'); b.textContent = T('setup_start'); b.disabled = false;
      }, function () { fail(T('setup_failed')); });
    }
    $('#start').onclick = function () {
      if (!info) return load();
      $('#start').disabled = true; $('#bar').hidden = false;
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
      downloadDb(info, function (d, t) {
        $('#bar div').style.width = (t ? Math.round(d * 100 / t) : 50) + '%';
        $('#prog').textContent = T('setup_progress', mb(d), mb(t));
      }).then(function (bytes) { $('#prog').textContent = T('setup_preparing'); done(bytes); }, function (e) {
        fail(e.message === 'checksum' || e.message === 'bad_file' ? T('checksum_error') : T('setup_failed'));
      });
    };
    load();
  }

  // ───────────────────────── open the dictionary ─────────────────────────
  var SQLp = null;
  function sql() { return SQLp || (SQLp = initSqlJs({locateFile: function (f) { return 'lib/' + f; }})); }

  function openStore(bytes) {
    return sql().then(function (SQL) {
      store = new KPCore.Store(SQL, bytes);
      if (store.twoSets) store.setAlphabet(P.alphabet);
      dialectCache = {};
      store.collections();
      buildDialectNames();
    });
  }

  function loadStored() {
    return idbGet('db').then(function (buf) { if (!buf) return null; return KPCore.openKpdb(buf, DBK); });
  }

  /** Background check: new dictionary on the website → download and switch silently. */
  function backgroundDbUpdate(manual) {
    return Promise.all([fetchDbInfo(), idbGet('dbmeta')]).then(function (r) {
      var info = r[0], cur = r[1] || {};
      if (String(info.version) <= String(cur.version || '')) { if (manual) alertBox(T('update_none')); return; }
      if (manual) toast(T('update_downloading'));
      return downloadDb(info, function () {}).then(function (bytes) {
        return openStore(bytes).then(function () { toast(T('update_db_done')); render(); });
      });
    }).catch(function () { if (manual) alertBox(T('network_error')); });
  }

  // ───────────────────────── drawer ─────────────────────────
  function openDrawer() {
    var d = document.createElement('div');
    d.className = 'drawer-ov';
    d.innerHTML = '<nav class="drawer"><div class="dhead"><img src="icons/icon-192.png" alt=""><b>' + esc(T('brand_title')) + '</b><small>' +
      esc(T('version_short', CFG.version)) + '</small></div>' +
      [['fav', 'favorites'], ['random', 'random_proverb'], ['stats', 'statistics'], ['-'],
       ['sort0', 'sort_alpha', P.sort === 0], ['sort1', 'sort_size', P.sort === 1], ['-'],
       ['settings', 'settings'], ['updates', 'check_updates'], ['about', 'about'], ['-'],
       ['website', 'website'], ['shareapp', 'share_app'], ['contact', 'contact']].concat(
        (deferredPrompt || (isIOS && !isStandalone)) ? [['install', 'install_btn']] : []).map(function (it) {
        return it[0] === '-' ? '<hr>' : '<button data-d="' + it[0] + '"' + (it[2] ? ' class="on"' : '') + '>' + esc(T(it[1])) + '</button>';
      }).join('') + '</nav>';
    document.body.appendChild(d);
    requestAnimationFrame(function () { d.classList.add('open'); });
    d.addEventListener('click', function (e) {
      var b = e.target.closest('[data-d]');
      if (e.target === d) return closeDrawer();
      if (!b) return;
      var a = b.dataset.d; closeDrawer();
      if (a === 'fav') go('#/fav');
      else if (a === 'stats') go('#/stats');
      else if (a === 'random') { var c = store.collections(); go('#/c/' + c[Math.floor(Math.random() * c.length)].id); }
      else if (a === 'sort0' || a === 'sort1') { setPref('sort', a === 'sort1' ? 1 : 0); mainScroll = 0; render(); }
      else if (a === 'settings') go('#/settings');
      else if (a === 'updates') { checkAppUpdate(); backgroundDbUpdate(true); }
      else if (a === 'about') go('#/about');
      else if (a === 'website') window.open(CFG.website, '_blank');
      else if (a === 'shareapp') shareText(T('share_app_text', location.href.split('#')[0]));
      else if (a === 'contact') location.href = 'mailto:' + CFG.email + '?subject=' + encodeURIComponent(T('app_name') + ' (web ' + CFG.version + ')');
      else if (a === 'install') {
        if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt = null; }
        else showInstallGuide();
      }
    });
  }
  function closeDrawer() { var d = $('.drawer-ov'); if (d) { d.classList.remove('open'); setTimeout(function () { d.remove(); }, 200); } }

  // ───────────────────────── main screen ─────────────────────────
  function daily() {
    var all = store.collections(), d = new Date(), seed = d.getFullYear() * 1000 + Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
    for (var i = 0; i < 25; i++) {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      var c = all[seed % all.length];
      if (c.text.length >= 12 && c.text.length <= 160) return c;
    }
    return all[seed % all.length];
  }

  function todayKey() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

  function counts(c) {
    var s = T('count_proverbs', num(c.proverbs));
    if (c.synonyms) s += '  ·  ' + T('count_synonyms', num(c.synonyms));
    if (c.references) s += '  ·  ' + T('count_references', num(c.references));
    return s;
  }
  // Each line takes its direction and font from its own script, not from the mode:
  // dialects 7–9 (Leki/Lori, Persian, Turkish) stay right-to-left; 1–6 follow the alphabet; and a line with
  // more Latin than Kurdish-alphabet letters is always left-to-right (and the reverse).
  var RE_LAT = /[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]/g, RE_KU = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/g;
  function isLatinLine(text, did) {
    var t = String(text || ''), lat = (t.match(RE_LAT) || []).length, ku = (t.match(RE_KU) || []).length;
    if (lat > ku) return true;
    if (ku > lat) return false;
    return !(did >= 7 && did <= 9) && !!store && store.alphabet === 'latin';
  }
  /** class + dir for a proverb line: ptA(text, dialect, 'big') → class="pt big lat" dir="ltr" */
  function ptA(text, did, extra) {
    var lat = isLatinLine(text, did);
    return 'class="pt' + (extra ? ' ' + extra : '') + (lat ? ' lat' : '') + '" dir="' + (lat ? 'ltr' : 'rtl') + '"';
  }
  /** dir for short texts such as collection titles and dialect names */
  function dirA(text, did) { return isLatinLine(text, did) ? 'ltr' : 'rtl'; }
  function whereA(cid) { var c = store.collection(cid); return c ? (isLatinLine(c.text, c.dialect) ? 'ltr" class="where lat' : 'rtl" class="where') : 'auto" class="where'; }

  function rowHtml(c) {
    var n = P.showDialect && dname(c.dialect);
    return '<div class="row" data-cid="' + c.id + '" data-l="' + esc(c.letter) + '"><div ' + ptA(c.text, c.dialect) +
      (P.colorDialect ? ' style="color:' + dColor(c.dialect) + '"' : '') + '>' + esc(c.text) + '</div>' +
      '<div class="meta">' + (n ? '<b style="color:' + dColor(c.dialect) + '">' + esc(n) + '</b>' : '') + '<span>' + esc(counts(c)) + '</span></div></div>';
  }

  function renderMain() {
    var chips = '<button class="chip' + (P.dialect === 0 ? ' on' : '') + '" data-dl="0">' + esc(T('all_dialects')) + '</button>' +
      store.dialects().map(function (d) {
        return '<button class="chip' + (P.dialect === d.id ? ' on' : '') + '" data-dl="' + d.id + '" style="--c:' + dColor(d.id) + '">' + esc(dname(d.id)) + '</button>';
      }).join('');
    app.innerHTML = titlebar(T('app_name'), {menu: true, alphabet: true, actions: [['fav', 'star', 'favorites'], ['stats', 'stats', 'statistics']]}) +
      installBanner() +
      '<div class="searchbox">' + ICON.search + '<input id="q" type="search" enterkeyhint="search" placeholder="' + esc(T('search_hint')) + '" value="' + esc(searchQuery) + '">' +
      '<button id="qx" class="qx' + (P.exact ? ' on' : '') + '" aria-pressed="' + P.exact + '" title="' + esc(T('search_exact_long')) + '">' + esc(T('search_exact')) + '</button>' +
      '<button id="qc" aria-label="' + esc(T('clear')) + '"' + (searchQuery ? '' : ' hidden') + '>' + ICON.clear + '</button></div>' +
      '<div class="chips scroll" id="chips">' + chips + '</div>' +
      '<div class="listwrap"><div id="list" class="list"></div><div id="index" class="index" hidden></div><div id="bubble" class="bubble" hidden></div>' +
      '<div id="empty" class="empty" hidden></div></div>';

    if ($('#ibtn')) {
      $('#ibtn').onclick = showInstallGuide;
      $('#ix').onclick = function () { try { sessionStorage.setItem('kp_hideBanner', '1'); } catch (e) {} $('#ibanner').remove(); };
    }
    var q = $('#q'), timer;
    q.addEventListener('input', function () {
      searchQuery = q.value; $('#qc').hidden = !q.value;
      clearTimeout(timer); timer = setTimeout(runSearch, 250);
    });
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { q.blur(); runSearch(); } });
    $('#qx').onclick = function () {
      setPref('exact', !P.exact);
      this.classList.toggle('on', P.exact); this.setAttribute('aria-pressed', P.exact);
      if (searchQuery.trim()) runSearch();
    };
    $('#qc').onclick = function () { q.value = ''; searchQuery = ''; $('#qc').hidden = true; showCollections(); };
    $('#chips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-dl]'); if (!b) return;
      setPref('dialect', +b.dataset.dl);
      $('#chips').querySelectorAll('.chip').forEach(function (x) { x.classList.toggle('on', x === b); });
      mainScroll = 0;
      if (searchQuery.trim()) runSearch(); else showCollections();
    });
    var list = $('#list');
    list.addEventListener('click', function (e) {
      var dh = e.target.closest('[data-dhide]');
      if (dh) {
        e.stopPropagation();
        return sheet(T('proverb_of_day'), [
          [T('daily_hide_today'), function () { lsSet('dailyHiddenOn', todayKey()); mainScroll = 0; showCollections(); }],
          [T('daily_hide_always'), function () { setPref('daily', false); mainScroll = 0; showCollections(); toast(T('daily_off_hint')); }]
        ]);
      }
      var r = e.target.closest('[data-cid]'), h = e.target.closest('[data-pid]'), s = e.target.closest('[data-share]');
      if (s) { e.stopPropagation(); return shareProverb(store.collection(+s.dataset.share).text); }
      if (h) go('#/c/' + (h.dataset.hcid || 0) + '/p' + h.dataset.pid);
      else if (r) go('#/c/' + r.dataset.cid);
    });
    enableLongPress(list, function (t) {
      var h = t.closest('[data-pid]'), r = t.closest('[data-cid]');
      if (h) proverbActions(+h.dataset.pid, h.dataset.text || h.textContent, +h.dataset.hcid);
      else if (r) { var c = store.collection(+r.dataset.cid); proverbActions(c.repId, c.text, c.id); }
    });
    list.addEventListener('scroll', function () { if (document.activeElement === q) q.blur(); }, {passive: true});
    if (searchQuery.trim()) runSearch(); else showCollections();
  }

  // Virtualised list: items are grouped in blocks; only blocks near the screen hold real rows.
  var observer = null;
  function virtualList(list, items, htmlOf) {
    if (observer) observer.disconnect();
    list.innerHTML = '';
    var BLOCK = 60, blocks = [], est = function (it) { return it.t === 'h' ? 44 : it.t === 'd' ? 170 : 74 * P.scale; };
    for (var i = 0; i < items.length; i += BLOCK) {
      var el = document.createElement('div'), part = items.slice(i, i + BLOCK);
      el.className = 'blk'; el.style.height = part.reduce(function (s, it) { return s + est(it); }, 0) + 'px';
      el._items = part; el._start = i; blocks.push(el); list.appendChild(el);
    }
    function fill(el) {
      if (el._filled) return;
      var before = el.getBoundingClientRect().top < list.getBoundingClientRect().top, oldH = el.offsetHeight;
      el.innerHTML = el._items.map(htmlOf).join(''); el.style.height = ''; el._filled = true;
      if (before) list.scrollTop += el.offsetHeight - oldH;      // keep the visible rows still
    }
    function empty(el) {
      if (!el._filled) return;
      el.style.height = el.offsetHeight + 'px'; el.innerHTML = ''; el._filled = false;
    }
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) fill(en.target); else empty(en.target); });
    }, {root: list, rootMargin: '1500px 0px'});
    blocks.forEach(function (b) { observer.observe(b); });
    return {
      scrollToItem: function (idx) {
        var b = blocks[Math.floor(idx / BLOCK)]; if (!b) return;
        fill(b);
        var child = b.children[idx - b._start];
        if (child) list.scrollTop = list.scrollTop + child.getBoundingClientRect().top - list.getBoundingClientRect().top;
      }
    };
  }

  function showCollections() {
    var list = $('#list'), idxBar = $('#index'), empty = $('#empty');
    // "All dialects" → collections; one dialect → that dialect's own proverbs
    var dmode = P.dialect > 0;
    var all = dmode ? (dialectCache[P.dialect] || (dialectCache[P.dialect] = store.proverbsOfDialect(P.dialect))) : store.collections();
    var items = [], letters = [], letterPos = {};
    if (P.daily && !dmode && P.sort === 0 && ls('dailyHiddenOn', '') !== todayKey()) items.push({t: 'd', c: daily()});
    if (P.sort === 1 && !dmode) {
      all.slice().sort(function (a, b) { return b.proverbs - a.proverbs; }).forEach(function (c) { items.push({t: 'r', c: c}); });
    } else {
      for (var i = 0; i < all.length;) {
        var l = all[i].letter, j = i;
        while (j < all.length && all[j].letter === l) j++;
        if (!(l in letterPos)) { letterPos[l] = items.length; letters.push(l); }
        items.push({t: 'h', l: l, n: j - i});
        for (var k = i; k < j; k++) items.push({t: dmode ? 'p' : 'r', c: all[k]});
        i = j;
      }
    }
    empty.hidden = all.length > 0; empty.textContent = T('no_collections');
    var vl = virtualList(list, items, function (it) {
      if (it.t === 'h') return '<div class="lhead" data-l="' + esc(it.l) + '"><b>' + esc(it.l) + '</b><span>' + num(it.n) + '</span></div>';
      if (it.t === 'd') return '<div class="daily" data-cid="' + it.c.id + '"><div class="dt">' + ICON.today + '<b>' + esc(T('proverb_of_day')) +
        '</b><button data-share="' + it.c.id + '" aria-label="' + esc(T('share')) + '">' + ICON.share + '</button>' +
        '<button data-dhide="1" aria-label="' + esc(T('daily_hide_always')) + '">' + ICON.clear + '</button></div><div ' + ptA(it.c.text, it.c.dialect, 'big') + '>' +
        esc(it.c.text) + '</div><div class="meta"><span>' + esc(counts(it.c)) + '</span></div></div>';
      if (it.t === 'p') return '<div class="row" data-pid="' + it.c.proverbId + '" data-hcid="' + it.c.collectionId + '" data-l="' + esc(it.c.letter) +
        '" data-text="' + esc(it.c.text) + '"><div ' + ptA(it.c.text, it.c.dialect) + (P.colorDialect ? ' style="color:' + dColor(it.c.dialect) + '"' : '') + '>' + esc(it.c.text) +
        '</div>' + (it.c.title !== it.c.text ? '<div class="meta"><span dir="' + whereA(it.c.collectionId) + '">↲ ' + esc(it.c.title) + '</span></div>' : '') + '</div>';
      return rowHtml(it.c);
    });
    list.scrollTop = mainScroll;
    // index bar
    if (letters.length > 1) {
      idxBar.hidden = false;
      idxBar.innerHTML = letters.map(function (l) { return '<span>' + esc(l) + '</span>'; }).join('');
      var bubble = $('#bubble'), active = -1, hideT;
      function pick(y) {
        var r = idxBar.getBoundingClientRect(), i = Math.max(0, Math.min(letters.length - 1, Math.floor((y - r.top) / r.height * letters.length)));
        if (i !== active) { setActive(i); vl.scrollToItem(letterPos[letters[i]]); if (navigator.vibrate) navigator.vibrate(5); }
        bubble.textContent = letters[i]; bubble.hidden = false; clearTimeout(hideT);
      }
      function setActive(i) {
        if (active >= 0 && idxBar.children[active]) idxBar.children[active].classList.remove('on');
        active = i; if (idxBar.children[i]) idxBar.children[i].classList.add('on');
      }
      function end() { hideT = setTimeout(function () { bubble.hidden = true; }, 350); }
      idxBar.addEventListener('pointerdown', function (e) { idxBar.setPointerCapture(e.pointerId); pick(e.clientY); e.preventDefault(); });
      idxBar.addEventListener('pointermove', function (e) { if (e.buttons || e.pointerType === 'touch') pick(e.clientY); });
      idxBar.addEventListener('pointerup', end); idxBar.addEventListener('pointercancel', end);
      var raf = 0;
      list.onscroll = function () {
        if (raf) return;
        raf = requestAnimationFrame(function () {
          raf = 0;
          var lr = list.getBoundingClientRect(), el = document.elementFromPoint(lr.left + lr.width / 2, lr.top + 4);
          var hit = el && el.closest('[data-l]');
          if (hit) { var i = letters.indexOf(hit.dataset.l); if (i >= 0 && i !== active) setActive(i); }
        });
      };
      setActive(0);
    } else { idxBar.hidden = true; list.onscroll = null; }
  }

  function runSearch() {
    var raw = searchQuery.trim(), list = $('#list'), empty = $('#empty');
    if (!raw) return showCollections();
    $('#index').hidden = true; list.onscroll = null;
    list.innerHTML = '<div class="spinner"></div>';
    setTimeout(function () {             // let the spinner appear before a slow "similar" search
      if (raw !== searchQuery.trim()) return;
      var r = store.search(raw, P.dialect, P.exact);
      if (raw !== searchQuery.trim()) return;
      if (observer) observer.disconnect();
      if (!r.hits.length) { list.innerHTML = ''; empty.hidden = false; empty.textContent = T('no_results', raw); return; }
      empty.hidden = true;
      var head = r.mode === 'similar' ? T('results_similar', num(r.hits.length)) : T('results_count', num(r.hits.length));
      list.innerHTML = '<div class="rhead">' + esc(head) + '</div>' + r.hits.map(function (h) { return hitHtml(h, raw); }).join('');
      list.scrollTop = 0;
    }, 20);
  }

  function hitHtml(h, raw) {
    var n = P.showDialect && dname(h.dialect), where = h.collectionId ? store.title(h.collectionId) : '';
    return '<div class="row" data-pid="' + h.proverbId + '" data-hcid="' + h.collectionId + '" data-text="' + esc(h.text) + '"><div ' + ptA(h.text, h.dialect) +
      (P.colorDialect ? ' style="color:' + dColor(h.dialect) + '"' : '') + '>' + highlight(h.text, raw) + '</div><div class="meta">' +
      (n ? '<b style="color:' + dColor(h.dialect) + '">' + esc(n) + '</b>' : '') +
      (where && where !== h.text ? '<span dir="' + whereA(h.collectionId) + '">↲ ' + esc(where) + '</span>' : '') + '</div></div>';
  }

  // ───────────────────────── collection ─────────────────────────
  function renderCollection() {
    var c = store.collection(route.id);
    if (!c) return go('#/');
    var ents = store.entries(c.id), dset = [];
    ents.forEach(function (e) { var n = dname(e.dialect); if (n && dset.indexOf(n) < 0) dset.push(n); });
    app.innerHTML = titlebar(c.text, {back: true, dir: dirA(c.text, c.dialect), actions: [['cshare', 'share', 'share'], ['home', 'home', 'home']]}) +
      '<div class="summary">' + esc(T('collection_summary', num(ents.length))) + (dset.length ? '  ·  ' + esc(dset.join(rtl() ? '، ' : ', ')) : '') + '</div>' +
      '<div id="list" class="list entries">' + ents.map(entryHtml).join('') + '</div>';
    var list = $('#list');
    list.addEventListener('click', function (e) {
      var r = e.target.closest('[data-eid]'); if (!r) return;
      var en = ents[+r.dataset.i];
      if (en.ref) followRef(en); else go('#/p/' + en.proverbId);
    });
    enableLongPress(list, function (t) {
      var r = t.closest('[data-eid]'); if (!r) return;
      var en = ents[+r.dataset.i]; en.collectionId = c.id; proverbActions(en.proverbId, en.text, c.id, en);
    });
    $('[data-act="cshare"]').onclick = function (e) {
      e.stopPropagation();
      shareProverb(ents.map(function (en) { var n = dname(en.dialect); return (en.rep ? '★ ' : '• ') + en.text + (n ? '  (' + n + ')' : ''); }).join('\n'));
    };
    // target: e<entryId> or p<proverbId>
    var tg = route.target, idx = -1;
    if (tg) {
      var id = +tg.slice(1);
      ents.forEach(function (e, i) { if (idx < 0 && ((tg[0] === 'e' && e.entryId === id) || (tg[0] === 'p' && e.proverbId === id))) idx = i; });
    }
    if (idx >= 0) flash(list, idx); else list.scrollTop = 0;
  }

  function entryHtml(e, i) {
    var cls = 'entry' + (e.rep ? ' rep' : '') + (e.header === 1 ? ' h1' : e.header === 2 ? ' h2' : '') + (e.ref ? ' ref' : '');
    var meta = [], n = P.showDialect && dname(e.dialect);
    if (n) meta.push('<b style="color:' + dColor(e.dialect) + '">' + esc(n) + '</b>');
    if (e.syn) meta.push(esc(T('role_synonym') + (e.synType ? ' (' + e.synType + ')' : '')));
    if (e.ref) meta.push(esc(T('tap_to_follow')));
    if (e.trans) meta.push(esc(T('translation_lang', e.transLang || '?')));
    var style = P.colorDialect && !e.ref && e.header !== 1 ? ' style="color:' + dColor(e.dialect) + '"' : '';
    return '<div class="' + cls + '" data-eid="' + e.entryId + '" data-i="' + i + '"><div ' + ptA(e.text, e.dialect) + style + '>' +
      (e.ref ? '↖ ' : '') + esc(e.text) + '</div>' + (meta.length ? '<div class="meta">' + meta.join('<span class="dot">·</span>') + '</div>' : '') + '</div>';
  }

  function flash(list, idx) {
    var el = list.children[idx]; if (!el) return;
    list.scrollTop = el.offsetTop - list.offsetTop - 80;
    el.classList.add('flash'); setTimeout(function () { el.classList.remove('flash'); }, 1700);
  }

  function followRef(en) {
    var ts = store.referenceTargets(en.entryId);
    if (!ts.length) return toast(T('reference_missing'));
    function nav(t) {
      if (t.collectionId === route.id) {
        var list = $('#list'), i = -1;
        Array.prototype.forEach.call(list.children, function (c, k) { if (+c.dataset.eid === t.entryId) i = k; });
        if (i >= 0) flash(list, i);
      } else go('#/c/' + t.collectionId + '/e' + t.entryId);
    }
    if (ts.length === 1) return nav(ts[0]);
    sheet(T('choose_target'), ts.map(function (t, i) { return [(i + 1) + '. ' + (store.title(t.collectionId) || t.text), function () { nav(t); }]; }));
  }

  // ───────────────────────── proverb details ─────────────────────────
  function renderProverb() {
    var p = store.proverb(route.id); if (!p) return go('#/');
    var apps = store.appearances(p.id), cols = {}, main = 0, syn = 0, ref = 0;
    apps.forEach(function (a) { cols[a.collectionId] = 1; if (a.role === 'main') main++; else if (a.role === 'synonym') syn++; else if (a.role === 'reference' || a.role === 'referenced') ref++; });
    var roleIcon = {main: '★ ', synonym: '≈ ', reference: '→ ', referenced: '← ', header: '▶ ', subheader: '▷ ', entry: '· '};
    var roleKey = {main: 'role_main', synonym: 'role_synonym', reference: 'role_reference', referenced: 'role_referenced_from', header: 'role_header', subheader: 'role_subheader', entry: 'role_entry'};
    var fav = isFav(p.id);
    app.innerHTML = titlebar(T('details'), {back: true, actions: [['home', 'home', 'home']]}) +
      '<main class="page"><div class="card"><div ' + ptA(p.text, p.dialect, 'huge') + '>' + esc(p.text) + '</div>' +
      (dname(p.dialect) ? '<p class="dlabel" style="color:' + dColor(p.dialect) + '">' + esc(T('dialect_label', dname(p.dialect))) + '</p>' : '') +
      (p.trans ? '<p class="sub">' + esc(T('translation_lang', p.transLang || '?')) + '</p>' : '') +
      '<div class="actions3"><button id="pc">' + ICON.copy + esc(T('copy')) + '</button><button id="ps">' + ICON.share + esc(T('share')) +
      '</button><button id="pf">' + (fav ? ICON.star : ICON.starO) + esc(T('favorite_short')) + '</button></div></div>' +
      '<h3>' + esc(T('appears_in', num(Object.keys(cols).length))) + '</h3><p class="sub">' + esc(T('appears_stats', num(main), num(syn), num(ref))) + '</p>' +
      '<div class="apps">' + apps.map(function (a) {
        return '<div class="app-row" data-c="' + a.collectionId + '" data-e="' + a.entryId + '"><small>' + roleIcon[a.role] + esc(T(roleKey[a.role])) +
          (a.detail ? ' (' + esc(a.detail) + ')' : '') + '</small><div ' + (function () { var cc = store.collection(a.collectionId); return ptA(cc ? cc.text : '', cc ? cc.dialect : 0); })() + '>' + esc(store.title(a.collectionId)) + '</div></div>';
      }).join('') + '</div></main>';
    $('#pc').onclick = function () { copyText(p.text); };
    $('#ps').onclick = function () { shareProverb(p.text); };
    $('#pf').onclick = function () { toast(T(toggleFav(p.id) ? 'favorite_added' : 'favorite_removed')); renderProverb(); };
    $('.apps').addEventListener('click', function (e) { var r = e.target.closest('[data-c]'); if (r) go('#/c/' + r.dataset.c + '/e' + r.dataset.e); });
  }

  // ───────────────────────── favourites, stats, settings, about ─────────────────────────
  function renderFavorites() {
    var hits = store.proverbsByIds(favs());
    app.innerHTML = titlebar(T('favorites'), {back: true, actions: [['home', 'home', 'home']]}) +
      '<div class="listwrap"><div id="list" class="list">' + (hits.length ? '<div class="rhead">' + esc(T('favorites_count', num(hits.length))) + '</div>' + hits.map(function (h) {
          // a filled star on each favourite: one tap removes it (with "Undo")
          return hitHtml(h, '').replace(/<\/div>$/, '<button class="unfav" data-unfav="' + h.proverbId + '" aria-label="' + esc(T('favorite_remove')) + '">' + ICON.star + '</button></div>');
        }).join('')
        : '<div class="empty">' + esc(T('favorites_empty')) + '</div>') + '</div></div>';
    var list = $('#list');
    list.addEventListener('click', function (e) {
      var u = e.target.closest('[data-unfav]');
      if (u) {
        e.stopPropagation();
        var before = favs().slice();
        toggleFav(+u.dataset.unfav);
        renderFavorites();
        undoBar(T('favorite_removed'), function () { lsSet(favKey(), before); renderFavorites(); });
        return;
      }
      var h = e.target.closest('[data-pid]'); if (h) go('#/c/' + h.dataset.hcid + '/p' + h.dataset.pid);
    });
    enableLongPress(list, function (t) { var h = t.closest('[data-pid]'); if (h) proverbActions(+h.dataset.pid, h.dataset.text, +h.dataset.hcid); });
  }

  /** A short message with an "Undo" button (a few seconds). */
  var undoTimer;
  function undoBar(msg, onUndo) {
    var old = $('#undo'); if (old) old.remove();
    var b = document.createElement('div');
    b.id = 'undo';
    b.innerHTML = '<span>' + esc(msg) + '</span><button>' + esc(T('undo')) + '</button>';
    document.body.appendChild(b);
    b.querySelector('button').onclick = function () { clearTimeout(undoTimer); b.remove(); onUndo(); };
    clearTimeout(undoTimer);
    undoTimer = setTimeout(function () { b.remove(); }, 5000);
  }

  function renderStats() {
    var s = store.stats(), max = 1, total = 0;
    s.dialects.forEach(function (d) { max = Math.max(max, d.proverbs); total += d.proverbs; });
    function card(v, k) { return '<div class="stat"><b>' + num(v) + '</b><span>' + esc(T(k)) + '</span></div>'; }
    app.innerHTML = titlebar(T('statistics'), {back: true, actions: [['home', 'home', 'home']]}) +
      '<main class="page"><div class="grid2">' + card(s.collections, 'stats_collections') + card(s.proverbs, 'stats_proverbs') +
      card(s.entries, 'stats_entries') + card(s.synonyms, 'stats_synonyms') + card(s.references, 'stats_references') + card(s.translations, 'stats_translations') +
      '</div><h3>' + esc(T('stats_by_dialect')) + '</h3>' + s.dialects.map(function (d) {
        return '<div class="dstat"><div><b style="color:' + dColor(d.id) + '">' + esc(dname(d.id) || '#' + d.id) + '</b><span>' +
          esc(T('stats_dialect_count', num(d.proverbs), num(total ? Math.round(d.proverbs * 100 / total) : 0))) + '</span></div>' +
          '<div class="track"><i style="width:' + Math.max(1, d.proverbs * 100 / max) + '%;background:' + dColor(d.id) + '"></i></div></div>';
      }).join('') + '<p class="sub center">' + esc(T('stats_db_version', s.version || '—')) + '</p></main>';
  }

  function renderSettings() {
    var themes = [T('theme_system'), T('theme_light'), T('theme_dark')], scales = [0.85, 0.92, 1, 1.1, 1.2, 1.3, 1.4, 1.55, 1.7];
    var si = scales.indexOf(P.scale); if (si < 0) si = 2;
    var li = scales.indexOf(P.latScale); if (li < 0) li = 2;
    var reg = ls('reg', null);
    function sw(id, on, key) { return '<label class="sw"><span>' + esc(T(key)) + '</span><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + '><i></i></label>'; }
    app.innerHTML = titlebar(T('settings'), {back: true}) +
      '<main class="page settings"><h4>' + esc(T('settings_appearance')) + '</h4>' +
      '<label class="set"><span>' + esc(T('settings_language')) + '</span><select id="sLang">' +
      LANGS.map(function (l) { return '<option value="' + l + '"' + (l === P.lang ? ' selected' : '') + '>' + esc(LANG_NAMES[l]) + '</option>'; }).join('') + '</select></label>' +
      '<label class="set"><span>' + esc(T('settings_theme')) + '</span><select id="sTheme">' +
      themes.map(function (t, i) { return '<option value="' + i + '"' + (i === P.theme ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></label>' +
      (store ? '<label class="set"><span>' + esc(T('alphabet_setting')) + '</span><select id="sAbc">' +
        ['kurdish', 'latin'].map(function (x) { return '<option value="' + x + '"' + (x === store.alphabet ? ' selected' : '') + '>' + esc(T('alphabet_' + x)) + '</option>'; }).join('') +
        '</select></label>' : '') +
      '<div class="set col"><span>' + esc(T('settings_text_size_kurdish')) + '</span><input type="range" id="sScale" min="0" max="8" value="' + si + '">' +
      '<div class="pt" dir="rtl" id="preview">' + esc(T('text_size_preview')) + '</div></div>' +
      '<div class="set col"><span>' + esc(T('settings_text_size_latin')) + '</span><input type="range" id="sLatScale" min="0" max="8" value="' + li + '">' +
      '<div class="pt lat" dir="ltr">Destêk dengî niye.</div></div>' +
      sw('sDialect', P.showDialect, 'settings_show_dialect') + sw('sColor', P.colorDialect, 'settings_color_dialect') + sw('sDaily', P.daily, 'settings_daily') +
      '<h4>' + esc(T('settings_updates')) + '</h4><button class="set" id="sUpd"><span>' + esc(T('check_updates')) + '</span><small id="sVer"></small></button>' +
      '<h4>' + esc(T('settings_account')) + '</h4><div class="set col"><span>' + esc(reg ? reg.name + ' — ' + (String(reg.email).indexOf('tg:') === 0 ? 'Telegram' : reg.email) : T('account_unregistered')) + '</span></div>' +
      '<button class="set" id="sPriv"><span>' + esc(T('privacy')) + '</span><small>' + esc(T('privacy_summary')) + '</small></button></main>';
    idbGet('dbmeta').then(function (m) { $('#sVer') && ($('#sVer').textContent = T('versions_line', CFG.version, (m && m.version) || '—')); });
    $('#sLang').onchange = function () { setPref('lang', this.value); applyLook(); buildDialectNames(); renderSettings(); };
    $('#sTheme').onchange = function () { setPref('theme', +this.value); applyLook(); };
    if ($('#sAbc')) $('#sAbc').onchange = function () {
      var v = this.value;
      if (!store.twoSets && v === 'latin') { this.value = 'kurdish'; offerTwoAlphabets(); return; }
      switchAlphabet(v);
    };
    $('#sScale').oninput = function () { setPref('scale', scales[+this.value]); applyLook(); };
    $('#sLatScale').oninput = function () { setPref('latScale', scales[+this.value]); applyLook(); };
    $('#sDialect').onchange = function () { setPref('showDialect', this.checked); };
    $('#sColor').onchange = function () { setPref('colorDialect', this.checked); };
    $('#sDaily').onchange = function () { setPref('daily', this.checked); };
    $('#sUpd').onclick = function () { checkAppUpdate(); backgroundDbUpdate(true); };
    $('#sPriv').onclick = function () { window.open(CFG.website + 'privacy', '_blank'); };
  }

  function renderAbout() {
    app.innerHTML = titlebar(T('about'), {back: true}) +
      '<main class="page"><img class="logo" src="icons/icon-192.png" alt=""><h2 class="center">' + esc(T('brand_title')) + '</h2>' +
      '<p class="center sub">' + esc(T('brand_subtitle')) + '</p><p class="center sub" id="aVer"></p>' +
      '<div class="center row2"><button class="linkbtn" id="aWeb">' + esc(T('website')) + '</button><button class="linkbtn" id="aPriv">' + esc(T('privacy')) +
      '</button><button class="linkbtn" id="aMail">' + esc(T('contact')) + '</button></div>' +
      (isIOS ? '' : '<p class="center"><a class="linkbtn" href="' + CFG.androidApk + '">' + esc(T('android_app')) + '</a></p>') +
      '<div id="intro" class="intro"></div><p class="center sub credits">' + esc(T('about_credits')).replace(/\n/g, '<br>') + '<br>sql.js (MIT)</p></main>';
    idbGet('dbmeta').then(function (m) { $('#aVer').textContent = T('about_version', CFG.version, 'web') + '  ·  ' + T('about_database', (m && m.version) || '—'); });
    $('#aWeb').onclick = function () { window.open(CFG.website, '_blank'); };
    $('#aPriv').onclick = function () { window.open(CFG.website + 'privacy', '_blank'); };
    $('#aMail').onclick = function () { location.href = 'mailto:' + CFG.email; };
    fetch('intro.json').then(function (r) { return r.json(); }).then(function (all) {
      var o = all[P.lang] || all.en, dir = (P.lang === 'ckb' || P.lang === 'fa') ? 'rtl' : 'ltr';
      $('#intro').innerHTML = '<div dir="' + dir + '"><h3>' + esc(o.title) + '</h3><p class="author">' + esc(o.author) + '</p>' +
        o.sections.map(function (s) { return '<h4>' + esc(s.heading) + '</h4>' + s.paragraphs.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join(''); }).join('') + '</div>';
    }).catch(function () {});
  }

  // ───────────────────────── feedback: "Suggest a correction" (shared spec with the desktop) ─────────────────────────
  var FB_CATS = ['spelling', 'dialect', 'role', 'translation', 'duplicate', 'missing', 'meaning', 'other'];
  function fbRole(e) { return e.rep ? 'representative' : e.syn ? 'synonym' : e.ref ? 'reference' : 'entry'; }
  function fbRoleLabel(e) { return T(e.rep ? 'role_main' : e.syn ? 'role_synonym' : e.ref ? 'role_reference' : 'role_entry'); }
  function fbDialectEn(id) { var d = store.dialects().filter(function (x) { return x.id === id; })[0]; return d ? (d.nameEn || d.nameKu) : ''; }
  function fbOn() { return CFG.telegramServer.indexOf('https://') === 0; }

  function openFeedback(pid, text, cid, entry) {
    var e = entry && entry.entryId ? entry : store.entryFor(pid, cid);
    if (!e) return toast(T('reference_missing'));
    if (!e.collectionId) e.collectionId = cid;
    var p = store.proverb(pid) || {dialect: 0};
    var sibs = store.siblings(pid, e.entryId);
    var where = T('fb_where', num(e.collectionId), num(e.order || 0), fbRoleLabel(e), dname(p.dialect) || '—');
    var ov = document.createElement('div');
    ov.className = 'sheet-ov';
    ov.innerHTML = '<div class="sheet" style="padding:12px 16px calc(16px + env(safe-area-inset-bottom))">' +
      '<h3 style="margin:4px 0 8px">' + esc(T('fb_suggest')) + '</h3>' +
      '<div class="card" style="padding:12px"><div ' + ptA(text, p.dialect) + ' style="font-weight:700">' + esc(text) + '</div>' +
      '<div class="sub" style="margin-top:6px">' + esc(where) + '</div>' +
      '<div class="sub" dir="auto">↲ ' + esc(store.title(e.collectionId)) + '</div></div>' +
      '<label class="field"><span>' + esc(T('fb_category')) + '</span><select id="fbCat" style="width:100%;height:46px;border:1px solid var(--divider);' +
      'border-radius:10px;background:var(--surface);padding:0 8px">' +
      FB_CATS.map(function (c) { return '<option value="' + c + '">' + esc(T('cat_' + c)) + '</option>'; }).join('') + '</select></label>' +
      '<label class="field"><span>' + esc(T('fb_comment')) + '</span><textarea id="fbText" rows="4" style="width:100%;border:1px solid var(--divider);' +
      'border-radius:10px;background:var(--surface);padding:10px;font:inherit;color:var(--text)"></textarea></label>' +
      (sibs.length ? '<label style="display:flex;gap:10px;align-items:flex-start;margin-top:12px"><input type="checkbox" id="fbAll" style="margin-top:4px">' +
        '<span>' + esc(T('fb_all', num(sibs.length))) + '</span></label><div class="sub" dir="auto" style="max-height:110px;overflow:auto;margin:6px 0 0 26px">' +
        sibs.slice(0, 12).map(function (s) { return '• ' + esc(store.title(s.collectionId)) + ' <span dir="ltr">(' + num(s.collectionId) + ' · ' + esc(fbRoleLabel(s)) + ')</span>'; }).join('<br>') +
        (sibs.length > 12 ? '<br>…' : '') + '</div>' : '') +
      '<p class="error" id="fbErr" hidden></p>' +
      '<button class="btn" id="fbSend">' + esc(T('fb_send')) + '</button>' +
      '<button class="linkbtn" id="fbCancel" style="display:block;margin:6px auto 0">' + esc(T('cancel')) + '</button></div>';
    document.body.appendChild(ov);
    requestAnimationFrame(function () { ov.classList.add('open'); });
    function close() { ov.classList.remove('open'); setTimeout(function () { ov.remove(); }, 200); }
    ov.addEventListener('click', function (ev) { if (ev.target === ov) close(); });
    $('#fbCancel', ov).onclick = close;
    $('#fbSend', ov).onclick = function () {
      var comment = $('#fbText', ov).value.trim();
      if (!comment) { var er = $('#fbErr', ov); er.textContent = T('fb_need_comment'); er.hidden = false; return; }
      var all = !!($('#fbAll', ov) && $('#fbAll', ov).checked), reg = ls('reg', {}) || {};
      var report = {
        action: 'feedback', sent_at: new Date().toISOString().slice(0, 19), version: CFG.version,
        platform: isIOS ? 'ios' : 'web',
        reporter_name: reg.name || '', reporter_contact: reg.email || '', machine_id: deviceId(),
        collection_id: e.collectionId, entry_id: e.entryId, proverb_id: pid, paragraph_order: e.order || 0,
        source_paragraph: (e.sourcePara === undefined || e.sourcePara === null) ? null : e.sourcePara, role: fbRole(e), dialect: fbDialectEn(p.dialect), proverb_text: text,
        category: $('#fbCat', ov).value, comment: comment, applies_to_all: all,
        other_count: sibs.length,
        other_locations: sibs.map(function (s) {
          return s.collectionId + ':' + s.entryId + ':' + (s.order || 0) + ':' + (s.sourcePara === null || s.sourcePara === undefined ? '' : s.sourcePara) + ':' + fbRole(s);
        }).join('\n')
      };
      close();
      fbSend(report).then(function () { toast(T('fb_thanks')); fbFlush(); }, function () { fbQueue(report); toast(T('fb_saved')); });
    };
  }

  function fbSend(report) {
    return fetch(CFG.telegramServer, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify(report)})
      .then(function (r) { return r.text(); })
      .then(function (t) { var j = JSON.parse(t); if (j.status !== 'received') throw new Error(j.status || 'error'); });
  }
  function fbQueue(report) { var q = ls('fbq', []); q.push(report); lsSet('fbq', q.slice(-50)); }
  /** Sends saved reports (called at start and after each successful report). */
  function fbFlush() {
    var q = ls('fbq', []);
    if (!q.length || !fbOn()) return;
    fbSend(q[0]).then(function () { lsSet('fbq', ls('fbq', []).slice(1)); fbFlush(); }, function () {});
  }

  // ───────────────────────── app updates (service worker) ─────────────────────────
  var swReg = null;
  function checkAppUpdate() { if (swReg) swReg.update().catch(function () {}); }
  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    var hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').then(function (r) { swReg = r; }).catch(function () {});
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (hadController) { lsSet('justUpdated', true); location.reload(); }
    });
  }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferredPrompt = e; });

  // ───────────────────────── start ─────────────────────────
  /** Usage, at most once a day: email users → apps' registration script; Telegram users → licence sheet ("check"). */
  function checkin() {
    var reg = ls('reg', null), last = ls('lastCheckin', 0);
    if (!reg || Date.now() - last < 20 * 3600e3) return;
    lsSet('lastCheckin', Date.now());
    if (String(reg.email).indexOf('tg:') === 0) {
      if (!fbOn()) return;
      fetch(CFG.telegramServer, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'},
        body: JSON.stringify({action: 'check', machine_id: deviceId(), version: 'web-' + CFG.version, platform: isIOS ? 'ios' : 'web'})})
        .catch(function () {});
      return;
    }
    idbGet('dbmeta').then(function (m) {
      server({action: 'checkin', email: reg.email, token: reg.token, db_version: (m && m.version) || ''}).catch(function () {});
    });
  }


  function opening() {
    app.innerHTML = '<div class="splash"><img src="icons/icon-192.png" alt=""><div class="spinner"></div><p>' + esc(T('opening')) + '</p></div>';
  }

  function start() {
    applyLook();
    if (!window.indexedDB || !window.crypto || !crypto.subtle || typeof DecompressionStream === 'undefined' || typeof WebAssembly === 'undefined') {
      app.innerHTML = '<div class="splash"><p>' + esc(T('browser_unsupported')) + '</p></div>'; return;
    }
    registerSW();
    // iPhone/iPad in the browser: storage there is separate from the Home Screen app,
    // so guide the user to install first instead of downloading twice.
    if (isIOS && !isStandalone && !ls('skipInstall', false)) return screenInstall(step2);
    step2();
    function step2() { if (!registered()) screenRegister(step3); else step3(); }
    function step3() {
      opening();
      loadStored().then(function (bytes) {
        if (!bytes) return screenSetup(function (b) { opening(); finish(b); });
        finish(bytes);
      }).catch(function () { screenSetup(function (b) { opening(); finish(b); }); });
    }
    function finish(bytes) {
      openStore(bytes).then(function () {
        render();
        if (ls('justUpdated', false)) { lsSet('justUpdated', false); toast(T('app_updated')); }
        setTimeout(function () { backgroundDbUpdate(false); checkin(); fbFlush(); }, 3000);
      }).catch(function () {
        screenSetup(function (b) { opening(); finish(b); });
      });
    }
  }

  if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { if (store && P.theme === 0) render(); });
  start();
})();
