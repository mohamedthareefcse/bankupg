(function () {
  'use strict';

  var prefersReducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     1. Floating Header Scroll State & Mobile Menu
     ------------------------------------------------------------------------ */
  var floatingHeader = document.querySelector('[data-floating-header]');
  if (floatingHeader) {
    var syncHeaderScroll = function () {
      floatingHeader.classList.toggle('scrolled', window.scrollY > 20);
    };
    syncHeaderScroll();
    window.addEventListener('scroll', syncHeaderScroll, { passive: true });
  }

  var menuToggle = document.querySelector('[data-public-menu]');
  var mobileMenu = document.getElementById('public-navigation');

  function closeMobileMenu() {
    if (!menuToggle || !mobileMenu) return;
    mobileMenu.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', function (e) {
      e.stopPropagation();
      var isOpen = mobileMenu.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });

    mobileMenu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', closeMobileMenu);
    });

    document.addEventListener('click', function (e) {
      if (mobileMenu.classList.contains('is-open') &&
          !mobileMenu.contains(e.target) &&
          !menuToggle.contains(e.target)) {
        closeMobileMenu();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMobileMenu();
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth >= 1024) closeMobileMenu();
    });
  }

  /* ------------------------------------------------------------------------
     2. Smooth Anchor Scroll
     ------------------------------------------------------------------------ */
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      var targetId = anchor.getAttribute('href');
      if (!targetId || targetId === '#') return;
      var target = document.querySelector(targetId);
      if (!target) return;
      e.preventDefault();
      if (window.history && window.history.pushState) {
        window.history.pushState(null, '', targetId);
      } else {
        window.location.hash = targetId;
      }
      target.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start'
      });
    });
  });

  /* ------------------------------------------------------------------------
     3. Seamless Marquee Track Cloning
     ------------------------------------------------------------------------ */
  document.querySelectorAll('[data-marquee-track]').forEach(function (track) {
    var items = Array.prototype.slice.call(track.children);
    items.forEach(function (item) {
      var clone = item.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      track.appendChild(clone);
    });
  });

  /* ------------------------------------------------------------------------
     4. Interactive UPI Checkout Demo & Bottom Sheet
     ------------------------------------------------------------------------ */
  var demoWidget = document.querySelector('[data-demo-widget]');
  if (demoWidget) {
    var screens = demoWidget.querySelectorAll('[data-demo-screen]');
    var upiSheet = demoWidget.querySelector('[data-upi-sheet]');
    var trackerSteps = document.querySelectorAll('[data-tracker-step]');
    var trackerStatusEl = document.querySelector('[data-tracker-status]');
    var railChips = document.querySelectorAll('[data-rail-chip]');
    var processingAppBadge = demoWidget.querySelector('[data-processing-app-badge]');
    var processingTitle = demoWidget.querySelector('[data-processing-title]');
    var successApp = demoWidget.querySelector('[data-success-app]');
    var selectedAppLabel = demoWidget.querySelector('[data-selected-app-label]');
    var activeTimers = [];

    function clearDemoTimers() {
      while (activeTimers.length) {
        clearTimeout(activeTimers.pop());
      }
    }

    function toggleSheet(open) {
      if (!upiSheet) return;
      upiSheet.classList.toggle('is-open', open);
      upiSheet.setAttribute('aria-hidden', String(!open));
    }

    function setDemoState(state, appName) {
      clearDemoTimers();
      var chosenApp = appName || 'Paytm';

      screens.forEach(function (s) {
        s.classList.toggle('is-active', s.getAttribute('data-demo-screen') === state);
      });

      if (processingAppBadge) processingAppBadge.textContent = chosenApp;
      if (processingTitle) processingTitle.textContent = 'Opening ' + chosenApp;
      if (successApp) successApp.textContent = chosenApp;
      if (selectedAppLabel) {
        selectedAppLabel.textContent = state === 'A' ? 'Any UPI app \u203A' : chosenApp + ' \u203A';
      }

      trackerSteps.forEach(function (step) {
        var num = Number(step.getAttribute('data-tracker-step'));
        step.classList.remove('is-active', 'is-done');
        if (state === 'A') {
          if (num === 1) step.classList.add('is-active');
        } else if (state === 'B') {
          if (num === 1) step.classList.add('is-done');
          if (num === 2) step.classList.add('is-active');
        } else if (state === 'C') {
          step.classList.add('is-done');
        }
      });

      railChips.forEach(function (chip) {
        var idx = Number(chip.getAttribute('data-rail-chip'));
        var lit = (state === 'A' && idx === 1) ||
                  (state === 'B' && idx <= 2) ||
                  (state === 'C');
        chip.classList.toggle('is-active', lit);
      });

      if (trackerStatusEl) {
        trackerStatusEl.textContent = state === 'C' ? 'Confirmed' : 'Waiting';
      }

      if (state === 'A') {
        if (!prefersReducedMotion) {
          activeTimers.push(setTimeout(function () {
            toggleSheet(true);
            activeTimers.push(setTimeout(function () {
              toggleSheet(false);
              setDemoState('B', 'Paytm');
            }, 1800));
          }, 2200));
        }
      } else if (state === 'B') {
        activeTimers.push(setTimeout(function () {
          setDemoState('C', chosenApp);
        }, 2800));
      } else if (state === 'C') {
        activeTimers.push(setTimeout(function () {
          setDemoState('A');
        }, 2200));
      }
    }

    // Start the demo loop when the page opens (~9s full cycle)
    setDemoState('A');

    demoWidget.addEventListener('click', function (e) {
      var actionEl = e.target.closest('[data-demo-action]');
      if (actionEl) {
        var action = actionEl.getAttribute('data-demo-action');
        if (action === 'open-sheet') {
          toggleSheet(true);
        } else if (action === 'close-sheet') {
          toggleSheet(false);
        } else if (action === 'confirm-now') {
          setDemoState('C', processingAppBadge ? processingAppBadge.textContent : 'Paytm');
        } else if (action === 'reset') {
          toggleSheet(false);
          setDemoState('A');
        }
        return;
      }

      var appBtn = e.target.closest('[data-upi-app]');
      if (appBtn) {
        var appName = appBtn.getAttribute('data-upi-app');
        toggleSheet(false);
        setDemoState('B', appName);
      }
    });
  }

  /* ------------------------------------------------------------------------
     5. Toolkit Cards Scroll Reveal
     ------------------------------------------------------------------------ */
  var revealEls = document.querySelectorAll('.reveal');
  if (revealEls.length > 0) {
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach(function (el) {
        el.classList.add('is-visible');
      });
    } else {
      var observer = new IntersectionObserver(
        function (entries, obs) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12 }
      );
      revealEls.forEach(function (el) {
        observer.observe(el);
      });
    }
  }

  /* ------------------------------------------------------------------------
     Validation Helpers
     ------------------------------------------------------------------------ */
  function setFieldError(input, errId, message) {
    var errEl = document.getElementById(errId);
    if (message) {
      if (input) input.setAttribute('aria-invalid', 'true');
      if (errEl) errEl.textContent = message;
      return false;
    }
    if (input) input.removeAttribute('aria-invalid');
    if (errEl) errEl.textContent = '';
    return true;
  }

  var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
  var gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
  var ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;

  /* ------------------------------------------------------------------------
     6. Full 3-Step Onboarding Flow & Validation
     ------------------------------------------------------------------------ */
  var stepperRoot = document.querySelector('[data-onboarding-stepper]');
  if (stepperRoot) {
    var stepIndicators = stepperRoot.querySelectorAll('[data-step-indicator]');
    var stepPanels = stepperRoot.querySelectorAll('[data-step-panel]');
    var formData = {};

    function goToStep(stepNum) {
      stepIndicators.forEach(function (ind) {
        var idx = Number(ind.getAttribute('data-step-indicator'));
        ind.classList.toggle('is-active', idx === stepNum);
        ind.classList.toggle('is-done', idx < stepNum);
      });
      stepPanels.forEach(function (panel) {
        var idx = Number(panel.getAttribute('data-step-panel'));
        panel.classList.toggle('is-active', idx === stepNum);
      });
      stepperRoot.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    }

    ['ob-pan', 'ob-bpan', 'ob-gstin', 'ob-cin', 'ob-ifsc'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', function () {
          el.value = el.value.toUpperCase();
        });
      }
    });

    // Step 1
    var step1Form = document.getElementById('onboarding-step-1');
    var fullNameInput = document.getElementById('ob-fullname');
    var panInput = document.getElementById('ob-pan');
    var mobileInput = document.getElementById('ob-mobile');
    var emailInput = document.getElementById('ob-email');
    var pwInput = document.getElementById('ob-password');
    var confirmInput = document.getElementById('ob-confirm');

    var ruleLength = document.querySelector('[data-pw-rule="length"]');
    var ruleTypes = document.querySelector('[data-pw-rule="types"]');
    var ruleNoEmail = document.querySelector('[data-pw-rule="no-email"]');

    function evaluatePasswordRules() {
      var pw = pwInput ? pwInput.value : '';
      var emailVal = emailInput ? emailInput.value.trim().toLowerCase() : '';
      var emailLocal = emailVal.indexOf('@') > 0 ? emailVal.split('@')[0] : emailVal;

      var hasLength = pw.length >= 8 && pw.length <= 15;
      var typeCount = 0;
      if (/[a-z]/.test(pw)) typeCount += 1;
      if (/[A-Z]/.test(pw)) typeCount += 1;
      if (/[0-9]/.test(pw)) typeCount += 1;
      if (/[^A-Za-z0-9]/.test(pw)) typeCount += 1;
      var hasThreeTypes = typeCount >= 3;
      var noEmailName = pw.length > 0 && (emailLocal.length < 3 || pw.toLowerCase().indexOf(emailLocal) === -1);

      if (ruleLength) ruleLength.classList.toggle('is-met', hasLength);
      if (ruleTypes) ruleTypes.classList.toggle('is-met', hasThreeTypes);
      if (ruleNoEmail) ruleNoEmail.classList.toggle('is-met', noEmailName);

      return hasLength && hasThreeTypes && noEmailName;
    }

    if (pwInput) pwInput.addEventListener('input', evaluatePasswordRules);
    if (emailInput) emailInput.addEventListener('input', evaluatePasswordRules);

    if (step1Form) {
      step1Form.addEventListener('submit', function (e) {
        e.preventDefault();
        var valid = true;

        valid = setFieldError(fullNameInput, 'ob-fullname-err', fullNameInput.value.trim() ? '' : 'Please enter your full name.') && valid;

        var panVal = panInput.value.trim().toUpperCase();
        panInput.value = panVal;
        if (!panRegex.test(panVal) || panVal.charAt(3) !== 'P') {
          valid = setFieldError(panInput, 'ob-pan-err', 'Enter a valid individual PAN (4th letter must be P, e.g. ABCPD1234F).') && valid;
        } else {
          setFieldError(panInput, 'ob-pan-err', '');
        }

        valid = setFieldError(mobileInput, 'ob-mobile-err', /^[0-9]{10}$/.test(mobileInput.value.trim()) ? '' : 'Enter a valid 10-digit mobile number.') && valid;
        valid = setFieldError(emailInput, 'ob-email-err', emailRegex.test(emailInput.value.trim()) ? '' : 'Enter a valid email address.') && valid;
        valid = setFieldError(pwInput, 'ob-password-err', evaluatePasswordRules() ? '' : 'Password must meet all requirements below.') && valid;
        valid = setFieldError(confirmInput, 'ob-confirm-err', (confirmInput.value && confirmInput.value === pwInput.value) ? '' : 'Passwords do not match.') && valid;

        if (valid) {
          formData.fullName = fullNameInput.value.trim();
          formData.individualPan = panVal;
          formData.mobile = mobileInput.value.trim();
          formData.email = emailInput.value.trim();
          formData.password = pwInput.value;
          goToStep(2);
        }
      });
    }

    // Step 2
    var step2Form = document.getElementById('onboarding-step-2');
    var btypeInput = document.getElementById('ob-btype');
    var bcatInput = document.getElementById('ob-bcat');
    var companyInput = document.getElementById('ob-company');
    var bpanInput = document.getElementById('ob-bpan');
    var gstinInput = document.getElementById('ob-gstin');
    var cinGroup = document.getElementById('ob-cin-group');
    var cinInput = document.getElementById('ob-cin');
    var addressInput = document.getElementById('ob-address');
    var cityInput = document.getElementById('ob-city');
    var stateInput = document.getElementById('ob-state');
    var pinInput = document.getElementById('ob-pin');

    var companyTypes = ['private_limited', 'public_limited', 'opc'];

    if (btypeInput && cinGroup) {
      btypeInput.addEventListener('change', function () {
        var needsCin = companyTypes.indexOf(btypeInput.value) !== -1;
        cinGroup.style.display = needsCin ? 'block' : 'none';
        if (!needsCin) setFieldError(cinInput, 'ob-cin-err', '');
      });
    }

    if (step2Form) {
      step2Form.addEventListener('submit', function (e) {
        e.preventDefault();
        var valid = true;

        valid = setFieldError(btypeInput, 'ob-btype-err', btypeInput.value ? '' : 'Select a business type.') && valid;
        valid = setFieldError(bcatInput, 'ob-bcat-err', bcatInput.value ? '' : 'Select a business category.') && valid;
        valid = setFieldError(companyInput, 'ob-company-err', companyInput.value.trim() ? '' : 'Enter your legal business name.') && valid;

        var bpanVal = bpanInput.value.trim().toUpperCase();
        bpanInput.value = bpanVal;
        valid = setFieldError(bpanInput, 'ob-bpan-err', panRegex.test(bpanVal) ? '' : 'Enter a valid 10-character Business PAN.') && valid;

        var gstinVal = gstinInput.value.trim().toUpperCase();
        gstinInput.value = gstinVal;
        if (gstinVal) {
          if (!gstinRegex.test(gstinVal)) {
            valid = setFieldError(gstinInput, 'ob-gstin-err', 'Enter a valid 15-character GSTIN.') && valid;
          } else if (bpanVal && gstinVal.slice(2, 12) !== bpanVal) {
            valid = setFieldError(gstinInput, 'ob-gstin-err', 'GSTIN characters 3\u201312 must match Business PAN.') && valid;
          } else {
            setFieldError(gstinInput, 'ob-gstin-err', '');
          }
        } else {
          setFieldError(gstinInput, 'ob-gstin-err', '');
        }

        if (companyTypes.indexOf(btypeInput.value) !== -1) {
          valid = setFieldError(cinInput, 'ob-cin-err', cinInput.value.trim().length >= 15 ? '' : 'Enter a valid CIN for company entities.') && valid;
        }

        valid = setFieldError(addressInput, 'ob-address-err', addressInput.value.trim() ? '' : 'Enter your registered address.') && valid;
        valid = setFieldError(cityInput, 'ob-city-err', cityInput.value.trim() ? '' : 'Enter city.') && valid;
        valid = setFieldError(stateInput, 'ob-state-err', stateInput.value.trim() ? '' : 'Enter state.') && valid;
        valid = setFieldError(pinInput, 'ob-pin-err', /^[0-9]{6}$/.test(pinInput.value.trim()) ? '' : 'Enter a valid 6-digit PIN code.') && valid;

        if (valid) {
          formData.businessType = btypeInput.value;
          formData.companyName = companyInput.value.trim();
          formData.businessPan = bpanVal;
          formData.city = cityInput.value.trim();
          formData.state = stateInput.value.trim();
          goToStep(3);
        }
      });
    }

    // Step 3
    var step3Form = document.getElementById('onboarding-step-3');
    var holderInput = document.getElementById('ob-holder');
    var bankInput = document.getElementById('ob-bank');
    var acctInput = document.getElementById('ob-acct');
    var acctConfirmInput = document.getElementById('ob-acct-confirm');
    var ifscInput = document.getElementById('ob-ifsc');
    var volumeInput = document.getElementById('ob-volume');
    var atvInput = document.getElementById('ob-atv');
    var txCountInput = document.getElementById('ob-txcount');
    var integrationInput = document.getElementById('ob-integration');
    var descInput = document.getElementById('ob-desc');

    if (step3Form) {
      step3Form.addEventListener('submit', function (e) {
        e.preventDefault();
        var valid = true;

        valid = setFieldError(holderInput, 'ob-holder-err', holderInput.value.trim() ? '' : 'Enter account holder name.') && valid;
        valid = setFieldError(bankInput, 'ob-bank-err', bankInput.value.trim() ? '' : 'Enter bank name.') && valid;

        var acctVal = acctInput.value.trim();
        valid = setFieldError(acctInput, 'ob-acct-err', /^[0-9]{9,18}$/.test(acctVal) ? '' : 'Enter a 9\u201318 digit account number.') && valid;
        valid = setFieldError(acctConfirmInput, 'ob-acct-confirm-err', (acctConfirmInput.value.trim() === acctVal && acctVal) ? '' : 'Account numbers do not match.') && valid;

        var ifscVal = ifscInput.value.trim().toUpperCase();
        ifscInput.value = ifscVal;
        valid = setFieldError(ifscInput, 'ob-ifsc-err', ifscRegex.test(ifscVal) ? '' : 'Enter a valid 11-character IFSC (e.g. HDFC0001234).') && valid;

        valid = setFieldError(volumeInput, 'ob-volume-err', volumeInput.value ? '' : 'Select expected monthly volume.') && valid;
        valid = setFieldError(atvInput, 'ob-atv-err', Number(atvInput.value) > 0 ? '' : 'Enter average transaction value.') && valid;
        valid = setFieldError(txCountInput, 'ob-txcount-err', Number(txCountInput.value) > 0 ? '' : 'Enter expected monthly transactions.') && valid;
        valid = setFieldError(integrationInput, 'ob-integration-err', integrationInput.value ? '' : 'Select an integration type.') && valid;

        var checkedMethods = Array.prototype.slice.call(
          step3Form.querySelectorAll('input[name="payment_methods"]:checked')
        ).map(function (cb) { return cb.value; });

        valid = setFieldError(null, 'ob-methods-err', checkedMethods.length > 0 ? '' : 'Select at least one payment method.') && valid;
        valid = setFieldError(descInput, 'ob-desc-err', descInput.value.trim() ? '' : 'Provide a brief business description.') && valid;

        var termsCheckbox = document.getElementById('ob-terms');
        valid = setFieldError(termsCheckbox, 'ob-terms-err', (termsCheckbox && termsCheckbox.checked) ? '' : 'Please confirm accuracy and accept the Terms & Conditions and Privacy Policy.') && valid;

        if (valid) {
          formData.bankName = bankInput.value.trim();
          formData.ifsc = ifscVal;
          formData.integrationType = integrationInput.value;
          formData.paymentMethods = checkedMethods;

          // Static frontend: do not store passwords or bank details in browser localStorage

          var summaryEl = document.querySelector('[data-application-summary]');
          if (summaryEl) {
            summaryEl.innerHTML =
              '<div class="step-summary-item"><span>Applicant</span><strong>' + formData.fullName + '</strong></div>' +
              '<div class="step-summary-item"><span>Email</span><strong>' + formData.email + '</strong></div>' +
              '<div class="step-summary-item"><span>Business</span><strong>' + formData.companyName + '</strong></div>' +
              '<div class="step-summary-item"><span>Location</span><strong>' + formData.city + ', ' + formData.state + '</strong></div>' +
              '<div class="step-summary-item"><span>Settlement Bank</span><strong>' + formData.bankName + ' (' + formData.ifsc + ')</strong></div>' +
              '<div class="step-summary-item"><span>Payment Methods</span><strong>' + formData.paymentMethods.join(', ').toUpperCase() + '</strong></div>';
          }

          goToStep(4);
        }
      });
    }

    stepperRoot.querySelectorAll('[data-step-prev]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var prev = Number(btn.getAttribute('data-step-prev'));
        if (prev) goToStep(prev);
      });
    });
  }

  /* ------------------------------------------------------------------------
     7. Sign-In Validation & Session Redirect
     ------------------------------------------------------------------------ */
  var signInForm = document.getElementById('signin-form');
  if (signInForm) {
    var siEmail = document.getElementById('si-email');
    var siPassword = document.getElementById('si-password');
    var siStatus = document.getElementById('signin-status');

    signInForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var valid = true;

      var emailVal = siEmail.value.trim();
      var pwVal = siPassword.value;
      valid = setFieldError(siEmail, 'si-email-err', emailRegex.test(emailVal) ? '' : 'Enter a valid email address.') && valid;
      valid = setFieldError(siPassword, 'si-password-err', pwVal ? '' : 'Enter your password.') && valid;

      if (!valid) return;

      // Static frontend: do not read or verify passwords from browser localStorage
      if (siStatus) {
        siStatus.className = 'form-status-banner is-visible form-status-banner--info';
        siStatus.textContent = 'Sign-in requires a connected BankU PG server. No credentials are stored or verified in this browser.';
      }
    });
  }

  /* ------------------------------------------------------------------------
     8. Authenticated Merchant Workspace (dashboard.html)
     ------------------------------------------------------------------------ */
  var workspaceApp = document.querySelector('[data-workspace-app]');
  if (workspaceApp) {
    var session = null;
    try {
      session = JSON.parse(localStorage.getItem('bankupg_session') || 'null');
    } catch (err) {
      session = null;
    }

    if (!session || !session.email) {
      window.location.href = 'signin.html';
      return;
    }

    var companyName = session.companyName || 'Melroy Ventures Private Limited';
    var fullName = session.fullName || session.email;
    var bankText = (session.bankName || 'HDFC Bank') + ' (' + (session.ifsc || 'HDFC0001234') + ')';

    document.querySelectorAll('[data-ws-company], [data-ws-company-hero], [data-ws-company-acc]').forEach(function (el) {
      el.textContent = companyName;
    });
    document.querySelectorAll('[data-ws-fullname]').forEach(function (el) { el.textContent = fullName; });
    document.querySelectorAll('[data-ws-user-email]').forEach(function (el) { el.textContent = session.email; });
    document.querySelectorAll('[data-ws-bank], [data-ws-bank-acc]').forEach(function (el) { el.textContent = bankText; });
    document.querySelectorAll('[data-ws-mobile]').forEach(function (el) { el.textContent = session.mobile || '+91 9876543210'; });
    document.querySelectorAll('[data-ws-address]').forEach(function (el) { el.textContent = session.address || 'Registered Business Address'; });

    var avatarEl = document.querySelector('[data-ws-avatar]');
    var avatarLgEl = document.querySelector('[data-ws-avatar-lg]');
    if (avatarEl) avatarEl.textContent = companyName.charAt(0).toUpperCase();
    if (avatarLgEl) avatarLgEl.textContent = fullName.charAt(0).toUpperCase();

    document.querySelectorAll('[data-ws-signout]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        try { localStorage.removeItem('bankupg_session'); } catch (err) {}
        window.location.href = 'signin.html';
      });
    });

    var topbarTabsEl = document.querySelector('[data-topbar-tabs]');
    var tabButtons = document.querySelectorAll('[data-dash-tab]');
    var dashViews = document.querySelectorAll('[data-dash-view]');
    var currentActivityFilter = 'Collections';

    var tabSubConfig = {
      overview: [{ label: 'Overview', key: 'overview' }],
      payouts: [
        { label: 'Send money', key: 'payouts:send' },
        { label: 'Beneficiaries', key: 'payouts:beneficiaries' },
        { label: 'Add beneficiary', key: 'payouts:add-ben' }
      ],
      activity: [
        { label: 'Collections', key: 'act:Collections' },
        { label: 'Payout IMPS', key: 'act:Payout IMPS' },
        { label: 'Settlements', key: 'act:Settlements' },
        { label: 'Ledger', key: 'act:Ledger' },
        { label: 'Chargebacks', key: 'act:Chargebacks' }
      ],
      qr: [{ label: 'QR Generate', key: 'qr' }],
      connect: [
        { label: 'API credentials', key: 'connect:credentials' },
        { label: 'Allowed IPs', key: 'connect:ips' },
        { label: 'Callbacks', key: 'connect:callbacks' }
      ],
      guides: [
        { label: 'Collection API', key: 'guide:collection' },
        { label: 'Payout API', key: 'guide:payout' },
        { label: 'Payout IMPS API', key: 'guide:imps' }
      ],
      account: [
        { label: 'Business profile', key: 'account:profile' },
        { label: 'Change password', key: 'account:password' },
        { label: 'Pricing', key: 'account:pricing' },
        { label: 'Legal info', key: 'account:legal' }
      ],
      help: [{ label: 'Help & support', key: 'help' }]
    };

    function activateSubView(subKey) {
      if (!subKey) return;
      if (subKey.indexOf('act:') === 0) {
        currentActivityFilter = subKey.slice(4);
        renderActivity();
        return;
      }
      var prefix = subKey.split(':')[0];
      document.querySelectorAll('[data-dash-view="' + prefix + '"] [data-subview]').forEach(function (sv) {
        sv.classList.toggle('is-active', sv.getAttribute('data-subview') === subKey);
      });
      if (prefix === 'connect') {
        document.querySelectorAll('.connect-step-btn').forEach(function (b) {
          b.classList.toggle('is-active', b.getAttribute('data-switch-sub') === subKey);
        });
      }
    }

    function renderTopbarTabs(tabName, activeSubKey) {
      if (!topbarTabsEl) return;
      var items = tabSubConfig[tabName] || [{ label: tabName, key: tabName }];
      topbarTabsEl.innerHTML = '';
      items.forEach(function (item, idx) {
        var btn = document.createElement('button');
        btn.type = 'button';
        var isActive = activeSubKey ? item.key === activeSubKey : idx === 0;
        btn.className = 'dash-subtab-btn' + (isActive ? ' is-active' : '');
        btn.textContent = item.label;
        btn.addEventListener('click', function () {
          topbarTabsEl.querySelectorAll('.dash-subtab-btn').forEach(function (b) {
            b.classList.remove('is-active');
          });
          btn.classList.add('is-active');
          activateSubView(item.key);
        });
        topbarTabsEl.appendChild(btn);
      });
    }

    function switchDashTab(tabName, subSuffix) {
      tabButtons.forEach(function (btn) {
        btn.classList.toggle('is-active', btn.getAttribute('data-dash-tab') === tabName);
      });
      dashViews.forEach(function (view) {
        view.classList.toggle('is-active', view.getAttribute('data-dash-view') === tabName);
      });
      var fullSubKey = subSuffix ? (tabName + ':' + subSuffix) : null;
      renderTopbarTabs(tabName, fullSubKey);
      if (fullSubKey) {
        activateSubView(fullSubKey);
      } else if (tabSubConfig[tabName] && tabSubConfig[tabName][0]) {
        activateSubView(tabSubConfig[tabName][0].key);
      }
    }

    tabButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchDashTab(btn.getAttribute('data-dash-tab'));
      });
    });

    document.querySelectorAll('[data-dash-goto]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchDashTab(btn.getAttribute('data-dash-goto'), btn.getAttribute('data-goto-sub'));
      });
    });

    document.querySelectorAll('[data-switch-sub]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-switch-sub');
        var tab = key.split(':')[0];
        switchDashTab(tab, key.split(':')[1]);
      });
    });

    var cycleBtn = document.querySelector('[data-cycle-change]');
    var cycleEl = document.querySelector('[data-settlement-cycle]');
    var cycles = ['T+1', 'T+2', 'Instant'];
    var cycleIdx = 0;
    if (cycleBtn && cycleEl) {
      cycleBtn.addEventListener('click', function () {
        cycleIdx = (cycleIdx + 1) % cycles.length;
        cycleEl.textContent = cycles[cycleIdx];
      });
    }

    /* Transactions & Metrics */
    var defaultTxs = [
      {
        date: '03 Dec 2026',
        time: '05:20:45 PM',
        orderId: 'QR-e1cd5273d0b6e8ed68c1cad775f9ab12',
        utr: '-',
        txnId: 'IRUZ6YYAP1796298645204',
        type: 'Collection',
        amount: 500,
        surcharge: 0,
        reserve: 0,
        settlement: 0,
        payer: 'Name not provided',
        vpa: 'VPA: Not provided',
        status: 'Confirmed'
      }
    ];

    var txs = defaultTxs;
    try {
      var storedTxs = JSON.parse(localStorage.getItem('bankupg_transactions') || 'null');
      if (Array.isArray(storedTxs) && storedTxs.length) txs = storedTxs;
    } catch (err) {
      txs = defaultTxs;
    }

    function formatInr(num) {
      return '\u20B9' + Number(num).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    function renderOverviewMetrics() {
      var totalCol = 0;
      var totalPay = 0;
      var colCount = 0;
      var payCount = 0;

      txs.forEach(function (tx) {
        if (tx.type === 'Collection') {
          totalCol += Number(tx.amount);
          colCount += 1;
        } else {
          totalPay += Number(tx.amount);
          payCount += 1;
        }
      });

      var balance = Math.max(0, totalCol - totalPay);
      document.querySelectorAll('[data-stat-collections]').forEach(function (el) { el.textContent = formatInr(totalCol); });
      document.querySelectorAll('[data-stat-balance], [data-stat-balance-inline]').forEach(function (el) { el.textContent = formatInr(balance); });
      document.querySelectorAll('[data-metric-success-col]').forEach(function (el) { el.textContent = formatInr(totalCol); });
      document.querySelectorAll('[data-metric-settled]').forEach(function (el) { el.textContent = formatInr(totalPay); });
      document.querySelectorAll('[data-metric-unsettled]').forEach(function (el) { el.textContent = formatInr(balance); });
      document.querySelectorAll('[data-stat-payouts]').forEach(function (el) { el.textContent = formatInr(totalPay); });
      document.querySelectorAll('[data-metric-col-rate]').forEach(function (el) { el.textContent = colCount > 0 ? '100%' : '\u2014'; });
      document.querySelectorAll('[data-metric-pay-rate]').forEach(function (el) { el.textContent = payCount > 0 ? '100%' : '\u2014'; });
    }

    function renderActivity() {
      var txBody = document.querySelector('[data-ws-tx-body]');
      var countEl = document.querySelector('[data-act-count]');
      if (!txBody) return;

      var query = (document.getElementById('act-search') ? document.getElementById('act-search').value.trim().toLowerCase() : '');
      var statusFilter = (document.getElementById('act-status') ? document.getElementById('act-status').value : 'all');

      var filtered = txs.filter(function (tx) {
        if (currentActivityFilter === 'Collections' && tx.type !== 'Collection') return false;
        if (currentActivityFilter === 'Payout IMPS' && tx.type !== 'Payout') return false;
        if (currentActivityFilter === 'Chargebacks') return false;
        if (statusFilter !== 'all' && tx.status !== statusFilter) return false;
        if (query) {
          var hay = (tx.orderId + ' ' + tx.txnId + ' ' + tx.utr + ' ' + tx.payer).toLowerCase();
          if (hay.indexOf(query) === -1) return false;
        }
        return true;
      });

      txBody.innerHTML = '';
      if (filtered.length === 0) {
        txBody.innerHTML = '<tr><td colspan="9" style="text-align:center;color:var(--text-muted);padding:24px;">No records found for this filter.</td></tr>';
      } else {
        filtered.forEach(function (tx) {
          var orderId = tx.orderId || tx.ref || '-';
          var dateStr = tx.date || '04 Dec 2026';
          var timeStr = tx.time || '';
          var utrStr = tx.utr || '-';
          var txnStr = tx.txnId || '-';
          var payerStr = tx.payer || tx.party || 'Name not provided';
          var vpaStr = tx.vpa || tx.type || '';
          var tr = document.createElement('tr');
          tr.innerHTML =
            '<td><strong>' + dateStr + '</strong><br><span style="font-size:11px;color:var(--text-muted);">' + timeStr + '</span></td>' +
            '<td style="max-width:170px;word-break:break-all;font-weight:600;">' + orderId + '</td>' +
            '<td>' + utrStr + '</td>' +
            '<td style="font-size:11.5px;">' + txnStr + '</td>' +
            '<td><strong>' + formatInr(tx.amount) + '</strong></td>' +
            '<td>' + formatInr(tx.surcharge || 0) + '</td>' +
            '<td>' + formatInr(tx.reserve || 0) + '</td>' +
            '<td>' + formatInr(tx.settlement || 0) + '</td>' +
            '<td><strong>' + payerStr + '</strong><br><span style="font-size:11px;color:var(--text-muted);">' + vpaStr + '</span></td>';
          txBody.appendChild(tr);
        });
      }
      if (countEl) {
        countEl.textContent = filtered.length ? ('1-' + filtered.length + ' of ' + filtered.length + ' records') : '0 records';
      }
    }

    renderOverviewMetrics();
    renderActivity();

    var actFilterBtn = document.getElementById('act-filter-btn');
    var actSearchInput = document.getElementById('act-search');
    if (actFilterBtn) actFilterBtn.addEventListener('click', renderActivity);
    if (actSearchInput) actSearchInput.addEventListener('input', renderActivity);

    var csvBtn = document.getElementById('act-csv-btn');
    if (csvBtn) {
      csvBtn.addEventListener('click', function () {
        var rows = [['Date', 'Order ID', 'UTR', 'Txn ID', 'Type', 'Amount', 'Status']];
        txs.forEach(function (tx) {
          rows.push([tx.date, tx.orderId, tx.utr, tx.txnId, tx.type, tx.amount, tx.status]);
        });
        var csvContent = rows.map(function (r) { return r.join(','); }).join('\n');
        var blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'bankupg-activity.csv';
        a.click();
        URL.revokeObjectURL(url);
      });
    }

    /* Beneficiaries & Payouts */
    var beneficiaries = [];
    try {
      beneficiaries = JSON.parse(localStorage.getItem('bankupg_beneficiaries') || '[]');
    } catch (err) {
      beneficiaries = [];
    }

    function renderBeneficiaries() {
      var selectEl = document.getElementById('po-ben');
      var tbodyEl = document.querySelector('[data-ben-tbody]');
      if (selectEl) {
        selectEl.innerHTML = '<option value="">Select beneficiary</option>';
        beneficiaries.forEach(function (b, idx) {
          var opt = document.createElement('option');
          opt.value = String(idx);
          opt.textContent = b.name + ' (' + b.bank + ' - ' + b.ifsc + ')';
          selectEl.appendChild(opt);
        });
      }
      if (tbodyEl) {
        tbodyEl.innerHTML = '';
        if (beneficiaries.length === 0) {
          tbodyEl.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:20px;">No beneficiaries added yet.</td></tr>';
        } else {
          beneficiaries.forEach(function (b) {
            var tr = document.createElement('tr');
            tr.innerHTML =
              '<td><strong>' + b.name + '</strong></td>' +
              '<td>' + b.bank + '</td>' +
              '<td>' + b.account + '</td>' +
              '<td>' + b.ifsc + '</td>' +
              '<td><span class="ws-badge">Verified</span></td>';
            tbodyEl.appendChild(tr);
          });
        }
      }
    }

    renderBeneficiaries();

    var benForm = document.getElementById('ws-ben-form');
    if (benForm) {
      benForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = document.getElementById('ben-name').value.trim();
        var bank = document.getElementById('ben-bank').value.trim();
        var acct = document.getElementById('ben-acct').value.trim();
        var ifsc = document.getElementById('ben-ifsc').value.trim().toUpperCase();
        if (!name || !bank || !acct || !ifsc) return;

        beneficiaries.push({ name: name, bank: bank, account: acct, ifsc: ifsc });
        try { localStorage.setItem('bankupg_beneficiaries', JSON.stringify(beneficiaries)); } catch (err) {}
        benForm.reset();
        renderBeneficiaries();
        switchDashTab('payouts', 'send');
      });
    }

    var payoutForm = document.getElementById('ws-payout-form');
    var payoutStatus = document.getElementById('payout-status');
    if (payoutForm) {
      payoutForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var benIdx = document.getElementById('po-ben').value;
        var amt = Number(document.getElementById('po-amount').value);
        var mode = document.getElementById('po-mode').value;
        if (benIdx === '' || !(amt > 0)) {
          if (payoutStatus) {
            payoutStatus.className = 'form-status-banner is-visible form-status-banner--info';
            payoutStatus.textContent = 'Select a beneficiary and enter a valid amount in INR.';
          }
          return;
        }
        var ben = beneficiaries[Number(benIdx)];
        txs.unshift({
          date: '04 Dec 2026',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          orderId: 'PO-' + Math.floor(10000000 + Math.random() * 89999999),
          utr: 'UTR' + Math.floor(100000000 + Math.random() * 899999999),
          txnId: 'TXN' + Date.now(),
          type: 'Payout',
          amount: amt,
          surcharge: 0,
          reserve: 0,
          settlement: amt,
          payer: ben ? ben.name : 'Beneficiary',
          vpa: mode + ' · ' + (ben ? ben.ifsc : ''),
          status: 'Processed'
        });
        try { localStorage.setItem('bankupg_transactions', JSON.stringify(txs)); } catch (err) {}
        renderOverviewMetrics();
        renderActivity();
        payoutForm.reset();
        if (payoutStatus) {
          payoutStatus.className = 'form-status-banner is-visible form-status-banner--success';
          payoutStatus.textContent = 'Payout of ' + formatInr(amt) + ' via ' + mode + ' submitted successfully.';
        }
      });
    }

    /* QR Generate */
    var qrForm = document.getElementById('ws-qr-form');
    var qrEmpty = document.querySelector('[data-qr-empty]');
    var qrResult = document.querySelector('[data-qr-result]');
    var qrAmtLabel = document.querySelector('[data-qr-amount-label]');
    var qrOrderLabel = document.querySelector('[data-qr-order-label]');
    var qrSimBtn = document.querySelector('[data-qr-simulate]');
    var lastQrData = null;

    if (qrForm) {
      qrForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var amt = Number(document.getElementById('qr-amount').value) || 500;
        var custName = document.getElementById('qr-name').value.trim() || 'Name not provided';
        var orderId = 'QR-' + Math.random().toString(16).slice(2, 18);
        lastQrData = { amt: amt, custName: custName, orderId: orderId };

        if (qrEmpty) qrEmpty.style.display = 'none';
        if (qrResult) qrResult.style.display = 'block';
        if (qrAmtLabel) qrAmtLabel.textContent = formatInr(amt);
        if (qrOrderLabel) qrOrderLabel.textContent = 'Order ID: ' + orderId;
      });
    }

    if (qrSimBtn) {
      qrSimBtn.addEventListener('click', function () {
        if (!lastQrData) return;
        txs.unshift({
          date: '04 Dec 2026',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          orderId: lastQrData.orderId,
          utr: 'UTR' + Math.floor(100000000 + Math.random() * 899999999),
          txnId: 'IRUZ' + Date.now(),
          type: 'Collection',
          amount: lastQrData.amt,
          surcharge: 0,
          reserve: 0,
          settlement: lastQrData.amt,
          payer: lastQrData.custName,
          vpa: 'UPI QR · Confirmed',
          status: 'Confirmed'
        });
        try { localStorage.setItem('bankupg_transactions', JSON.stringify(txs)); } catch (err) {}
        renderOverviewMetrics();
        renderActivity();
        switchDashTab('activity', 'Collections');
      });
    }

    /* Connect: Create Key, Allowed IPs, Callbacks */
    var createKeyForm = document.getElementById('ws-create-key-form');
    var keyStatus = document.getElementById('connect-key-status');
    var credsEmpty = document.querySelector('[data-creds-empty]');
    var credsList = document.querySelector('[data-creds-list]');

    if (createKeyForm) {
      createKeyForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var pw = document.getElementById('conn-pw').value;
        if (!pw) return;
        var secret = 'sk_live_banku_' + Math.random().toString(36).slice(2, 14);
        if (credsEmpty) credsEmpty.style.display = 'none';
        if (credsList) {
          credsList.style.display = 'block';
          credsList.innerHTML =
            '<div class="ws-key-box"><span>Client ID: <strong>MID044912518386</strong></span></div>' +
            '<div class="ws-key-box"><span>Secret Key: <strong>' + secret + '</strong></span></div>';
        }
        if (keyStatus) {
          keyStatus.className = 'form-status-banner is-visible form-status-banner--success';
          keyStatus.textContent = 'New production Secret Key generated.';
        }
        createKeyForm.reset();
      });
    }

    var ipForm = document.getElementById('ws-ip-form');
    var ipList = document.querySelector('[data-ip-list]');
    if (ipForm && ipList) {
      ipForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var ip = document.getElementById('conn-ip').value.trim();
        if (!ip) return;
        var li = document.createElement('li');
        li.style.padding = '6px 0';
        li.textContent = ip + ' (Allowed)';
        ipList.appendChild(li);
        ipForm.reset();
      });
    }

    var cbForm = document.getElementById('ws-cb-form');
    if (cbForm) {
      cbForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var url = document.getElementById('conn-cb-url').value.trim();
        if (url) {
          try { localStorage.setItem('bankupg_webhook', url); } catch (err) {}
          alert('Webhook URL saved: ' + url);
        }
      });
    }

    /* API Guides Chapter Switcher */
    document.querySelectorAll('[data-chapter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('[data-chapter]').forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
      });
    });

    /* Account: Change Password */
    var changePwForm = document.getElementById('ws-change-pw-form');
    var accPwStatus = document.getElementById('acc-pw-status');
    if (changePwForm) {
      changePwForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var cur = document.getElementById('acc-cur-pw').value;
        var nw = document.getElementById('acc-new-pw').value;
        var conf = document.getElementById('acc-conf-pw').value;

        if (!cur || nw.length < 12 || nw !== conf || nw === cur) {
          if (accPwStatus) {
            accPwStatus.className = 'form-status-banner is-visible form-status-banner--info';
            accPwStatus.textContent = 'New password must be at least 12 characters, match confirmation, and differ from current password.';
          }
          return;
        }
        if (accPwStatus) {
          accPwStatus.className = 'form-status-banner is-visible form-status-banner--success';
          accPwStatus.textContent = 'Password updated successfully.';
        }
        changePwForm.reset();
      });
    }
  }

  /* ------------------------------------------------------------------------
     9. Legal Centre Full Policies & /legal/* Routing
     ------------------------------------------------------------------------ */
  var legalRoot = document.querySelector('[data-legal-centre]');
  if (legalRoot) {
    var LEGAL_DOCS = {
      'terms': {
        pageTitle: 'Terms of Service \u00b7 Indian',
        title: 'Terms of Service',
        subtitle: 'These terms govern business access to the BankU PG website, merchant portal and approved payment-operations services.',
        effective: 'Effective: 26 October 2026',
        sections: [
          {
            h: '01 Agreement and eligibility',
            p: ['These terms apply between BankU Private Limited ("BankU PG") and the business applying for or using the service. The applicant must be legally capable and authorised to bind the named business. Signup is an application, not an assurance of approval or activation. These website terms operate with the signed Merchant Agreement, Commercial Schedule and applicable policies; signed account documents prevail for account-specific commercial terms.']
          },
          {
            h: '02 BankU PG\u2019s role and service availability',
            p: ['BankU PG provides a technology and operations interface for capabilities approved and activated for a merchant. Depending on the account, these may include UPI collection, supported payment methods, payment links, dashboards, reports, reconciliation, refund initiation, payment-status tracking and approved business payouts. Processing, holding and settlement of funds may be performed by the relevant bank or payment partner under its arrangements.'],
            callout: {
              title: 'No bank or regulatory-status claim',
              text: 'BankU PG is not represented as a bank, deposit-taking institution or authorised payment aggregator unless that status is independently established. A partner\u2019s licence or authorisation is not BankU PG\u2019s authorisation. Partner names, logos and regulatory descriptions will be published only after the relationship and permission are verified.'
            }
          },
          {
            h: '03 Onboarding and ongoing review',
            p: ['Activation depends on complete KYC information, business eligibility, risk assessment, service availability and relevant partner approval. BankU PG or the responsible partner may request updated information when ownership, products, websites, transaction patterns or risk factors change. Service availability may vary by merchant category, KYC status and partner eligibility.']
          },
          {
            h: '04 Account security and instructions',
            ul: [
              'Keep passwords, client IDs, encrypted keys, secret keys and devices secure.',
              'Use production API credentials only from protected server environments.',
              'Maintain accurate business, callback, server-IP and authorised-user information.',
              'Submit complete, accurate and authorised payer, beneficiary and transaction instructions.',
              'Use stable references and verify final status before retrying an uncertain transaction.',
              'Notify BankU PG promptly of suspected compromise or unauthorised activity.'
            ]
          },
          {
            h: '05 Pricing, taxes and limits',
            p: ['Setup, subscription, transaction, payout, refund and dispute-related charges, if applicable, must be disclosed in the written Commercial Schedule before activation. Applicable GST and statutory taxes will be shown separately on invoices. Limits depend on payment-network rules, banking arrangements, merchant KYC and risk assessment and will be communicated at activation or through the applicable merchant interface. No undisclosed fee may be imposed.']
          },
          {
            h: '06 Settlement, cut-offs, holds and reserves',
            p: ['Settlement follows the signed Merchant Agreement and the processing partner\u2019s approved arrangement. Account-specific cycles and cut-off times are communicated in signed documents or the merchant interface; no universal or instant settlement promise is made. A reserve, delayed settlement or hold must have a basis in the agreement, network rules or law. Where disclosure is permitted, the reason, review process and release conditions will be communicated. Nothing creates an unrestricted right to retain merchant funds indefinitely.']
          },
          {
            h: '07 Refunds, failures and disputes',
            p: ['Refunds, failed-transaction reversals and chargebacks are governed by the Refund & Cancellation Policy, applicable consumer rights, payment-system rules and the relevant provider process. Merchant refund obligations are not replaced by BankU PG procedures. Merchants must retain invoices, fulfilment evidence, customer communications and other records required to respond to a dispute.']
          },
          {
            h: '08 Restricted business and conduct',
            p: ['BankU PG may be used only for the approved business, products, website and transaction purpose. Illegal activity, undisclosed collection for another merchant, transaction laundering, deceptive schemes, prohibited goods and attempts to evade limits or security controls are forbidden. The Restricted Business Policy forms part of these terms.']
          },
          {
            h: '09 Availability, partners and communication',
            p: ['Availability can be affected by maintenance, payment-network events, banking downtime, legal instructions or events beyond reasonable control. A partner disruption does not automatically remove applicable communication, reconciliation, dispute-handling or resolution obligations. BankU PG will coordinate with the responsible processor or bank where appropriate without representing third-party services as its own authorisation.']
          },
          {
            h: '10 Suspension and termination',
            p: ['Access may be restricted or suspended where reasonably necessary to investigate misuse, protect users, follow a partner or legal direction, address incomplete verification or manage material risk. Merchants may request closure after pending transactions, settlements, fees, disputes and lawful holds are addressed. Record-retention and surviving contractual duties continue where applicable.']
          },
          {
            h: '11 Liability',
            p: ['Each party remains responsible for its contractual obligations, breaches and resulting liability under applicable law. Any limitation or exclusion must be clearly stated in the signed Merchant Agreement. A service-fee cap will not exclude or reduce merchant settlements or customer refunds otherwise payable. Fraud, wilful misconduct and liabilities that cannot legally be excluded remain outside an inappropriate exclusion or cap.']
          },
          {
            h: '12 Governing law and dispute resolution',
            p: ['These proposed terms are governed by the laws of India. Subject to applicable law and competent courts, jurisdiction is Delhi. Parties should first attempt written resolution and mutual discussion. For B2B merchant disputes, arbitration applies only where expressly included in the signed agreement: a sole impartial arbitrator appointed jointly, under the Arbitration and Conciliation Act, 1996, with seat in New Delhi and proceedings in English. If appointment cannot be agreed, the statutory appointment process applies. Consumer rights, regulatory remedies and non-waivable protections remain unaffected.']
          }
        ]
      },
      'privacy': {
        pageTitle: 'Privacy Policy \u00b7 Indian',
        title: 'Privacy Policy',
        subtitle: 'This policy explains how BankU PG collects, uses, shares, protects and retains personal and business information.',
        effective: 'Effective: 26 October 2026',
        sections: [
          {
            h: '01 Scope and contact',
            p: ['This policy applies to visitors, applicants, authorised merchant users, integration contacts, beneficiaries and other people whose information is processed through BankU PG. General privacy enquiries may be sent to compliance@bankupg.com. Privacy, correction and deletion requests should be sent to Neha Gupta at neha@bankupg.com.']
          },
          {
            h: '02 Information collected',
            ul: [
              'Contact and account information, including name, business email, mobile number and authentication records.',
              'Business, ownership, authorisation, KYC, address, bank-account and supporting-document information needed for onboarding.',
              'Transaction, payer or beneficiary, settlement, refund, dispute and reconciliation records.',
              'Technical data such as IP address, browser, API request metadata, callbacks, security and audit logs.',
              'Support, compliance, grievance and account-management communications.',
              'Personal KYC records are collected through a secure submission process and are not displayed on public pages.'
            ]
          },
          {
            h: '03 Purpose and lawful use',
            p: ['Information is used only where needed for application review, service delivery, authentication, payment instructions, reconciliation, fraud prevention, compliance, support, disputes, security and lawful record keeping. Depending on the context, processing may be required to take pre-contract steps, perform an agreement, comply with law, protect legitimate operational interests or act on valid consent.']
          },
          {
            h: '04 Sharing',
            p: ['Information may be shared only as necessary with the actual bank or payment processor for an enabled service, identity-verification and risk providers, infrastructure and security vendors, professional advisers, auditors, authorities where legally required, or a lawful business successor. BankU PG does not sell personal information. Actual processors and allocations of responsibility must match the operative contracts.']
          },
          {
            h: '05 Retention',
            p: ['Records are retained according to applicable law, BankU PG\u2019s actual role and relevant partner obligations. Where applicable KYC or AML requirements require it, transaction records are retained for at least five years from the transaction date and identification records for at least five years after the business relationship ends. Records may be retained longer for tax, accounting, litigation, investigations or another lawful obligation. Other personal data is securely deleted or anonymised when its purpose and applicable retention requirement end.']
          },
          {
            h: '06 Privacy requests',
            p: ['After appropriate verification and subject to applicable law, an individual may request access, correction, updating or deletion, withdraw eligible consent or raise a concern. Deletion may be restricted where transaction, fraud-prevention, tax, security, investigation or legal records must be retained. BankU PG will explain an applicable restriction instead of promising immediate deletion of every record.']
          },
          {
            h: '07 Security',
            p: ['BankU PG applies safeguards appropriate to the information and service, and users must also protect their credentials, systems and devices. No internet service can guarantee absolute security. BankU PG does not claim a security certification, completed audit or particular technical control unless it has been implemented and verified.']
          },
          {
            h: '08 Cookies',
            p: ['The portal uses essential cookies for sessions, authentication and request protection. If analytics, advertising or other optional technologies are introduced, disclosures and consent controls will be updated before use where required.']
          },
          {
            h: '09 Children and sensitive data',
            p: ['BankU PG is a business service and is not intended for children. Never place passwords, OTPs, PINs, CVVs, secret keys, complete account credentials or unnecessary personal information in public fields, URLs, screenshots or client-side code.']
          },
          {
            h: '10 Updates and grievances',
            p: ['This policy may be updated when services, providers or legal obligations change. Material revisions will show a new effective date. A privacy grievance may be raised under the Grievance Redressal Policy without restricting statutory rights.']
          }
        ]
      },
      'refunds': {
        pageTitle: 'Refund & Cancellation Policy \u00b7 Indian',
        title: 'Refund & Cancellation Policy',
        subtitle: 'How successful payments, failed transactions, reversals, payouts, chargebacks and account cancellation are handled.',
        effective: 'Effective: 26 October 2026',
        sections: [
          {
            h: '01 Scope and consumer rights',
            p: ['Refunds for successful payments follow the merchant\u2019s disclosed cancellation and refund policy and applicable consumer rights. This policy does not remove a merchant\u2019s obligations or replace payment-system, bank, network or statutory requirements.']
          },
          {
            h: '02 Successful-payment refunds',
            p: ['A merchant must assess and approve a customer request under its published policy and applicable law. A refund should ordinarily return to the original payment source; payment to another account requires a permitted and verified exception process. The time required to approve and initiate a refund is separate from the time a bank or payment provider needs to credit it. BankU PG does not promise one universal credit timeline.']
          },
          {
            h: '03 References, fees and status',
            p: ['Where available, the merchant or customer will receive a refund reference and status. The treatment of original processing charges and any refund fee must be disclosed in the Commercial Schedule before activation. A merchant policy cannot remove refund rights available under applicable law.']
          },
          {
            h: '04 Failed transactions and reversals',
            p: ['If a customer is debited but the payment does not complete successfully, the applicable failed-transaction process and relevant RBI or payment-system reversal timelines apply. An ordinary merchant refund policy cannot extend or replace those requirements. Applicable compensation and complaint rights remain available. The responsible processor or bank will be coordinated with using the payment reference.']
          },
          {
            h: '05 Uncertain payments and payouts',
            p: ['A pending or uncertain status must be reconciled before a replacement payment, payout or manual refund is initiated. Customers should not be told to pay again while the original transaction remains unresolved without a clear explanation. A payout may no longer be cancellable after acceptance by the responsible provider.']
          },
          {
            h: '06 Chargebacks and disputes',
            p: ['The merchant will be notified of the dispute reason, evidence requirements and response deadline. Evidence may include invoices, order records, delivery or service-completion proof, customer communications and cancellation or refund records. Any debit or hold follows the applicable agreement and network rules. Available contest and escalation options will be explained; final outcomes remain subject to the relevant dispute process.']
          },
          {
            h: '07 Fair recovery',
            p: ['Chargeback-related fees must be disclosed in advance. BankU PG will not apply duplicate recovery for the same amount when it has already been refunded or finally resolved. A hold or reserve must have a contractual, network or legal basis and follow the review and release terms applicable to the account.']
          },
          {
            h: '08 Requesting support',
            p: ['Email compliance@bankupg.com with the transaction reference, date, amount and a concise description, plus relevant non-sensitive evidence. Never send an OTP, PIN, CVV, password, secret key or complete account credential. BankU PG will maintain the available reference and communicate material progress or required information.']
          },
          {
            h: '09 Account and service-fee cancellation',
            p: ['Any setup, subscription or platform-fee refundability is stated in the applicable Commercial Schedule. Account closure may be requested after pending transactions, balances, settlements, disputes, fees and lawful holds are addressed. Closure does not cancel instructions already submitted or remove lawful retention obligations.']
          }
        ]
      },
      'restricted-businesses': {
        pageTitle: 'Restricted Business Policy \u00b7 Indian',
        title: 'Restricted Business Policy',
        subtitle: 'The businesses and transaction activity BankU PG cannot accept, and categories that require enhanced review.',
        effective: 'Effective: 26 October 2026',
        sections: [
          {
            h: '01 Approved use only',
            p: ['Use BankU PG only for the business, website, products, customers and transaction purpose disclosed and approved during onboarding. Merchants must hold every licence, registration, consent and permission required for their activity.']
          },
          {
            h: '02 Prohibited businesses and activity',
            ul: [
              'Illegal goods or services.',
              'Fraud, money laundering, terrorist financing or sanctions evasion.',
              'Counterfeit or stolen goods and intellectual-property infringement.',
              'Ponzi schemes, pyramid schemes and deceptive investment schemes.',
              'Illegal betting, gambling and prohibited gaming.',
              'Illegal drugs, weapons and other prohibited materials.',
              'Illegal sexual content or exploitation-related material.',
              'Financial services operated without required permissions.',
              'Undisclosed collection for another merchant, unapproved sub-merchants or transaction laundering.'
            ]
          },
          {
            h: '03 Higher-risk categories',
            p: ['Crypto or virtual digital assets, forex, gaming, donations, pharmaceuticals and travel require a separate assessment and written partner approval where legally permitted. Approval does not override a legal prohibition. Service eligibility may change when the merchant\u2019s products, ownership, market, website or transaction profile changes.']
          },
          {
            h: '04 Platform and transaction integrity',
            p: ['Do not conceal the true merchant, payer, beneficiary, product or purpose; split transactions to avoid limits; submit misleading descriptions; share credentials between unrelated entities; forge callbacks; place secret keys in client-side code; probe security controls; or retry uncertain transactions without checking final status.']
          },
          {
            h: '05 Review and enforcement',
            p: ['BankU PG or the responsible partner may request information, reject an instruction, limit functionality or suspend access where reasonably necessary to investigate a violation, comply with law or provider restrictions, or protect users. The reason and a review route will be provided where legally and operationally permitted.']
          },
          {
            h: '06 Scope and reporting',
            p: ['This list is not exhaustive. Applicable laws, payment-network rules and verified partner restrictions also govern acceptance. Report suspected misuse to compliance@bankupg.com using non-sensitive evidence. Do not test a suspected vulnerability against live accounts or data without written authorisation.']
          }
        ]
      },
      'kyc-aml': {
        pageTitle: 'Merchant Onboarding & KYC \u00b7 Indian',
        title: 'Merchant Onboarding & KYC',
        subtitle: 'Business-verification information that may be securely requested before approved services are activated.',
        effective: 'Effective: 26 October 2026',
        sections: [
          {
            h: '01 Purpose and outcome',
            p: ['BankU PG and relevant partners review identity, ownership, authority, business activity and intended transactions to reduce fraud, money laundering, terrorist financing and misuse and to meet applicable requirements. Signup does not guarantee approval. Only approved and configured services become available.']
          },
          {
            h: '02 General merchant information',
            ul: [
              'Legal name, business category and business address.',
              'Applicable PAN and GST registration information.',
              'Business bank-account proof, such as a cancelled cheque or bank statement.',
              'Website, app or other verifiable evidence of business activity.',
              'Products or services, pricing, fulfilment, expected volume and average transaction value.',
              'Contact, privacy, terms and refund or cancellation policies and required business licences.'
            ]
          },
          {
            h: '03 Sole proprietorship',
            ul: [
              'Proprietor PAN and acceptable identity and address proof.',
              'Applicable business or activity proof, which may include GST, Udyam, Shop and Establishment registration or other accepted evidence.',
              'Bank-account proof establishing the connection to the proprietorship.'
            ]
          },
          {
            h: '04 Partnership, LLP or company',
            p: ['A partnership or LLP may need its entity PAN, deed or incorporation documents, required authorisation, address and bank proof, and applicable KYC for partners, authorised signatories and beneficial owners. A company may need its Certificate of Incorporation, PAN, relevant constitutional documents, board or signatory authorisation, address and bank proof, and applicable KYC for directors, signatories and beneficial owners.']
          },
          {
            h: '05 Verification methods',
            p: ['Documents and verification methods must be those accepted by the relevant partner and applicable law. Aadhaar is not described as universally mandatory. Information may be validated against documents, authorised databases and verification providers and screened for risk, sanctions, politically exposed persons or inconsistencies.']
          },
          {
            h: '06 Secure submission and retention',
            p: ['KYC documents must be collected through a secure submission process and must never be published on public pages. Access, sharing and retention are limited to verification, service delivery, fraud prevention, audit, disputes and lawful obligations as described in the Privacy Policy.']
          },
          {
            h: '07 Review target',
            p: ['The proposed review target is 2\u20133 business days after complete and accurate documents are received. Additional checks, higher-risk review or partner verification may take longer. This is a review target, not a guarantee of approval or activation.']
          },
          {
            h: '08 Ongoing review',
            p: ['Merchants must promptly disclose material changes to ownership, authorised users, addresses, products, websites, licences or transaction profile. BankU PG or the relevant partner may request updated information or restrict service where information is incomplete, inconsistent, outdated or presents material risk.']
          }
        ]
      },
      'grievance': {
        pageTitle: 'Grievance Redressal \u00b7 Indian',
        title: 'Grievance Redressal Policy',
        subtitle: 'How customers and merchants can raise, track and escalate a service or privacy complaint.',
        effective: 'Effective: 26 October 2026',
        sections: [
          {
            h: '01 Initial complaint',
            p: ['Send the initial complaint to compliance@bankupg.com. Include your registered business or contact email, transaction reference, date, amount, description of the issue, the resolution sought and relevant non-sensitive evidence.']
          },
          {
            h: '02 Protect your credentials',
            p: ['Never provide an OTP, PIN, CVV, password, secret key or full account credential in a complaint. Redact unrelated personal or financial details from attachments.']
          },
          {
            h: '03 Acknowledgement and review',
            p: ['BankU PG will maintain or communicate a complaint reference and provide progress, required information and the outcome. Timelines depend on complexity, third-party evidence and any mandatory rule. No guaranteed acknowledgement or resolution time is published until an achievable operational SLA is confirmed.']
          },
          {
            h: '04 Escalation',
            p: ['If the initial response does not resolve the issue, reply with the complaint reference and escalate to Neha Gupta at neha@bankupg.com. Postal correspondence may be sent to BankU Private Limited, Laxmi Garden, New Bhagat Singh Market, Najafgarh Extension, Masudabad, Najafgarh, New Delhi, 110043.']
          },
          {
            h: '05 Partner responsibility',
            p: ['Where a complaint falls within a bank or processing partner\u2019s responsibility, BankU PG will explain the relevant escalation route and coordinate as appropriate. A partner\u2019s complaint forum and regulatory status must be described accurately for the service involved.']
          },
          {
            h: '06 Rights and records',
            p: ['Internal handling does not restrict statutory rights, consumer remedies or access to an applicable bank, payment-system, regulator or external grievance forum. Complaint records, evidence, communications and outcomes may be retained for operational, audit, dispute and lawful purposes under the Privacy Policy.']
          }
        ]
      }
    };

    function resolveLegalKey() {
      var params = new URLSearchParams(window.location.search);
      var doc = params.get('doc');
      if (!doc) {
        var pathMatch = window.location.pathname.match(/\/legal\/([^/?#]+)/i);
        if (pathMatch && pathMatch[1]) doc = pathMatch[1];
      }
      if (doc === 'restricted') doc = 'restricted-businesses';
      if (!doc || !LEGAL_DOCS[doc]) doc = 'terms';
      return doc;
    }

    function renderLegalDoc(key) {
      var doc = LEGAL_DOCS[key] || LEGAL_DOCS.terms;
      document.title = doc.pageTitle;
      var titleEl = legalRoot.querySelector('[data-legal-title]');
      var subEl = legalRoot.querySelector('[data-legal-subtitle]');
      var effEl = legalRoot.querySelector('[data-legal-effective]');
      var secEl = legalRoot.querySelector('[data-legal-sections]');

      if (titleEl) titleEl.textContent = doc.title;
      if (subEl) subEl.textContent = doc.subtitle;
      if (effEl) effEl.textContent = doc.effective;

      if (secEl) {
        secEl.innerHTML = doc.sections.map(function (s) {
          var html = '<section class="legal-section-block"><h2>' + s.h + '</h2>';
          if (s.p) {
            s.p.forEach(function (para) { html += '<p>' + para + '</p>'; });
          }
          if (s.ul) {
            html += '<ul>' + s.ul.map(function (li) { return '<li>' + li + '</li>'; }).join('') + '</ul>';
          }
          if (s.callout) {
            html += '<div class="callout-box"><strong>' + s.callout.title + '</strong><p>' + s.callout.text + '</p></div>';
          }
          html += '</section>';
          return html;
        }).join('');
      }

      legalRoot.querySelectorAll('[data-legal-link]').forEach(function (link) {
        link.classList.toggle('is-active', link.getAttribute('data-legal-link') === key);
      });
    }

    renderLegalDoc(resolveLegalKey());

    legalRoot.querySelectorAll('[data-legal-link]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        var key = link.getAttribute('data-legal-link');
        if (window.history && window.history.pushState) {
          window.history.pushState(null, '', '/legal/' + key);
        }
        renderLegalDoc(key);
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      });
    });

    window.addEventListener('popstate', function () {
      renderLegalDoc(resolveLegalKey());
    });
  }
})();
