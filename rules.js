/* FL Contractor Check — decision rules and facts.
   Every figure below was checked in November 2026 against the 2026 Florida Statutes
   (flsenate.gov) and DBPR / Attorney General pages linked in index.html.
   F.S. 489.103(9): casual, minor, or inconsequential work under $2,500 total is exempt,
     but not if part of a larger job, split up to evade, or by someone who advertises as a contractor.
   F.S. 489.1425 and 713.015: residential contracts over $2,500 must carry the Recovery Fund notice
     and the construction-lien notice.
   F.S. 713.02(5) and 713.13: direct contracts of $2,500 or less are exempt from the lien law except 713.05;
     above that, the owner records a Notice of Commencement before work starts.
   F.S. 713.135(1)(e): a copy of the Notice of Commencement goes to the permit office before the first
     inspection when the direct contract is over $5,000; not for repairing or replacing an existing
     heating or air-conditioning system under $15,000.
   F.S. 489.126(2): more than 10% up front means permits applied for within 30 days and work started
     within 90 days after permits issue.
   F.S. 489.147(6): roof contract within 180 days of a Governor-declared emergency, home in the area:
     cancel within 10 days or by the official start date, whichever comes first.
   F.S. 501.021 and 501.025: home solicitation sale over $25; cancel until midnight of the third business day.
   F.S. 627.7152: post-loss benefits under residential property policies issued on or after
     January 1, 2023 cannot be assigned.
   F.S. 489.143(3): Recovery Fund caps for contracts on or after July 1, 2024: $100,000 Division I,
     $30,000 Division II. */
