/**
 * Learning with Lukey Buke — Mailchimp signup, isolated end-of-game CTA, events. No consent banner.
 * Posts to audience 61d46ee02d. Never logs or stores a Mailchimp API key.
 */
(function (window, document) {
  "use strict";

  var MC_POST_JSON = "https://gmail.us16.list-manage.com/subscribe/post-json";
  var MC_U = "d8eb38a5761c5c5480c5ed388";
  var MC_ID = "61d46ee02d";
  var THANKS = "/Learning/thanks/free-mazes.html";
  var GROWNUP_NOTE = "For parents or guardians: please ask a grown-up to sign up.";
  var CTA_LINE = "Grown-ups: get 25 free printable mazes";
  var CTA_BTN = "Get the free 25-maze pack";

  window.dataLayer = window.dataLayer || [];

  function path() {
    return window.location.pathname || "";
  }



  function lwlEvent(name, params) {
    var payload = { event: name };
    if (params) {
      Object.keys(params).forEach(function (k) { payload[k] = params[k]; });
    }
    window.dataLayer.push(payload);
    if (typeof window.gtag === "function") {
      window.gtag("event", name, params || {});
    }
  }
  window.lwlEvent = lwlEvent;

  /* ---------- Mailchimp JSONP submit ---------- */
  var MC_HOSTED = "https://gmail.us16.list-manage.com/subscribe?u=" + MC_U + "&id=" + MC_ID;
  var MC_CAPTCHA_MSG = "Almost there! Mailchimp needs a quick check that you're human.";
  var MC_FALLBACK_LABEL = "Continue on Mailchimp";
  var MC_TIMEOUT_MSG = "That took too long. Please try again.";
  var MC_NETWORK_MSG = "Something went wrong. Please try again.";

  function serializeForm(form) {
    var fd = new FormData(form);
    var parts = [];
    fd.forEach(function (value, key) {
      parts.push(encodeURIComponent(key) + "=" + encodeURIComponent(value));
    });
    return parts.join("&");
  }

  function formEmail(form) {
    var input = form.querySelector('input[name="EMAIL"], input[type="email"]');
    return input && input.value ? String(input.value).trim() : "";
  }

  /* Strip tags and links without assigning innerHTML. Keep visible text only. */
  function stripMailchimpMsg(raw) {
    var html = String(raw == null ? "" : raw);
    var doc = new DOMParser().parseFromString("<!doctype html><body>" + html, "text/html");
    var nodes = doc.querySelectorAll("script, style");
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].parentNode) nodes[i].parentNode.removeChild(nodes[i]);
    }
    return (doc.body && doc.body.textContent ? doc.body.textContent : "").replace(/\s+/g, " ").trim();
  }

  function isPreviewHost() {
    var host = (window.location && window.location.hostname) || "";
    return host === "localhost" || host === "127.0.0.1" || host === "172.30.0.2";
  }

  function simKind() {
    if (!isPreviewHost()) return "";
    try {
      return (new URLSearchParams(window.location.search).get("mcsim") || "").toLowerCase();
    } catch (e) {
      return "";
    }
  }

  function simulatedPayload(kind) {
    if (kind === "success") return { result: "success", msg: "Thank you for subscribing." };
    if (kind === "captcha") return { result: "error", msg: "Captcha failed. Please confirm your humanity to subscribe." };
    if (kind === "exists") return { result: "error", msg: "test@example.com is already subscribed to the list. <a href=\"https://example.invalid/update\">Click here to update your profile</a>." };
    if (kind === "invalid") return { result: "error", msg: "Please enter a valid email address." };
    if (kind === "error") return { result: "error", msg: MC_NETWORK_MSG, transport: "network" };
    if (kind === "timeout") return { result: "error", msg: MC_TIMEOUT_MSG, timeout: true, transport: "timeout" };
    return null;
  }

  function classifyMcResponse(data) {
    if (data && data.result === "success") return "success";
    if (data && (data.timeout || data.transport === "timeout")) return "timeout";
    if (data && data.transport === "network") return "network";
    var msg = stripMailchimpMsg((data && data.msg) || "");
    var low = msg.toLowerCase();
    if (low.indexOf("captcha") !== -1 || low.indexOf("humanity") !== -1) return "captcha";
    if (low.indexOf("already subscribed") !== -1 || low.indexOf("already a list member") !== -1) return "exists";
    if (low.indexOf("invalid email") !== -1 || low.indexOf("valid email address") !== -1) return "invalid";
    if (msg === MC_TIMEOUT_MSG) return "timeout";
    if (msg === MC_NETWORK_MSG) return "network";
    return "error";
  }

  function hostedFormUrl(email) {
    var url = MC_HOSTED;
    if (email) url += "&EMAIL=" + encodeURIComponent(email);
    return url;
  }

  function ensureStatus(form, status) {
    if (status) return status;
    status = document.createElement("p");
    status.className = "lwl-form-status";
    form.appendChild(status);
    return status;
  }

  function prepareStatus(status) {
    if (!status) return;
    if (!status.getAttribute("aria-live")) status.setAttribute("aria-live", "polite");
    if (!status.getAttribute("role")) status.setAttribute("role", "status");
  }

  function setStatusText(status, text) {
    if (!status) return;
    prepareStatus(status);
    status.classList.remove("lwl-ok", "lwl-need-check");
    status.textContent = text;
  }

  function setStatusWithFallback(status, text, email) {
    if (!status) return;
    prepareStatus(status);
    status.classList.remove("lwl-ok");
    status.classList.add("lwl-need-check");
    while (status.firstChild) status.removeChild(status.firstChild);
    status.appendChild(document.createTextNode(text));
    status.appendChild(document.createTextNode(" "));
    var btn = document.createElement("a");
    btn.className = "lwl-mc-fallback-btn";
    btn.href = hostedFormUrl(email);
    btn.target = "_blank";
    btn.rel = "noopener noreferrer";
    btn.textContent = MC_FALLBACK_LABEL;
    status.appendChild(btn);
  }

  function applyMcResponse(form, status, btn, data) {
    if (btn) btn.disabled = false;
    var kind = classifyMcResponse(data);
    if (kind === "success") {
      var lead = form.getAttribute("data-lead-type") || "maze_pack";
      window.location.href = THANKS + "?lead=" + encodeURIComponent(lead);
      return;
    }
    var plain = stripMailchimpMsg((data && data.msg) || "");
    if (kind === "exists") {
      plain = plain.replace(/\s*Click here to update your profile\.?\s*$/i, "").trim();
      setStatusText(status, plain || "You're already subscribed.");
      return;
    }
    if (kind === "invalid") {
      setStatusText(status, plain || MC_NETWORK_MSG);
      return;
    }
    if (kind === "timeout") {
      setStatusWithFallback(status, MC_TIMEOUT_MSG, formEmail(form));
      return;
    }
    if (kind === "network") {
      setStatusWithFallback(status, MC_NETWORK_MSG, formEmail(form));
      return;
    }
    setStatusWithFallback(status, MC_CAPTCHA_MSG, formEmail(form));
  }

  function jsonp(url, callback) {
    var name = "lwlMc_" + Math.random().toString(36).slice(2);
    var script = document.createElement("script");
    var done = false;
    function finish(data) {
      if (done) return;
      done = true;
      try { delete window[name]; } catch (e) { window[name] = undefined; }
      if (script.parentNode) script.parentNode.removeChild(script);
      callback(data);
    }
    window[name] = function (data) { finish(data); };
    script.src = url + (url.indexOf("?") >= 0 ? "&" : "?") + "c=" + name;
    script.onerror = function () {
      finish({ result: "error", msg: MC_NETWORK_MSG, transport: "network" });
    };
    setTimeout(function () {
      finish({ result: "error", msg: MC_TIMEOUT_MSG, timeout: true, transport: "timeout" });
    }, 12000);
    document.body.appendChild(script);
  }

  document.addEventListener("submit", function (e) {
    var form = e.target;
    if (!form || !form.classList.contains("lwl-mc-form")) return;
    e.preventDefault();
    var status = ensureStatus(form, form.querySelector(".lwl-form-status"));
    var btn = form.querySelector('[type="submit"]');
    if (btn) btn.disabled = true;
    setStatusText(status, "Sending\u2026");
    function done(data) { applyMcResponse(form, status, btn, data); }
    var kind = simKind();
    var fake = kind ? simulatedPayload(kind) : null;
    if (fake) {
      var delay = kind === "timeout" ? 80 : 0;
      setTimeout(function () { done(fake); }, delay);
      return;
    }
    var url = MC_POST_JSON + "?u=" + MC_U + "&id=" + MC_ID + "&" + serializeForm(form);
    jsonp(url, done);
  }, false);

  function decorateForms() {
    var forms = document.querySelectorAll("form.lwl-mc-form");
    for (var i = 0; i < forms.length; i++) {
      var form = forms[i];
      var existingStatus = form.querySelector(".lwl-form-status");
      if (existingStatus) prepareStatus(existingStatus);
      var groups = form.querySelector(".input-group");
      if (groups && !groups.classList.contains("lwl-groups")) {
        groups.classList.add("lwl-groups");
        groups.classList.remove("input-group");
      }
      if (!form.querySelector(".lwl-grownup-note")) {
      var note = document.createElement("p");
      note.className = "lwl-grownup-note";
      note.textContent = GROWNUP_NOTE;
      var lead = form.querySelector(".lwl-form-lead");
      if (lead && lead.parentNode) {
        lead.parentNode.insertBefore(note, lead.nextSibling);
      } else if (form.firstElementChild) {
        form.firstElementChild.insertBefore(note, form.firstElementChild.firstChild);
      } else {
        form.insertBefore(note, form.firstChild);
      }
      }

      if (!form.querySelector(".lwl-check-email")) {
        var check = document.createElement("p");
        check.className = "lwl-check-email";
        check.textContent = "After you sign up, check your email for the maze pack.";
        var submitRow = form.querySelector(".clear") || form.querySelector('[type="submit"]');
        if (submitRow && submitRow.parentNode) {
          submitRow.parentNode.insertBefore(check, submitRow);
        } else {
          form.appendChild(check);
        }
      }
    }
  }

  /* ---------- generate_lead on thank-you ---------- */
  function fireLeadIfThanks() {
    if (path().indexOf("/Learning/thanks/free-mazes.html") === -1) return;
    var params = new URLSearchParams(window.location.search);
    var lead = params.get("lead") || "maze_pack";
    lwlEvent("generate_lead", { lead_type: lead, page_path: path() });
  }

  /* ---------- outbound clicks ---------- */
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a") : null;
    if (!a || !a.href) return;
    try {
      var url = new URL(a.href, window.location.href);
      if (url.protocol !== "http:" && url.protocol !== "https:") return;
      if (url.origin !== window.location.origin) {
        lwlEvent("outbound_click", { link_url: url.href, outbound: true });
      }
    } catch (err) {}
  }, true);

  /* tool_start is fired by GTM on tool pageviews; site JS does not push it. */

  /* ---------- Isolated end-of-game / last-page CTA ---------- */
  function isBookPage() {
    return /\/books\/(nyari|buck)[0-9]\.html$/i.test(path());
  }
  function isComicPage() {
    return /\/Comics\/comic/i.test(path());
  }
  function isTypingHub() {
    return /\/Tools\/Typing\/index\.html$/i.test(path());
  }
  function isWorksheetLike() {
    return /\/Tools\/KW\/(worksheet|template)\.html$/i.test(path());
  }
  function isLiveGame() {
    if (isTypingHub() || isWorksheetLike()) return false;
    if (/\/Tools\/(BW|KW|Typing|OnlineMaze)\//i.test(path())) return true;
    if (isBookPage() || isComicPage()) return true;
    return false;
  }
  function isGameHub() {
    return isTypingHub();
  }

  function ctaUtm() {
    if (isBookPage()) return "book-end";
    if (isComicPage()) return "comic-end";
    if (/\/Tools\//.test(path())) return "tool-bar";
    return "footer";
  }

  function ctaHref() {
    return "/Learning/free-mazes.html?utm_source=website&utm_medium=referral&utm_campaign=free-mazes&utm_content=" + ctaUtm();
  }

  function markGamePage() {
    if (document.documentElement) document.documentElement.classList.add("lwl-game-page");
    if (document.body) document.body.classList.add("lwl-game-page");
  }

  function ensureCtaHost() {
    var host = document.getElementById("lwl-end-cta-host");
    if (host) return host;
    host = document.createElement("div");
    host.id = "lwl-end-cta-host";
    host.setAttribute("aria-label", "Free maze pack");

    var comicMount = isComicPage() ? document.getElementById("lwl-comic-end-cta") : null;
    var hubMount = isGameHub() ? document.querySelector(".sidebar") : null;
    if (comicMount) {
      host.classList.add("lwl-in-flow");
      comicMount.appendChild(host);
    } else if (hubMount) {
      host.classList.add("lwl-in-flow");
      hubMount.appendChild(host);
    } else {
      /* Out of flow, appended after everything: the game layout never changes. */
      host.classList.add("lwl-below");
      document.body.appendChild(host);
    }
    return host;
  }

  /* Put the below-the-game CTA under the page's existing content. Measured while the
     host is hidden so it never counts itself. */
  function placeEndCta() {
    var host = document.getElementById("lwl-end-cta-host");
    if (!host || !host.classList.contains("lwl-below")) return;
    var wasOpen = host.classList.contains("lwl-open");
    host.classList.remove("lwl-open");
    var de = document.documentElement;
    var bottom = Math.max(de.scrollHeight, document.body ? document.body.scrollHeight : 0);
    host.style.top = bottom + "px";
    if (wasOpen) host.classList.add("lwl-open");
  }
  window.addEventListener("resize", function () { placeEndCta(); });

  function fillCta(host) {
    if (host.dataset.filled === "1" && host.shadowRoot) return;
    var shadow = host.shadowRoot || host.attachShadow({ mode: "open" });
    shadow.innerHTML =
      "<style>" +
      ":host { display: block; width: 100%; max-width: 100%; box-sizing: border-box; }" +
      ".wrap { all: initial; font-family: Heebo, Segoe UI, sans-serif; display: block; box-sizing: border-box; width: 100%; max-width: 100%; background: #f7f3ff; border-top: 3px solid #6222CC; padding: 16px 16px; text-align: center; color: #222; }" +
      ".wrap p { margin: 0 0 10px 0; font-size: 1.05rem; line-height: 1.4; color: #222; font-family: inherit; }" +
      "a.btn { display: inline-block; background: #FBA504; color: #3b1460; border-radius: 50rem; padding: 10px 22px; font-weight: 700; text-decoration: none; white-space: nowrap; font-family: inherit; font-size: 1rem; }" +
      "a.btn:hover { background: #e09404; }" +
      ":host(.lwl-in-flow) a.btn { white-space: normal; }" +
      "</style>" +
      "<div class=\"wrap\">" +
      "<p>" + CTA_LINE + "</p>" +
      "<a class=\"btn\" href=\"" + ctaHref() + "\">" + CTA_BTN + "</a>" +
      "</div>";
    host.dataset.filled = "1";
  }

  function showEndCta() {
    var host = ensureCtaHost();
    fillCta(host);
    if (!host.classList.contains("lwl-open")) placeEndCta();
    host.classList.add("lwl-open");
    host.removeAttribute("hidden");
    var wrap = document.getElementById("lwl-comic-end-cta");
    if (wrap) wrap.hidden = false;
  }
  function hideEndCta() {
    var host = document.getElementById("lwl-end-cta-host");
    if (host) {
      host.classList.remove("lwl-open");
      host.setAttribute("hidden", "");
    }
    var wrap = document.getElementById("lwl-comic-end-cta");
    if (wrap) wrap.hidden = true;
  }
  window.lwlShowMazeCta = showEndCta;

  /* Visible end-of-round text only. Skip hidden panels (e.g. #roundComplete) and mid-game "Try again" buttons. */
  var END_RE = /Game Over|Congratulations|You found all the words|You beat level|Level \d+ complete|You completed all|Round complete|Level complete|You win[.!]/i;

  function textLooksLikeEnd(text) {
    if (!text) return false;
    if (/find all \d+ to win/i.test(text) && !/congratulat|game over|complete/i.test(text)) return false;
    return END_RE.test(text);
  }

  function nodeIsHidden(el) {
    while (el && el !== document.documentElement) {
      if (el.nodeType !== 1) { el = el.parentElement; continue; }
      if (el.hidden || el.getAttribute("hidden") !== null) return true;
      var tag = el.tagName;
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT" || tag === "TEMPLATE") return true;
      if (el.id === "lwl-end-cta-host" || (el.classList && el.classList.contains("lwl-cta-bar"))) return true;
      var st = el.style;
      if (st && (st.display === "none" || st.visibility === "hidden")) return true;
      try {
        var cs = window.getComputedStyle(el);
        if (cs && (cs.display === "none" || cs.visibility === "hidden")) return true;
      } catch (e) {}
      el = el.parentElement;
    }
    return false;
  }

  function visibleEndTextPresent() {
    if (!document.body) return false;
    var round = document.getElementById("roundComplete");
    if (round && !nodeIsHidden(round)) return true;
    if (typeof document.createTreeWalker !== "function") return false;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!textLooksLikeEnd(node.nodeValue || "")) return NodeFilter.FILTER_REJECT;
        if (nodeIsHidden(node.parentElement)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    return !!walker.nextNode();
  }

  function sentenceRoundDone() {
    if (!/\/sentence\.html$/i.test(path())) return false;
    var output = document.getElementById("output");
    if (!output || nodeIsHidden(output)) return false;
    var t = (output.textContent || "").trim();
    return !!(t && !/^oops/i.test(t) && !/^thinking/i.test(t) && t.length > 8);
  }

  function isTypingLevelPage() {
    var p = path();
    return /\/Tools\/Typing\/Levels?\//i.test(p) || /\/Tools\/Typing\/Level1\//i.test(p);
  }

  function isToolCompletePage() {
    var p = path();
    if (!/\/Tools\//i.test(p)) return false;
    if (isTypingHub() || isWorksheetLike()) return false;
    return true;
  }

  function toolTypeFromPath(p) {
    p = p || path();
    if (/\/Tools\/KW\//.test(p)) return "reading";
    if (/\/Tools\/BW(?:1)?\//.test(p)) return "math";
    if (/\/Tools\/Typing\//.test(p)) return "typing";
    if (/\/Tools\/OnlineMaze\//.test(p)) return "maze";
    return "";
  }

  function toolNameFromPath(p) {
    p = p || path();
    var segs = p.replace(/\/+$/, "").split("/");
    var last = (segs.pop() || "").replace(/\.html$/i, "");
    if (!last || last.toLowerCase() === "index") last = segs.pop() || last;
    return last;
  }

  function wordSearchAlertVisible() {
    var el = document.getElementById("customAlert");
    return !!(el && !nodeIsHidden(el));
  }

  function crosswordAllCorrect() {
    if (!/\/crossword\.html$/i.test(path())) return false;
    var cells = document.querySelectorAll(".cell");
    if (!cells.length) return false;
    var clues = document.querySelectorAll("#clueList li, #clueList > *");
    var seenCorrect = 0;
    var i, cell, row, col, wordLen, val, isEmpty, isPad;
    for (i = 0; i < cells.length; i++) {
      cell = cells[i];
      val = String(cell.value || "").trim();
      isEmpty = !val && !cell.classList.contains("correct");
      row = parseInt(cell.getAttribute("data-row"), 10);
      col = parseInt(cell.getAttribute("data-col"), 10);
      wordLen = -1;
      if (!isNaN(row) && clues[row]) {
        wordLen = (clues[row].textContent || "").replace(/\s+/g, "").length;
      }
      isPad = wordLen >= 0 && !isNaN(col) && col >= wordLen;
      if (isPad) continue;
      if (isEmpty) {
        if (wordLen < 0) continue;
        return false;
      }
      if (!cell.classList.contains("correct")) return false;
      seenCorrect++;
    }
    return seenCorrect > 0;
  }

  function visibleCompleteSnippet() {
    var ids = ["output", "roundComplete", "customAlert", "gameBanner", "message", "gameMessage", "result", "timer"];
    var bits = [];
    var i, el;
    for (i = 0; i < ids.length; i++) {
      el = document.getElementById(ids[i]);
      if (!el || nodeIsHidden(el)) continue;
      bits.push((el.textContent || "").replace(/\s+/g, " ").trim());
    }
    return bits.join(" ");
  }

  function toolCompletionKind(text, p) {
    p = p || path();
    if (isTypingLevelPage()) return "level";
    text = text || "";
    if (/Level \d+ complete/i.test(text) || /You beat level/i.test(text)) return "level";
    return "game";
  }

  function toolCompleteIsReady() {
    if (!isToolCompletePage()) return false;
    if (isTypingLevelPage()) return false;
    return !!(sentenceRoundDone() || visibleEndTextPresent() || wordSearchAlertVisible() || crosswordAllCorrect());
  }

  var toolCompleteSeen = false;

  function pushToolComplete(opts) {
    var p = path();
    var payload = {
      event: "tool_complete",
      tool_name: toolNameFromPath(p),
      tool_type: toolTypeFromPath(p),
      tool_id: p,
      completion_type: (opts && opts.completion_type) || toolCompletionKind((opts && opts.text) || visibleCompleteSnippet(), p)
    };
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(payload);
  }

  function fireToolComplete(opts) {
    if (toolCompleteSeen) return;
    if (!isToolCompletePage()) return;
    toolCompleteSeen = true;
    pushToolComplete(opts || {});
  }

  function maybeFireToolComplete() {
    if (!isToolCompletePage()) return;
    if (isTypingLevelPage()) return;
    if (toolCompleteIsReady()) fireToolComplete({ text: visibleCompleteSnippet() });
    else toolCompleteSeen = false;
  }

  /* Typing levels call this at the real end of a timed level (pass on Levels/script.js; timer end on Level1 and level14). */
  window.lwlToolComplete = function () {
    if (!isToolCompletePage()) return;
    fireToolComplete({ completion_type: "level" });
  };

  function syncGameCta() {
    if (sentenceRoundDone() || visibleEndTextPresent()) showEndCta();
    else hideEndCta();
    maybeFireToolComplete();
  }

  function hookGameEnd() {
    if (!isLiveGame() && !isGameHub() && !isToolCompletePage()) return;
    if (isLiveGame() || isGameHub()) markGamePage();

    if (isGameHub()) {
      showEndCta();
      return;
    }

    if (isComicPage()) {
      var label = document.getElementById("pageLabel");
      function syncComic() {
        var text = label ? (label.textContent || "").trim() : "";
        var m = text.match(/(\d+)\s*\/\s*(\d+)/);
        if (m && parseInt(m[1], 10) >= parseInt(m[2], 10)) showEndCta();
        else hideEndCta();
      }
      syncComic();
      if (label && typeof MutationObserver !== "undefined") {
        new MutationObserver(syncComic).observe(label, { childList: true, characterData: true, subtree: true });
      }
      return;
    }

    if (isBookPage()) {
      function syncBook(d) {
        if (d && typeof d.index === "number" && typeof d.total === "number" && d.total > 0 && d.index >= d.total - 1) {
          showEndCta();
        } else {
          hideEndCta();
        }
      }
      document.addEventListener("lwl-book-page", function (ev) {
        syncBook(ev.detail || {});
        setTimeout(placeEndCta, 350);
      });
      if (window.lwlBookPage) syncBook(window.lwlBookPage);
      return;
    }

    var timer = null;
    function schedule() {
      if (timer) clearTimeout(timer);
      timer = setTimeout(syncGameCta, 60);
    }
    schedule();
    if (typeof MutationObserver !== "undefined" && document.body) {
      new MutationObserver(schedule).observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["hidden", "class", "style"]
      });
    }
  }

  /* ---------- back-to-top visibility (don't cover headings at the top) ---------- */
  function bindBackToTop() {
    var btn = document.querySelector("a.back-to-top");
    if (!btn) return;
    function sync() {
      if ((window.scrollY || document.documentElement.scrollTop || 0) > 160) {
        btn.classList.add("lwl-show");
      } else {
        btn.classList.remove("lwl-show");
      }
    }
    window.addEventListener("scroll", sync, { passive: true });
    sync();
  }

  function onReady(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  onReady(function () {
    decorateForms();
    fireLeadIfThanks();
    hookGameEnd();
    bindBackToTop();
  });
})(window, document);
