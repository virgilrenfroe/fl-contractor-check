(function () {
  var R = window.FLCheck;

  var URL = {
    dbpr: "https://www.myfloridalicense.com/portalsearches/VerifyLicensee",
    sunbiz: "https://dos.fl.gov/sunbiz/search/",
    cilb: "https://www2.myfloridalicense.com/construction-industry/",
    eclb: "https://www2.myfloridalicense.com/electrical-contractors/",
    brochure: "https://www2.myfloridalicense.com/reg/documents/Construction-Brochure-English.pdf",
    complaint: "https://www2.myfloridalicense.com/file-a-complaint/",
    ula: "https://ula.myfloridalicense.com/contact/",
    recfund: "https://www2.myfloridalicense.com/construction-industry/recovery-fund/",
    agContr: "https://www.myfloridalegal.com/consumer-protection/how-to-protect-yourself-contractors",
    agGouge: "https://www.myfloridalegal.com/consumer-protection/how-to-protect-yourself-price-gouging-after-a-hurricane",
    hguide: "https://www.myfloridalegal.com/sites/default/files/2025hurricanepreparednessguide.pdf",
    ftc: "https://www.ecfr.gov/current/title-16/chapter-I/subchapter-D/part-429",
    bbb: "https://www.bbb.org"
  };
  function fs(sec) { return "https://www.flsenate.gov/Laws/Statutes/2026/" + sec; }
  function a(href, text) { return '<a href="' + href + '" target="_blank" rel="noopener noreferrer">' + text + "</a>"; }
  function law(sec) { return a(fs(sec), "F.S. " + sec); }
  function phone(p) { return '<span class="phone">' + p + "</span>"; }
  var DBPR_PHONE = phone("(850) 487-1395");
  var AG_PHONE = phone("1-866-9-NO-SCAM") + " (" + phone("1-866-966-7226") + ")";
  var ULA_PHONE = phone("1-866-532-1440");

  var state = { step: 1, result: null, preparedAt: null, printedAt: null, checks: {} };

  var form = document.getElementById("job-form");
  var resultsEl = document.getElementById("results");
  var checkEl = document.getElementById("checklist");
  var reportEl = document.getElementById("report");
  var errorBox = document.getElementById("form-errors");

  document.getElementById("print-3").addEventListener("click", printReport);
  document.getElementById("back-results").addEventListener("click", function () { go(2, { focus: true }); });
  document.getElementById("edit-3").addEventListener("click", function () { go(1, { focus: true }); });

  Array.prototype.forEach.call(document.querySelectorAll(".steps button"), function (btn) {
    btn.addEventListener("click", function () {
      var n = Number(btn.getAttribute("data-step"));
      if (n === 1 || state.result) go(n, { focus: true });
    });
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var parsed = readForm();
    if (parsed.errors.length) { showErrors(parsed.errors); return; }
    clearErrors();
    state.result = R.assess(parsed.value);
    state.preparedAt = new Date();
    render();
    go(2, { focus: true });
  });

  function yn(v) { return v === "yes" || v === "no"; }

  function readForm() {
    var data = new FormData(form);
    var errors = [];
    var job = String(data.get("job") || "");
    var cost = R.parseMoney(data.get("cost"));
    var depositRaw = String(data.get("deposit") || "").trim();
    var deposit = depositRaw ? R.parseMoney(depositRaw) : null;
    var badDeposit = !!depositRaw && deposit == null;
    var place = String(data.get("place") || "").trim();
    var door = data.get("door");
    var storm = data.get("storm");
    var insurance = data.get("insurance");

    mark("job", !job);
    mark("cost", cost == null);
    mark("deposit", badDeposit);
    mark("place", !place);
    mark("door", !yn(door));
    mark("storm", storm !== "yes" && storm !== "no" && storm !== "unsure");
    mark("insurance", !yn(insurance));

    if (!job) errors.push({ id: "job", text: "Choose the kind of job." });
    if (cost == null) errors.push({ id: "cost", text: "Enter the rough cost, using your best estimate." });
    if (badDeposit) errors.push({ id: "deposit", text: "Enter the deposit in dollars, or leave it blank." });
    if (!place) errors.push({ id: "place", text: "Enter the city or county." });
    if (!yn(door)) errors.push({ id: "door", text: "Say whether the contractor came to your door or you will sign at home." });
    if (storm !== "yes" && storm !== "no" && storm !== "unsure") errors.push({ id: "storm", text: "Say whether this is after a declared storm emergency." });
    if (!yn(insurance)) errors.push({ id: "insurance", text: "Say whether insurance may pay for part of this." });

    return {
      errors: errors,
      value: {
        job: job, cost: cost, deposit: deposit, place: place,
        door: door === "yes",
        storm: storm === "yes" ? true : storm === "unsure" ? "unsure" : false,
        insurance: insurance === "yes",
        name: data.get("name"), license: data.get("license")
      }
    };
  }

  function mark(name, bad) {
    var field = form.querySelector('[data-field="' + name + '"]');
    if (!field) return;
    field.classList.toggle("has-error", !!bad);
    var msg = field.querySelector(".field-error");
    if (msg) msg.hidden = !bad;
  }

  function showErrors(errors) {
    errorBox.hidden = false;
    errorBox.innerHTML = "<p><strong>Add the missing answers.</strong></p><ul>" +
      errors.map(function (e) {
        var target = e.id;
        if (["door", "storm", "insurance"].indexOf(e.id) >= 0) {
          var first = form.querySelector('input[name="' + e.id + '"]');
          if (first) { first.id = first.id || e.id + "-first"; target = first.id; }
        }
        return '<li><a href="#' + target + '">' + esc(e.text) + "</a></li>";
      }).join("") + "</ul>";
    errorBox.focus();
  }

  function clearErrors() { errorBox.hidden = true; errorBox.innerHTML = ""; }

  function go(step, opts) {
    if (step > 1 && !state.result) return;
    state.step = step;
    form.hidden = step !== 1;
    resultsEl.hidden = step !== 2;
    checkEl.hidden = step !== 3;
    Array.prototype.forEach.call(document.querySelectorAll(".steps button"), function (btn) {
      var n = Number(btn.getAttribute("data-step"));
      if (n === step) btn.setAttribute("aria-current", "step");
      else btn.removeAttribute("aria-current");
      btn.disabled = n > 1 && !state.result;
    });
    var heading = document.querySelector('[data-step-heading="' + step + '"]');
    if (opts && opts.focus && heading) heading.focus();
    window.scrollTo(0, 0);
  }

  function render() {
    var r = state.result;
    if (!r) return;
    resultsEl.innerHTML = resultsHtml(r);
    checkEl.querySelector("[data-check-body]").innerHTML = checkHtml(r);
    bindChecks();
    bindButtons();
    buildReport();
  }

  function sections(r) {
    return (
      ((r.storm || r.stormUnsure || r.door || r.insurance) ? block("Storm, door-to-door, and insurance warnings", stormHtml(r)) : "") +
      searchesHtml(r) +
      recordHtml() +
      block("Permits", permitHtml(r)) +
      block("Liens and the Notice of Commencement", lienHtml(r)) +
      block("Insurance and bonding", insuranceHtml()) +
      block("What to put in the contract", contractHtml(r)) +
      block("Payments", payHtml(r)) +
      block("Your cancel rights", cancelHtml(r)) +
      block("Where to complain or get help", helpHtml(r))
    );
  }

  function resultsHtml(r) {
    return (
      '<h2 data-step-heading="2" tabindex="-1">What this job appears to need</h2>' +
      '<p class="hint">This is a reading of public Florida rules for the answers you gave. It is not a license lookup and not a ruling. Not legal advice.</p>' +
      '<div class="findings">' + findingsHtml(r) + "</div>" +
      factsHtml(r) +
      sections(r) +
      '<div class="actions">' +
      '<button type="button" class="secondary" id="edit-2-live">Change answers</button>' +
      '<button type="button" id="to-check-live">Checklist and questions</button>' +
      '<button type="button" id="print-2-live">Print or save as PDF</button>' +
      "</div>"
    );
  }

  function factsHtml(r) {
    var stormText = r.storm ? "Yes" : r.stormUnsure ? "Not sure" : "No";
    return (
      '<div class="section-block">' +
      "<h3>What you entered</h3><ul>" +
      "<li>Job: " + esc(r.jobLabel) + "</li>" +
      "<li>Rough cost: " + esc(r.costLabel) + "</li>" +
      "<li>Up front: " + (r.deposit != null ? esc(r.depositLabel) : "not entered") + "</li>" +
      "<li>Place: " + esc(r.place) + "</li>" +
      "<li>Came to the door, or signing at home: " + (r.door ? "Yes" : "No") + "</li>" +
      "<li>After a declared storm emergency: " + stormText + "</li>" +
      "<li>Insurance may pay: " + (r.insurance ? "Yes or maybe" : "No") + "</li>" +
      "<li>Contractor name: " + (r.name ? esc(r.name) : "not entered") + "</li>" +
      "<li>License number: " + (r.license ? esc(r.license) : "not entered") + "</li>" +
      "</ul></div>"
    );
  }

  function finding(kind, title, body) {
    return '<article class="finding ' + kind + '"><strong>' + esc(title) + "</strong><p>" + body + "</p></article>";
  }

  function findingsHtml(r) {
    var items = [];
    items.push(licenseFinding(r));
    items.push(priceFinding(r));
    items.push(nocFinding(r));
    if (r.deposit != null) items.push(depositFinding(r));
    if (r.roofCancel) items.push(roofCancelFinding(r));
    if (r.homeSolicitation) items.push(finding("watch", "3-day cancel right: may apply",
      "You said the sale was made at your home or away from the contractor’s place of business. Florida’s home solicitation rule covers sales over $25 like that, unless you asked for the specific work yourself. If it applies, you can cancel in writing until midnight of the third business day after you sign, and the contract must show a “BUYER’S RIGHT TO CANCEL” notice (" + law("501.021") + ", " + law("501.025") + ", " + law("501.031") + "). See “Your cancel rights” below."));
    if (r.insurance) items.push(finding("needed", "Insurance claim: do not sign over your benefits",
      "For Florida home insurance policies issued on or after January 1, 2023, an assignment of post-loss benefits is void (" + law("627.7152") + "). Be wary of anyone who asks you to sign one. A contractor also may not offer to waive or rebate your deductible, or advise you on your policy or adjust your claim unless licensed as a public adjuster (" + law("489.147") + "). Call your insurer first."));
    return items.join("");
  }

  function licenseFinding(r) {
    if (!r.stateLicenseNeeded) {
      return finding("clear", "State license: usually not needed for this kind of work",
        "DBPR lists painting, carpentry, drywall, flooring, cabinet installation, masonry, paving, and tree trimming as trades that do not need a state license (" + a(URL.brochure, "DBPR brochure") + "). Your county or city may still require a local license or a permit. If the job also includes wiring, plumbing, air conditioning, roofing, or structural work, that part needs the right state license.");
    }
    var list = "<ul>" + r.licenses.map(function (l) {
      return "<li>" + esc(l.text) + " — " + (l.board === "eclb" ? a(URL.eclb, "Electrical Contractors’ Licensing Board") : a(URL.cilb, "Construction Industry Licensing Board")) + "</li>";
    }).join("") + "</ul>";
    var minor = r.minorMayApply
      ? " At this price, the minor-work exemption may apply: work “of a casual, minor, or inconsequential nature” under $2,500 total. It does not apply if the job is part of a bigger job, was split up to stay under $2,500, or the person advertises as a contractor (" + law("489.103") + ")."
      : "";
    return finding("needed", "State license: appears needed",
      "Florida requires a state license for this kind of contracting (" + law("489.105") + ", " + law("489.113") + "). Look for:" + list +
      "A license starting with C (such as CGC or CCC) is certified and good statewide. One starting with R is registered and good only in the places it lists. An electrical EC is certified; ER is registered. A contract by an unlicensed contractor cannot be enforced by that contractor (" + law("489.128") + ")." + minor);
  }

  function priceFinding(r) {
    if (r.overMinor) {
      return finding("watch", "Price compared with $2,500: over the line",
        esc(r.costLabel) + ". For a home contract over $2,500, Florida requires two notices in the contract: the Florida Homeowners’ Construction Recovery Fund notice (" + law("489.1425") + ") and the construction-lien notice (" + law("713.015") + "). If either is missing, ask why before you sign.");
    }
    return finding("clear", "Price compared with $2,500: at or under the line",
      esc(r.costLabel) + ". The Recovery Fund notice and lien-law notice in the contract are required only over $2,500, and a direct contract of $2,500 or less is exempt from most of the lien law (" + law("713.02") + "). A written contract is still a good idea.");
  }

  function nocFinding(r) {
    if (!r.noc) {
      return finding("clear", "Notice of Commencement: not required at this price",
        "Contracts of $2,500 or less are exempt from most of Florida’s construction lien law, including the Notice of Commencement (" + law("713.02") + ").");
    }
    var copy = r.nocCopy
      ? (r.hvacRepairException
        ? " Because this is an air-conditioning or heating repair or replacement under $15,000, the rule to give the permit office a copy before the first inspection does not apply (" + law("713.135") + "). Ask your building department what it needs."
        : " Because the contract is over $5,000, a copy must also go to the permit office before the first inspection (" + law("713.135") + ").")
      : "";
    return finding("needed", "Notice of Commencement: appears needed",
      "For a contract over $2,500, the owner records a Notice of Commencement with the county before work starts and posts it at the job site before the first inspection (" + law("713.13") + ", " + law("713.135") + "). The permit card warns: failing to record it “MAY RESULT IN YOUR PAYING TWICE.” It is void if work does not start within 90 days of recording, and it expires one year after recording unless it says otherwise." + copy);
  }

  function depositFinding(r) {
    if (r.depositOverCost) {
      return finding("needed", "Up-front money: more than the whole price",
        "The amount you entered is more than the total. Check both numbers. Never pay the full amount up front (" + a(URL.agContr, "Attorney General") + ").");
    }
    if (r.depositOver10) {
      return finding("watch", "Up-front money: more than 10%",
        esc(r.depositLabel) + " is more than 10% of " + esc(r.costLabel) + ". Under " + law("489.126") + ", a contractor who takes more than 10% up front must apply for permits within 30 days and start work within 90 days after the permits are issued, unless there is just cause or you agreed in writing to a longer time. Be cautious with large deposits, and never pay in full up front.");
    }
    return finding("clear", "Up-front money: 10% or less",
      esc(r.depositLabel) + " is 10% or less of " + esc(r.costLabel) + ". Still tie later payments to finished work.");
  }

  function roofCancelFinding(r) {
    var lead = r.stormUnsure ? "If the Governor declared an emergency for your area within the last 180 days, " : "";
    return finding("watch", "Roof contract after a declared storm: 10-day cancel right may apply",
      lead + "Florida lets a homeowner cancel a contract to repair or replace a roof, without penalty, within 10 days after signing or by the official start date, whichever comes first, if the contract was signed within 180 days of a Governor-declared emergency and the home is in the declared area. Cancel by certified mail or another mail that gives proof of mailing (" + law("489.147") + "). Look for this cancel notice in the contract.");
  }

  function searchesHtml(r) {
    var copies = "";
    if (r.name) copies += copyRow("copy-name", "Name to paste into the search", r.name, "Copy name");
    else copies += "<p>You did not enter a contractor name. Copy the name from the estimate or contract into the search.</p>";
    if (r.license) copies += copyRow("copy-license", "License number to paste", r.license, "Copy number");
    return (
      '<div class="section-block"><h3>Open the official searches</h3>' +
      "<p>Search DBPR by license number first, then by the exact business name and its variants (Inc., LLC, a “doing business as” name, or the owner’s own name). These official pages do not take a name in the web address. This page does not fill them in or send what you typed.</p>" +
      copies +
      '<div class="search-actions">' +
      linkBtn(URL.dbpr, "Search Florida licenses", "DBPR license search") +
      linkBtn(URL.sunbiz, "Search the business name", "Sunbiz, Florida Division of Corporations") +
      "</div>" +
      "<p>An occupational license (business tax receipt) or a corporate filing alone does not prove someone is a licensed contractor (" + a(URL.hguide, "Attorney General") + ", " + a(URL.brochure, "DBPR") + "). If your county has its own contractor licenses, check that too with the local licensing office. Questions: DBPR " + DBPR_PHONE + ".</p>" +
      "</div>"
    );
  }

  function copyRow(id, label, value, button) {
    return '<div class="copybox"><p>' + esc(label) + ': <code id="' + id + '">' + esc(value) +
      '</code></p><button type="button" class="ghost" data-copy="' + id + '">' + esc(button) + "</button></div>";
  }

  function linkBtn(href, label, small) {
    return '<a class="button" href="' + href + '" target="_blank" rel="noopener noreferrer">' + esc(label) + "<small>" + esc(small) + "</small></a>";
  }

  function recordHtml() {
    return (
      '<div class="section-block"><h3>What to read on the license record</h3><ul>' +
      "<li><strong>Name.</strong> The licensed name matches the name on the estimate or contract.</li>" +
      "<li><strong>Status.</strong> Current and active.</li>" +
      "<li><strong>License type.</strong> It fits your job (roofing for a roof, electrical for wiring, and so on).</li>" +
      "<li><strong>Certified or registered.</strong> Certified (C…) works statewide. Registered (R… or ER) works only in the places listed.</li>" +
      "<li><strong>Discipline.</strong> Any complaints or discipline shown.</li>" +
      "<li><strong>Number on paper.</strong> Florida requires the license number on every bid, proposal, contract, and ad (" + law("489.119") + "). A missing number is a warning sign.</li>" +
      "</ul><p>Write down the date you checked. Records change.</p></div>"
    );
  }

  function permitHtml(r) {
    return "<p>Ask the building department for " + esc(r.place) + " whether this job needs a permit, and in whose name. The contract should say who pulls it. A licensed contractor must put the license number on the permit application (" + law("489.119") + ").</p>" +
      "<p>Be careful if a contractor asks you to pull an owner-builder permit. That makes you the responsible party, and the state’s required owner-builder disclosure warns that unlicensed people often ask owners to do this (" + law("489.103") + "). DBPR also warns about anyone who says a permit is not needed, or that it is cheaper if you get it yourself (" + a(URL.brochure, "DBPR brochure") + ").</p>";
  }

  function lienHtml(r) {
    var s = "<p>In Florida, unpaid subcontractors and suppliers can put a lien on your home even if you paid the contractor in full (" + law("713.015") + ").</p><ul>";
    if (r.noc) {
      s += "<li><strong>Notice of Commencement.</strong> Record it with the county before work starts and post it at the job site (" + law("713.13") + "). If you are borrowing money, talk with your lender or a lawyer before recording it.</li>";
    }
    s += "<li><strong>Notice to Owner.</strong> Subcontractors and suppliers send it within 45 days of starting their work (" + law("713.06") + "). Keep every one you get.</li>" +
      "<li><strong>Lien releases.</strong> Before each payment, get written releases from everyone who sent you a Notice to Owner (" + law("713.015") + ").</li>" +
      "<li><strong>Final payment affidavit.</strong> Before final payment, the contractor gives you a sworn statement listing who is still unpaid (" + law("713.06") + ").</li></ul>";
    return s;
  }

  function insuranceHtml() {
    return "<p>Ask for proof of general liability and workers’ compensation insurance, then call the insurer to confirm the policy is current. Check bonding with the bonding company. A bond is not required, but it adds protection (" + a(URL.hguide, "Attorney General hurricane guide") + "). Florida law treats claiming insurance a contractor does not have as a violation (" + law("489.119") + ").</p>";
  }

  function contractHtml(r) {
    var s = "<ul>" +
      "<li>The exact business name, address, and Florida license number.</li>" +
      "<li>A written, itemized scope: the work, the materials, the price, the start and finish dates.</li>" +
      "<li>A payment schedule tied to finished work.</li>" +
      "<li>Who pulls the permit.</li>" +
      "<li>Warranty terms in writing.</li>";
    if (r.overMinor) s += "<li>The Recovery Fund notice (" + law("489.1425") + ") and the construction-lien notice (" + law("713.015") + "), required over $2,500.</li>";
    if (r.homeSolicitation) s += "<li>A “BUYER’S RIGHT TO CANCEL” notice, if the 3-day rule applies (" + law("501.031") + ").</li>";
    if (r.job === "roof") s += "<li>For a roof: an itemized good-faith estimate, the notice about prohibited practices, and the advice to call your insurer before signing (" + law("489.147") + ").</li>";
    s += "</ul><p>Read the whole document, including the fine print. Do not e-sign until you have read every page (" + a(URL.hguide, "Attorney General") + "). Get at least three written, itemized estimates (" + a(URL.agContr, "Attorney General") + ").</p>";
    return s;
  }

  function payHtml(r) {
    return "<ul><li>Never pay the full amount up front, and be cautious with large deposits (" + a(URL.agContr, "Attorney General") + ").</li>" +
      "<li>If more than 10% is paid up front, permits must be applied for within 30 days and work started within 90 days after permits issue, unless there is just cause or you agreed in writing to longer (" + law("489.126") + ").</li>" +
      "<li>Be wary of cash-only deals, or checks made out to a person or to “cash” (" + a(URL.brochure, "DBPR brochure") + ").</li>" +
      "<li>Do not sign a certificate of completion or make the final payment until you are satisfied with the work.</li>" +
      "<li>No statewide cap on deposits was found. Do not rely on anyone who quotes one without a source.</li></ul>";
  }

  function cancelHtml(r) {
    var s = "<p>This page will not tell you yes or no. These rules have exceptions.</p><ul>" +
      "<li><strong>Florida 3-day rule.</strong> A home solicitation sale is over $25 and is solicited and agreed to away from the seller’s place of business. You may cancel until midnight of the third business day after signing (business days skip Sundays and federal holidays), by written notice in person, by telegram, or by mail to the address in the contract (" + law("501.021") + ", " + law("501.025") + "). It does not cover sales that come from your own request for specific goods or services, or sales at fairs.</li>" +
      "<li><strong>Federal Cooling-Off Rule.</strong> Covers many sales of $25 or more at your home, with exceptions, including some emergency repairs you asked for and waived in writing (" + a(URL.ftc, "16 CFR Part 429") + ").</li>" +
      "<li><strong>Roof after a declared storm.</strong> Within 180 days of a Governor-declared emergency, for homes in the area: cancel within 10 days of signing or by the official start date, whichever comes first, by certified or other provable mail (" + law("489.147") + ").</li></ul>";
    if (r.homeSolicitation || r.roofCancel) s += "<p><strong>If you want to cancel, act before the deadline.</strong> Keep a copy of your notice and proof of mailing. If you are not sure, call the Attorney General at " + AG_PHONE + " or a Florida lawyer right away.</p>";
    return s;
  }

  function stormHtml(r) {
    var s = "<ul>" +
      "<li>Be wary of anyone who shows up unasked, offers a discount with “leftover supplies,” or pushes you to sign today (" + a(URL.agContr, "Attorney General") + ").</li>" +
      "<li>Have your insurance company look at the damage before you arrange repairs.</li>" +
      "<li>Warning signs of an unlicensed contractor: no license number in the ad, all or most of the money up front, cash only, a P.O. box instead of a street address, an unmarked truck or out-of-state tags, or a claim that you do not need a permit (" + a(URL.brochure, "DBPR brochure") + ").</li>";
    if (r.insurance || r.job === "roof") {
      s += "<li>A roofer may not offer you a rebate, gift, cash, or a deductible waiver for an inspection or a claim, and may not interpret your policy or adjust your claim unless licensed as a public adjuster (" + law("489.147") + ").</li>" +
        "<li>For home policies issued on or after January 1, 2023, assignment of benefits is void (" + law("627.7152") + "). Do not sign one.</li>";
    }
    if (r.storm || r.stormUnsure) {
      s += "<li>Price gouging on essential goods and services during a declared emergency is illegal (" + law("501.160") + "). Report it to the " + a(URL.agGouge, "Attorney General") + " at " + AG_PHONE + ".</li>";
    }
    s += "</ul><p>Something you can say: “I will check your license, call my insurer, and get other written estimates first. I will not pay cash or in full up front.”</p>";
    return s;
  }

  function helpHtml(r) {
    return '<ul class="help-list">' +
      "<li>" + a(URL.complaint, "DBPR complaints") + ", " + DBPR_PHONE + ". DBPR discipline is administrative (fines, suspension, revocation). DBPR cannot represent you to recover money, and some price, contract, and workmanship disputes are outside its authority.</li>" +
      "<li>" + a(URL.ula, "Report unlicensed activity") + ", " + ULA_PHONE + ".</li>" +
      "<li>" + a(URL.agContr, "Florida Attorney General") + " fraud hotline, " + AG_PHONE + ".</li>" +
      "<li>Your building department for " + esc(r.place) + ": permits, inspections, and any local contractor license.</li>" +
      "<li>" + a(URL.recfund, "Florida Homeowners’ Construction Recovery Fund") + ", " + phone("850-921-6593") + ". A last resort after other remedies. You generally need a court judgment, an arbitration award, or a board restitution order, and must try to collect first (" + law("489.141") + "). It does not pay if the contractor was unlicensed. For contracts on or after July 1, 2024, payments are capped at $100,000 per claim for general, building, and residential contractors, and $30,000 for other trades (" + law("489.143") + ").</li>" +
      "<li>" + a(URL.bbb, "Better Business Bureau") + ", which the Attorney General suggests checking. Not a license record.</li>" +
      "<li>A Florida lawyer, for legal advice or to recover money.</li></ul>";
  }

  function block(title, html) {
    return '<section class="section-block"><h2>' + esc(title) + "</h2>" + html + "</section>";
  }

  function questions() {
    return [
      "What is your exact business name and Florida license number? Is it certified or registered?",
      "Who pulls the permit, and may I confirm it with the building department?",
      "Can I have current liability and workers’ comp certificates to verify with your insurer?",
      "Can I have the scope, materials, price, dates, and a payment schedule tied to finished work, in writing, with your license number?",
      "How much do you want up front? (More than 10% triggers the 30-day permit and 90-day start rules.)",
      "Will you give me lien releases from everyone who sends me a Notice to Owner, and a final payment affidavit?",
      "If you sold this at my home, where is my written 3-day cancel notice?",
      "Can I have three local references and your warranty terms in writing?"
    ];
  }

  function checklistItems(r) {
    var items = [
      ["license-number", "I have the license number from the contractor, on paper, not only from a truck or a card."],
      ["status", "I opened the DBPR search, and the license is current and active."],
      ["type", "The license type fits this job."],
      ["area", "If the license is registered (R or ER), it covers my city or county."],
      ["name-match", "The name on the license matches the name on the contract."],
      ["sunbiz", "I looked up the business name on Sunbiz."],
      ["estimates", "I have at least three written, itemized estimates."],
      ["contract", "The contract is in writing and lists the work, price, dates, and license number."],
      ["permit", "I know who will pull the permit."],
      ["insurance", "I verified liability and workers’ comp with the insurer."],
      ["pay", "I am not paying the full price before the work is done."],
      ["liens", "Lien releases and a final payment affidavit are part of the plan."]
    ];
    if (r.overMinor) items.splice(8, 0, ["notices", "The contract has the Recovery Fund notice and the construction-lien notice."]);
    if (r.noc) items.push(["noc", "I know how the Notice of Commencement will be recorded and posted before work starts."]);
    if (r.homeSolicitation || r.roofCancel) items.push(["cancel", "I know my cancel deadline, if a cancel right applies."]);
    if (r.insurance) items.push(["ins-call", "I called my insurer before signing, and I did not sign an assignment of benefits."]);
    if (r.storm || r.stormUnsure || r.door) items.push(["storm-cash", "I did not agree to pay cash or the full price up front."]);
    return items;
  }

  function checkHtml(r) {
    var checks = checklistItems(r).map(function (item) {
      return '<li><label><input type="checkbox" data-check="' + item[0] + '"' +
        (state.checks[item[0]] ? " checked" : "") + "> <span>" + esc(item[1]) + "</span></label></li>";
    }).join("");
    var qs = questions().map(function (q, i) {
      var id = "q" + (i + 1);
      return '<li><label><input type="checkbox" data-check="' + id + '"' +
        (state.checks[id] ? " checked" : "") + '> <span><span class="q-num">' + (i + 1) +
        ".</span> " + esc(q) + "</span></label></li>";
    }).join("");
    return (
      "<h3>Your checklist</h3><p>Check these only after you have done them. They stay on this device. They are not sent anywhere.</p>" +
      '<ul class="check-list">' + checks + "</ul>" +
      "<h3>Eight questions to ask before you sign</h3><p>Check a question after you have asked it and written down the answer.</p>" +
      '<ol class="check-list">' + qs + "</ol>" +
      "<p>If you feel pressured, you can say: “I will check your license, call my insurer, and get other written estimates first. I will not pay cash or in full up front.”</p>"
    );
  }

  function bindChecks() {
    Array.prototype.forEach.call(checkEl.querySelectorAll("[data-check]"), function (box) {
      box.addEventListener("change", function () {
        state.checks[box.getAttribute("data-check")] = box.checked;
        buildReport();
      });
    });
  }

  function bindButtons() {
    var edit = document.getElementById("edit-2-live");
    var next = document.getElementById("to-check-live");
    var printBtn = document.getElementById("print-2-live");
    if (edit) edit.addEventListener("click", function () { go(1, { focus: true }); });
    if (next) next.addEventListener("click", function () { go(3, { focus: true }); });
    if (printBtn) printBtn.addEventListener("click", printReport);
    Array.prototype.forEach.call(resultsEl.querySelectorAll("[data-copy]"), function (btn) {
      btn.addEventListener("click", function () {
        var node = document.getElementById(btn.getAttribute("data-copy"));
        copyText(node ? node.textContent : "", btn);
      });
    });
  }

  function copyText(text, btn) {
    var done = function () {
      var old = btn.textContent;
      btn.textContent = "Copied";
      setTimeout(function () { btn.textContent = old; }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text, done); });
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, done) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-999px";
    document.body.appendChild(area);
    area.select();
    try { document.execCommand("copy"); done(); } catch (e) { /* leave the text visible */ }
    document.body.removeChild(area);
  }

  function printReport() {
    if (!state.result) return;
    state.printedAt = new Date();
    buildReport();
    window.print();
  }

  function buildReport() {
    var r = state.result;
    if (!r) { reportEl.innerHTML = ""; return; }
    var when = stamp(state.preparedAt);
    var printed = state.printedAt ? stamp(state.printedAt) : when;
    reportEl.innerHTML =
      '<p class="mark">FL-CHECK</p>' +
      "<h1>FL Contractor Check report</h1>" +
      "<p>Prepared " + esc(when) + ". Printed " + esc(printed) + ".</p>" +
      "<p>Nothing you typed was sent anywhere. This sheet is general information, not legal advice. Records change; confirm with DBPR, your building department, the Attorney General, or a Florida lawyer.</p>" +
      factsHtml(r) +
      '<h2>Results</h2><div class="findings">' + findingsHtml(r) + "</div>" +
      sections(r) +
      "<h2>Checklist</h2>" + checkHtml(r) +
      document.getElementById("sources").outerHTML.replace('id="sources"', 'id="sources-print"') +
      document.getElementById("limits").outerHTML.replace('id="limits"', 'id="limits-print"') +
      '<p class="mark">FL-CHECK</p>';
    Array.prototype.forEach.call(reportEl.querySelectorAll("[data-check]"), function (box) { box.disabled = true; });
    Array.prototype.forEach.call(reportEl.querySelectorAll("[id]"), function (el) {
      if (el.id.indexOf("-print") < 0) el.removeAttribute("id");
    });
  }

  function stamp(date) {
    return date.toLocaleString("en-US", {
      timeZone: "America/New_York", weekday: "long", year: "numeric", month: "long",
      day: "numeric", hour: "numeric", minute: "2-digit"
    }) + " ET";
  }

  function esc(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  go(1);
})();