(function (root) {
  var MINOR_LINE = 2500;        // 489.103(9), 489.1425, 713.015, 713.02(5)
  var NOC_COPY_LINE = 5000;     // 713.135(1)(e)
  var HVAC_REPAIR_LINE = 15000; // 713.135(1)(e)
  var DEPOSIT_SHARE = 0.10;     // 489.126(2)
  var SOLICITATION_LINE = 25;   // 501.021(1)

  var JOBS = {
    roof: "Roof",
    siding: "Siding",
    windows: "Windows or doors",
    kitchen: "Kitchen",
    bath: "Bath",
    addition: "Addition or new room",
    electrical: "Electrical",
    plumbing: "Plumbing",
    hvac: "Air conditioning or heating",
    pool: "Pool or spa",
    finish: "Painting, flooring, drywall, cabinets, or similar",
    other: "Other"
  };

  /* Which state license fits the job. Codes come from the DBPR CILB and ECLB license-type pages:
     CG/RG general, CB/RB building, CR/RR residential, CC/RC roofing, CA/RA air-conditioning,
     CM/RM mechanical, CF/RF plumbing, CP/RP pool/spa, EC/ER electrical. C = certified (statewide),
     R = registered (only where registered). */
  var LICENSES = {
    roof: [{ board: "cilb", text: "Roofing contractor (CC or RC)" }],
    siding: [{ board: "cilb", text: "General, building, or residential contractor (CG/RG, CB/RB, CR/RR). Some county licenses may also cover siding; ask your building department." }],
    windows: [{ board: "cilb", text: "General, building, or residential contractor (CG/RG, CB/RB, CR/RR), or a state-certified window and door installation specialty contractor" }],
    kitchen: [
      { board: "cilb", text: "General, building, or residential contractor (CG/RG, CB/RB, CR/RR) for the overall job" },
      { board: "eclb", text: "Electrical contractor (EC or ER) for any wiring" },
      { board: "cilb", text: "Plumbing contractor (CF or RF) for any plumbing" }
    ],
    bath: [
      { board: "cilb", text: "General, building, or residential contractor (CG/RG, CB/RB, CR/RR) for the overall job" },
      { board: "cilb", text: "Plumbing contractor (CF or RF) for any plumbing" },
      { board: "eclb", text: "Electrical contractor (EC or ER) for any wiring" }
    ],
    addition: [
      { board: "cilb", text: "General, building, or residential contractor (CG/RG, CB/RB, CR/RR)" },
      { board: "eclb", text: "Electrical contractor (EC or ER) for the wiring" },
      { board: "cilb", text: "Plumbing (CF/RF) and air-conditioning or mechanical (CA/RA, CM/RM) for those parts" }
    ],
    electrical: [{ board: "eclb", text: "Electrical contractor (EC or ER)" }],
    plumbing: [{ board: "cilb", text: "Plumbing contractor (CF or RF)" }],
    hvac: [{ board: "cilb", text: "Air-conditioning or mechanical contractor (CA/RA or CM/RM)" }],
    pool: [{ board: "cilb", text: "Pool/spa contractor (CP or RP)" }],
    finish: [],
    other: [{ board: "cilb", text: "Depends on the work. Ask DBPR at (850) 487-1395 which license fits." }]
  };

  function parseMoney(raw) {
    if (typeof raw === "number") {
      if (!isFinite(raw) || raw <= 0) return null;
      return roundCents(raw);
    }
    var text = String(raw == null ? "" : raw).trim();
    if (!text) return null;
    var cleaned = text.replace(/[$,\s]/g, "");
    if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
    var value = Number(cleaned);
    if (!isFinite(value) || value <= 0) return null;
    return roundCents(value);
  }

  function roundCents(v) { return Math.round(v * 100) / 100; }
  function cents(v) { return Math.round(v * 100); }

  function formatMoney(cost) {
    var hasCents = cents(cost) % 100 !== 0;
    return cost.toLocaleString("en-US", {
      style: "currency", currency: "USD",
      minimumFractionDigits: hasCents ? 2 : 0, maximumFractionDigits: hasCents ? 2 : 0
    });
  }

  function assess(input) {
    var job = input.job;
    if (!JOBS[job]) throw new Error("Unknown job");
    var cost = input.cost;
    var deposit = input.deposit == null ? null : input.deposit;
    var overMinor = cents(cost) > cents(MINOR_LINE);           // "greater than $2,500"
    var underMinor = cents(cost) < cents(MINOR_LINE);          // "less than $2,500" (489.103(9))
    var hvacRepairException = job === "hvac" && cents(cost) < cents(HVAC_REPAIR_LINE);
    var nocCopy = cents(cost) > cents(NOC_COPY_LINE);
    var depositShare = deposit != null ? deposit / cost : null;
    var depositOver10 = depositShare != null && cents(deposit) > cents(cost * DEPOSIT_SHARE);

    return {
      job: job,
      jobLabel: JOBS[job],
      cost: cost,
      costLabel: formatMoney(cost),
      deposit: deposit,
      depositLabel: deposit != null ? formatMoney(deposit) : "",
      depositOverCost: deposit != null && cents(deposit) > cents(cost),
      depositOver10: depositOver10,
      place: String(input.place || "").trim(),
      door: !!input.door,
      storm: input.storm === true,
      stormUnsure: input.storm === "unsure",
      insurance: !!input.insurance,
      name: String(input.name || "").trim(),
      license: String(input.license || "").trim(),
      licenses: LICENSES[job],
      stateLicenseNeeded: job !== "finish",
      minorMayApply: underMinor && job !== "finish",
      overMinor: overMinor,
      noc: overMinor,
      nocCopy: nocCopy,
      hvacRepairException: hvacRepairException && nocCopy,
      roofCancel: job === "roof" && (input.storm === true || input.storm === "unsure"),
      homeSolicitation: !!input.door && cents(cost) > cents(SOLICITATION_LINE)
    };
  }

  root.FLCheck = {
    MINOR_LINE: MINOR_LINE,
    NOC_COPY_LINE: NOC_COPY_LINE,
    HVAC_REPAIR_LINE: HVAC_REPAIR_LINE,
    DEPOSIT_SHARE: DEPOSIT_SHARE,
    JOBS: JOBS,
    LICENSES: LICENSES,
    parseMoney: parseMoney,
    formatMoney: formatMoney,
    assess: assess
  };
})(typeof window !== "undefined" ? window : globalThis);
