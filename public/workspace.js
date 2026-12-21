(async function () {
  const response = await fetch("/api/workspace");
  if (!response.ok) {
    document.getElementById("heading").textContent =
      "Database unavailable — see README";
    return;
  }
  let version = Number(response.headers.get("x-workspace-version"));
  const initial = await response.json();
  await fetch("/api/demo-session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role: "customer" }),
  });
  let pending = Promise.resolve(),
    persistenceFailed = false;
  const workspaceStore = {
    getItem: (key) => (initial[key] ? JSON.stringify(initial[key]) : null),
    setItem(key, value) {
      initial[key] = JSON.parse(value);
      const snapshot = JSON.stringify(initial);
      pending = pending
        .then(async () => {
          if (persistenceFailed) return;
          const r = await fetch("/api/workspace", {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              "X-Workspace-Version": String(version),
            },
            body: snapshot,
          });
          if (!r.ok) {
            persistenceFailed = true;
            document.getElementById("toast").textContent =
              "Save failed. Reload before continuing.";
            document.getElementById("toast").classList.add("show");
            return;
          }
          version = Number(r.headers.get("x-workspace-version"));
        })
        .catch(() => {
          persistenceFailed = true;
          document.getElementById("toast").textContent =
            "Connection lost. Reload before continuing.";
          document.getElementById("toast").classList.add("show");
        });
      return true;
    },
  };
  ("use strict");
  const docsKey = "autoload-docs-v2",
    fakeDrivers = ["მძღოლი 01 (დემო)", "მძღოლი 02 (დემო)"];
  let records = { identities: {}, docs: [], requests: [] };
  try {
    records = JSON.parse(workspaceStore.getItem(docsKey)) || records;
  } catch {}
  let documentLoad = null,
    verifyInput = "",
    verifyResult = null,
    identityChoice = fakeDrivers[0],
    notaryLoad = null;
  function saveDocs() {
    try {
      workspaceStore.setItem(docsKey, JSON.stringify(records));
    } catch {}
  }
  function resetDocs() {
    records = { identities: {}, docs: [], requests: [] };
    documentLoad = null;
    verifyInput = "";
    verifyResult = null;
    saveDocs();
  }
  function demoId(prefix) {
    return (
      prefix +
      "-" +
      crypto.getRandomValues(new Uint32Array(2)).join("").slice(0, 12)
    );
  }
  function eligible() {
    return loads.filter(
      (l) =>
        l.driver &&
        ["assigned", "transit", "delivered"].includes(l.status) &&
        (role === "admin" ||
          (role === "customer" && l.mine) ||
          (role === "driver" && l.driver === ownDriver)),
    );
  }
  function loadChoices(list, selected) {
    return list
      .map(
        (l) =>
          '<option value="' +
          l.id +
          '" ' +
          (l.id === selected ? "selected" : "") +
          ">#" +
          l.id +
          " · " +
          esc(l.car) +
          "</option>",
      )
      .join("");
  }
  function currentDoc(id) {
    return records.docs.find((d) => d.loadId === id && !d.revoked);
  }
  function docState(d) {
    if (!d) return "notfound";
    if (d.revoked) return "revoked";
    if (d.used) return "used";
    if (Date.now() > d.expires) return "expired";
    const l = loads.find((x) => x.id === d.loadId);
    if (
      !l ||
      l.vin !== d.vin ||
      l.driver !== d.driver ||
      ["cancelled", "open", "delivered"].includes(l.status)
    )
      return "invalid";
    return "active";
  }
  const docStates = {
    notfound: "ჩანაწერი ვერ მოიძებნა",
    revoked: "გაუქმებულია",
    used: "უკვე გამოყენებულია",
    expired: "ვადა ამოიწურა",
    invalid: "შეკვეთის მონაცემები შეიცვალა ან დასრულდა",
    active: "აქტიური დემოჩანაწერი",
  };
  function demoDoc(d) {
    if (!d)
      return '<div class="empty">დემოუფლებამოსილება ჯერ არ შექმნილა.</div>';
    const state = docState(d);
    return (
      '<div class="document" id="documentPreview"><div class="doc-watermark">DEMO — იურიდიული ძალის გარეშე</div><div class="document-brand">GATDISPECH<span>.GE</span></div><h2>ავტომობილის გატანის უფლებამოსილება</h2><p>' +
      esc(d.code) +
      "</p>" +
      row("დამკვეთი", d.owner) +
      row("მძღოლი", d.driver) +
      row("ავტომობილი", d.car) +
      row("VIN", d.vin) +
      row("გატანის ადგილი", d.origin) +
      row("ჩაბარების ადგილი", d.destination) +
      row(
        "მოქმედების ვადა",
        new Date(d.expires).toLocaleString(
          language === "ka" ? "ka-GE" : language === "ru" ? "ru-RU" : "en-GB",
          { timeZone: "Asia/Tbilisi" },
        ),
      ) +
      row("სტატუსი", docStates[state]) +
      '<p class="note">ერთჯერადი გატანისა და ტრანსპორტირების დემო. ხელმოწერილი ან სანოტაროდ დამოწმებული არ არის.</p><div class="doc-qr"><canvas id="qrCanvas" aria-label="QR კოდი"></canvas><div><b>QR გადამოწმება</b><code>' +
      esc(d.code) +
      '</code><button class="ghost" data-doc-action="verifyDoc" data-code="' +
      esc(d.code) +
      '">ტერმინალში შემოწმება</button></div></div><p class="docs-info">QR შეიცავს მხოლოდ დემოკოდს. ჩანაწერი ხელმისაწვდომია მონაცემთა ბაზაში.</p>' +
      ((role === "customer" || role === "admin") && state === "active"
        ? '<button class="ghost danger" data-doc-action="revoke" data-code="' +
          esc(d.code) +
          '">უფლებამოსილების გაუქმება</button>'
        : "") +
      "</div>"
    );
  }
  function drawQR(code) {
    const canvas = document.getElementById("qrCanvas");
    if (!canvas) return;
    const q = new DemoQRCode(-1, 0);
    q.addData(code);
    q.make();
    const n = q.getModuleCount(),
      scale = 5;
    canvas.width = canvas.height = (n + 8) * scale;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#111827";
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++)
        if (q.isDark(r, c))
          ctx.fillRect((c + 4) * scale, (r + 4) * scale, scale, scale);
  }
  function renderDocs() {
    const el = $("docs");
    if (view === "identity") {
      $("heading").textContent = "მძღოლის იდენტიფიკაცია";
      $("subheading").textContent =
        "სატესტო პროფილის გადამოწმება რეალური პირადობის მონაცემების გარეშე.";
      const list = role === "driver" ? [ownDriver] : fakeDrivers;
      if (!list.includes(identityChoice)) identityChoice = list[0];
      const verified = records.identities[identityChoice];
      el.innerHTML =
        '<div class="doc-grid"><section class="doc-card"><h2>მძღოლის დემოპროფილი</h2><p>გამოიყენეთ მხოლოდ წინასწარ შექმნილი სატესტო პროფილი. არ შეიყვანოთ პერსონალური მონაცემები.</p><label>მძღოლი<select id="identitySelect">' +
        list
          .map(
            (d) =>
              '<option value="' +
              esc(d) +
              '" ' +
              (d === identityChoice ? "selected" : "") +
              ">" +
              esc(d) +
              "</option>",
          )
          .join("") +
        "</select></label>" +
        row(
          "სატესტო იდენტიფიკატორი",
          identityChoice === fakeDrivers[0] ? "DEMO-DR-001" : "DEMO-DR-002",
        ) +
        row(
          "სტატუსი",
          verified ? "დემო იდენტიფიცირებულია" : "არ არის იდენტიფიცირებული",
        ) +
        '<div class="doc-steps"><div class="doc-step"><b>✓</b> სატესტო პირადობის მონაცემები</div><div class="doc-step"><b>✓</b> სატესტო მართვის მოწმობა</div><div class="doc-step"><b>✓</b> სატესტო პროფილის შესაბამისობა</div></div><div class="actions"><button class="primary" data-doc-action="identify" ' +
        (verified ? "disabled" : "") +
        ">იდენტიფიკაციის დემოს დასრულება</button>" +
        (verified
          ? '<button class="ghost" data-doc-action="unidentify">დემო სტატუსის განულება</button>'
          : "") +
        '</div></section><section class="doc-card"><h2>იდენტიფიკაციის შესახებ</h2><p>ეს მხოლოდ სიმულაციაა. პირადობის მოწმობა, სელფი, მართვის მოწმობა და რეალური KYC სერვისი არ მოწმდება.</p><div class="doc-result ' +
        (verified ? "" : "neutral") +
        '">' +
        (verified ? "დემო იდენტიფიცირებულია" : "არ არის იდენტიფიცირებული") +
        "</div></section></div>";
    } else if (view === "authorizations") {
      $("heading").textContent = "უფლებამოსილებები";
      $("subheading").textContent =
        "შექმენით და შეამოწმეთ ავტომობილის გატანის სატესტო დოკუმენტი.";
      const list = eligible();
      if (!list.some((l) => l.id === documentLoad))
        documentLoad = list[0]?.id ?? null;
      const l = list.find((x) => x.id === documentLoad),
        d =
          currentDoc(documentLoad) ||
          records.docs.find((x) => x.loadId === documentLoad),
        valid = l && records.identities[l.driver],
        canGenerate = !!(
          l &&
          ["assigned", "transit"].includes(l.status) &&
          valid &&
          (!d || ["revoked", "expired", "invalid"].includes(docState(d)))
        );
      el.innerHTML =
        '<div class="doc-grid"><section class="doc-card"><h2>შეკვეთის არჩევა</h2><p>დოკუმენტი უკავშირდება დანიშნულ მძღოლსა და VIN კოდს.</p>' +
        (list.length
          ? '<label>შეკვეთა<select id="documentLoad">' +
            loadChoices(list, documentLoad) +
            "</select></label>"
          : '<div class="empty">ჯერ დანიშნეთ მძღოლი შეკვეთაზე.</div>') +
        (l
          ? row("VIN", l.vin) +
            row("მძღოლი", l.driver) +
            row(
              "იდენტიფიკაცია",
              valid ? "დემო იდენტიფიცირებულია" : "არ არის იდენტიფიცირებული",
            )
          : "") +
        ((role === "customer" || role === "admin") && l
          ? '<label>მოქმედების ვადა<select id="docDuration"><option value="24">24 საათი</option><option value="48">48 საათი</option><option value="72" selected>72 საათი</option></select></label><label class="choice"><input id="demoConsent" type="checkbox">ვადასტურებ, რომ ვქმნი მხოლოდ სატესტო, იურიდიული ძალის არმქონე დოკუმენტს.</label><div class="actions"><button class="primary" data-doc-action="generate" ' +
            (canGenerate ? "" : "disabled") +
            ">დემოუფლებამოსილების შექმნა</button></div>" +
            (!valid
              ? '<p class="docs-info">იდენტიფიკაციის დემო დაასრულეთ მძღოლის ან ადმინისტრატორის პანელში.</p>'
              : "")
          : "") +
        '<h2 style="margin-top:24px">დოკუმენტების ისტორია</h2><div class="doc-list">' +
        (records.docs
          .filter((x) => list.some((l) => l.id === x.loadId))
          .map(
            (x) =>
              '<button class="doc-item" data-doc-action="showDoc" data-code="' +
              esc(x.code) +
              '"><strong>' +
              esc(x.car) +
              "</strong>" +
              esc(x.code) +
              " · " +
              docStates[docState(x)] +
              "</button>",
          )
          .join("") || "<p>ჩანაწერები ჯერ არ არის.</p>") +
        '</div></section><section class="doc-card"><h2>დოკუმენტის წინასწარი ნახვა</h2>' +
        demoDoc(d) +
        "</section></div>";
      if (d) drawQR(d.code);
    } else if (view === "notary") {
      $("heading").textContent = "ონლაინ ნოტარიუსი";
      $("subheading").textContent =
        "დისტანციური სანოტარო მომსახურების მოთხოვნის სიმულაცია.";
      const list = loads.filter((l) => role === "admin" || l.mine);
      if (!list.some((l) => l.id === notaryLoad))
        notaryLoad = list[0]?.id ?? null;
      el.innerHTML =
        '<div class="doc-grid"><section class="doc-card"><h2>სატესტო მოთხოვნა</h2><p>მოთხოვნა ინახება მხოლოდ მონაცემთა ბაზაში და ნოტარიუსთან არ იგზავნება.</p><form id="notaryForm" style="padding:0"><label>შეკვეთა<select name="loadId" required>' +
        loadChoices(list, notaryLoad) +
        '</select></label><label>მომსახურება<select name="service"><option value="authorization">ავტომობილის გატანის მინდობილობა</option><option value="consultation">სატესტო კონსულტაცია</option></select></label><label>სასურველი თარიღი<input type="date" name="date" required value="' +
        todayGeorgia() +
        '"></label><label>სასურველი დრო<select name="time"><option>10:00</option><option>12:00</option><option>15:00</option><option>17:00</option></select></label><label class="choice"><input type="checkbox" required>ვადასტურებ, რომ მოთხოვნა მხოლოდ დემოა.</label><button class="primary" type="submit" ' +
        (list.length ? "" : "disabled") +
        '>სატესტო მოთხოვნის შექმნა</button></form></section><section class="doc-card"><h2>ჩემი მოთხოვნები</h2><div class="doc-list">' +
        (records.requests
          .filter(
            (r) => role === "admin" || list.some((x) => x.id === r.loadId),
          )
          .map(
            (r) =>
              '<div class="doc-item"><strong>' +
              esc(r.code) +
              "</strong>#" +
              r.loadId +
              " · " +
              esc(r.date) +
              " " +
              esc(r.time) +
              "<br>" +
              (r.service === "consultation"
                ? "სატესტო კონსულტაცია"
                : "ავტომობილის გატანის მინდობილობა") +
              "<br>" +
              (r.cancelled ? "გაუქმებულია" : "დემომოთხოვნა შენახულია") +
              (!r.cancelled
                ? '<br><button class="ghost danger" data-doc-action="cancelRequest" data-code="' +
                  esc(r.code) +
                  '">მოთხოვნის გაუქმება</button>'
                : "") +
              "</div>",
          )
          .join("") || "<p>მოთხოვნები ჯერ არ არის.</p>") +
        "</div></section></div>";
      $("notaryForm").onsubmit = (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.target));
        records.requests.unshift({
          ...f,
          loadId: Number(f.loadId),
          code: demoId("DEMO-NOT"),
        });
        saveDocs();
        notify("სატესტო მოთხოვნა შენახულია");
        render();
      };
    } else {
      $("heading").textContent = "ტერმინალის გადამოწმება";
      $("subheading").textContent =
        "QR კოდით ან უნიკალური ნომრით მოძებნეთ სატესტო დოკუმენტი.";
      const d = records.docs.find((x) => x.code === verifyResult),
        state = verifyResult ? docState(d) : null;
      el.innerHTML =
        '<div class="doc-grid"><section class="doc-card"><h2>QR გადამოწმება</h2><p>დააკოპირეთ ან დაასკანერეთ QR კოდის ტექსტი და შეიყვანეთ ველში. კამერის ინტეგრაცია არ არის.</p><form id="verifyForm" style="padding:0"><label>დემოკოდი<input required name="code" value="' +
        esc(verifyInput) +
        '" placeholder="DEMO-AUTH-..."></label><button type="submit" class="primary">შემოწმება</button></form>' +
        (state
          ? '<div class="doc-result ' +
            (state === "active" ? "" : "fail") +
            '">' +
            docStates[state] +
            "</div>"
          : "") +
        (d
          ? row("VIN", d.vin) +
            row("მძღოლი", d.driver) +
            row("შეკვეთა", "#" + d.loadId)
          : "") +
        (state === "active"
          ? '<label class="choice"><input id="releaseConsent" type="checkbox">ვადასტურებ მხოლოდ სატესტო გატანას.</label><button class="primary" data-doc-action="release" data-code="' +
            esc(d.code) +
            '">დემო გატანის დადასტურება</button>'
          : "") +
        '<p class="docs-info">ეს არ წარმოადგენს ტერმინალის რეალურ ნებართვას ან საბაჟო დადასტურებას.</p></section><section class="doc-card"><h2>სატესტო დოკუმენტები</h2><p>აირჩიეთ არსებული ჩანაწერი კოდის შესამოწმებლად.</p><div class="doc-list">' +
        (records.docs
          .map(
            (x) =>
              '<button class="doc-item" data-doc-action="verifyCode" data-code="' +
              esc(x.code) +
              '"><strong>' +
              esc(x.car) +
              "</strong>" +
              esc(x.code) +
              " · " +
              docStates[docState(x)] +
              "</button>",
          )
          .join("") ||
          "<p>დოკუმენტები ჯერ არ არის. შექმენით დამკვეთის პანელიდან.</p>") +
        "</div></section></div>";
      $("verifyForm").onsubmit = (e) => {
        e.preventDefault();
        verifyInput = String(new FormData(e.target).get("code"))
          .trim()
          .toUpperCase();
        verifyResult = verifyInput;
        render();
      };
    }
    el.onchange = (e) => {
      if (e.target.id === "identitySelect") {
        identityChoice = e.target.value;
        render();
      }
      if (e.target.id === "documentLoad") {
        documentLoad = Number(e.target.value);
        render();
      }
    };
    el.onclick = async (e) => {
      const b = e.target.closest("[data-doc-action]");
      if (!b) return;
      const a = b.dataset.docAction,
        code = b.dataset.code;
      if (a === "identify") {
        records.identities[identityChoice] = true;
        notify("დემო იდენტიფიკაცია დასრულდა");
      }
      if (a === "unidentify") {
        delete records.identities[identityChoice];
        notify("დემო სტატუსი განულდა");
      }
      if (a === "generate") {
        const l = eligible().find((x) => x.id === documentLoad);
        if (!l || !records.identities[l.driver] || !$("demoConsent").checked) {
          notify("დაადასტურეთ დემო თანხმობა.");
          return;
        }
        const prev = currentDoc(documentLoad);
        if (prev && docState(prev) === "active") {
          notify("აქტიური დემოდოკუმენტი უკვე არსებობს.");
          return;
        }
        records.docs.unshift({
          code: demoId("DEMO-AUTH"),
          loadId: l.id,
          vin: l.vin,
          car: l.car,
          origin: l.origin,
          destination: l.destination,
          owner: l.owner,
          driver: l.driver,
          expires: Date.now() + Number($("docDuration").value) * 3600000,
        });
        notify("დემოუფლებამოსილება შეიქმნა");
      }
      if (a === "showDoc") {
        const d = records.docs.find((x) => x.code === code);
        documentLoad = d.loadId;
        render();
        const target = $("documentPreview");
        if (target && currentDoc(documentLoad)?.code !== code) {
          target.outerHTML = demoDoc(d);
          drawQR(d.code);
          localize(el);
        }
        return;
      }
      if (a === "revoke") {
        const d = records.docs.find((x) => x.code === code);
        if (d) d.revoked = true;
        notify("დემოუფლებამოსილება გაუქმდა");
      }
      if (a === "verifyDoc" || a === "verifyCode") {
        await pending;
        await fetch("/api/demo-session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role: "terminal" }),
        });
        verifyInput = verifyResult = code;
        role = "terminal";
        view = "verify";
      }
      if (a === "release") {
        const d = records.docs.find((x) => x.code === code);
        if (docState(d) !== "active" || !$("releaseConsent").checked) {
          notify("დაადასტურეთ დემო თანხმობა.");
          return;
        }
        d.used = true;
        notify("დემო გატანა დადასტურდა");
      }
      if (a === "cancelRequest") {
        const r = records.requests.find((x) => x.code === code);
        if (r) r.cancelled = true;
        notify("დემომოთხოვნა გაუქმდა");
      }
      saveDocs();
      render();
    };
  }

  ("use strict");
  const driverKey = "autoload-drivers-v3";
  let drivers = [];
  try {
    const stored = JSON.parse(workspaceStore.getItem(driverKey));
    if (Array.isArray(stored)) drivers = stored;
  } catch {}
  let driverLoad = null,
    driverFilter = "all",
    driverSort = "recommended";
  function persistDrivers() {
    try {
      workspaceStore.setItem(driverKey, JSON.stringify(drivers));
      return true;
    } catch {
      return false;
    }
  }
  function resetDrivers() {
    drivers = [];
    driverLoad = null;
    driverFilter = "all";
    driverSort = "recommended";
    persistDrivers();
  }
  function driverSlots(d) {
    if (!d || suite.blocked.includes(d.key)) return 0;
    return Math.max(
      0,
      d.capacity -
        d.unavailable -
        loads.filter(
          (l) =>
            l.driver === d.key && ["assigned", "transit"].includes(l.status),
        ).length,
    );
  }
  function driverScore(d) {
    return (
      (d.score * d.ratingCount + d.reviews.reduce((s, r) => s + r.score, 0)) /
      (d.ratingCount + d.reviews.length)
    ).toFixed(1);
  }
  function driverPhoto(d) {
    return typeof d.photo === "string" &&
      /^(driver-[12]\.webp|data:image\/jpeg;base64,[a-zA-Z0-9+/=]+)$/.test(
        d.photo,
      )
      ? d.photo
      : "";
  }
  function renderDrivers() {
    $("heading").textContent = "ევაკუატორების კატალოგი";
    $("subheading").textContent =
      "შეადარეთ სატესტო მძღოლები, აირჩიეთ ევაკუატორი და დანიშნეთ შეკვეთაზე.";
    const canChoose = role === "customer" || role === "admin",
      list = loads.filter(
        (l) => l.status === "open" && (role === "admin" || l.mine),
      );
    if (!list.some((l) => l.id === driverLoad))
      driverLoad = list[0]?.id ?? null;
    const show = drivers
      .filter((d) => driverFilter === "all" || driverSlots(d) > 0)
      .sort((a, b) =>
        driverSort === "price"
          ? a.price - b.price
          : driverSort === "slots"
            ? driverSlots(b) - driverSlots(a)
            : Number(driverScore(b)) - Number(driverScore(a)),
      );
    const el = $("drivers");
    el.innerHTML =
      '<div class="driver-toolbar"><div><h2>ხელმისაწვდომი ევაკუატორები</h2><p>ფოტოები და მონაცემები გამოგონილი სატესტო პროფილებია.</p></div><div class="driver-filters"><select id="driverFilter" aria-label="ხელმისაწვდომობა"><option value="all" ' +
      (driverFilter === "all" ? "selected" : "") +
      '>ყველა მძღოლი</option><option value="available" ' +
      (driverFilter === "available" ? "selected" : "") +
      '>თავისუფალი ადგილებით</option></select><select id="driverSort" aria-label="დალაგება"><option value="recommended">რეიტინგით</option><option value="price" ' +
      (driverSort === "price" ? "selected" : "") +
      '>ფასით</option><option value="slots" ' +
      (driverSort === "slots" ? "selected" : "") +
      ">თავისუფალი ადგილებით</option></select></div></div>" +
      (canChoose
        ? '<div class="driver-order"><label>აირჩიეთ გადასაზიდი შეკვეთა<select id="driverLoad">' +
          (list.length
            ? loadChoices(list, driverLoad)
            : '<option value="">ღია შეკვეთები არ არის</option>') +
          "</select></label><p>მძღოლის არჩევა ავტომატურად ანიჭებს მას შეკვეთას შეთავაზებულ სატესტო ფასად.</p></div>"
        : "") +
      '<div class="driver-grid">' +
      (show
        .map((d) => {
          const slots = driverSlots(d),
            edit =
              role === "admin" || (role === "driver" && d.key === ownDriver),
            verified = records.identities[d.key];
          const completed = loads.filter(
            (x) =>
              x.driver === d.key &&
              x.status === "delivered" &&
              (role === "admin" || x.mine),
          );
          return (
            '<article class="driver-card"><div class="driver-image">' +
            (driverPhoto(d)
              ? '<img src="' +
                esc(driverPhoto(d)) +
                '" alt="მძღოლი და ევაკუატორი" loading="lazy">'
              : '<div class="photo-empty">ფოტო ჯერ არ არის</div>') +
            '<span class="image-demo">DEMO</span></div><div class="driver-body"><div class="driver-name"><div><h2>' +
            esc(d.name) +
            "</h2><p>" +
            esc(d.truck) +
            " · " +
            esc(d.plate) +
            '</p></div><span class="tag ' +
            (slots ? "open" : "cancelled") +
            '">' +
            (slots ? "ხელმისაწვდომია" : "ადგილები შევსებულია") +
            '</span></div><div class="driver-rating"><span class="star">★</span> <strong>' +
            driverScore(d) +
            "</strong> <span>(" +
            (d.ratingCount + d.reviews.length) +
            ' შეფასება)</span> <span class="tag ' +
            (verified ? "open" : "delivered") +
            '">' +
            (verified ? "დემო იდენტიფიცირებულია" : "სატესტო პროფილი") +
            '</span></div><div class="route-panel"><div class="route">● ' +
            esc(
              loads.find((x) => x.id === driverLoad)?.origin.split(" · ")[0] ||
                "ფოთი",
            ) +
            " <span>→</span> " +
            esc(
              loads
                .find((x) => x.id === driverLoad)
                ?.destination.split(" · ")[0] || "თბილისი",
            ) +
            '</div></div><div class="driver-metrics"><div><span>ტევადობა</span><strong>' +
            d.capacity +
            "</strong></div><div><span>თავისუფალი ადგილები</span><strong>" +
            slots +
            "</strong></div><div><span>შესრულებული შეკვეთები</span><strong>" +
            (d.completed +
              loads.filter(
                (l) => l.driver === d.key && l.status === "delivered",
              ).length) +
            '</strong></div></div><div class="driver-price"><span>ფასი ერთ ავტომობილზე</span><strong>' +
            d.price +
            ' ₾</strong></div><div class="actions">' +
            (canChoose
              ? '<button class="primary" data-driver-action="choose" data-driver-id="' +
                d.id +
                '" ' +
                (!slots || !driverLoad ? "disabled" : "") +
                ">ევაკუატორის არჩევა</button>"
              : "") +
            (edit
              ? '<button class="ghost" data-driver-action="edit" data-driver-id="' +
                d.id +
                '">პროფილის რედაქტირება</button><label class="upload-label">ფოტოს ატვირთვა<input type="file" accept="image/jpeg,image/png,image/webp" data-photo-id="' +
                d.id +
                '"></label><p class="docs-info">ატვირთეთ მხოლოდ სატესტო ფოტო. ინახება მონაცემთა ბაზაში.</p>'
              : "") +
            (canChoose &&
            completed.some((x) => !d.reviews.some((r) => r.order === x.id))
              ? '<button class="ghost" data-driver-action="rate" data-driver-id="' +
                d.id +
                '">შეფასების დამატება</button>'
              : "") +
            "</div>" +
            (d.reviews.length
              ? '<div class="driver-reviews"><h3>შეფასებები</h3>' +
                d.reviews
                  .slice(-3)
                  .reverse()
                  .map(
                    (r) =>
                      "<p>★ " +
                      r.score +
                      " / 5 · #" +
                      r.order +
                      " " +
                      esc(r.comment) +
                      "</p>",
                  )
                  .join("") +
                "</div>"
              : "") +
            "</div></article>"
          );
        })
        .join("") ||
        '<div class="empty">თავისუფალი ევაკუატორები ვერ მოიძებნა.</div>') +
      "</div>";
    el.onchange = (e) => {
      if (e.target.id === "driverLoad") {
        driverLoad = Number(e.target.value);
        render();
      }
      if (e.target.id === "driverFilter") {
        driverFilter = e.target.value;
        render();
      }
      if (e.target.id === "driverSort") {
        driverSort = e.target.value;
        render();
      }
      if (e.target.dataset.photoId) uploadDriverPhoto(e.target);
    };
    el.onclick = (e) => {
      const b = e.target.closest("[data-driver-action]");
      if (!b) return;
      const d = drivers.find((x) => x.id === b.dataset.driverId),
        a = b.dataset.driverAction;
      if (!d) return;
      if (a === "choose" && canChoose) {
        const l = loads.find(
          (x) =>
            x.id === driverLoad &&
            x.status === "open" &&
            (role === "admin" || x.mine),
        );
        if (!l || driverSlots(d) <= 0) return;
        confirmModal(
          "ევაკუატორის არჩევა",
          d.name + " · " + l.car + " · " + d.price + " ₾",
          () => {
            if (l.status !== "open" || driverSlots(d) <= 0) return;
            l.driver = d.key;
            l.price = d.price;
            l.status = "assigned";
            selected = l.id;
            view = "mine";
            if (role === "admin") view = "all";
            notify("მძღოლი დანიშნულია");
          },
        );
      }
      if (
        a === "edit" &&
        (role === "admin" || (role === "driver" && d.key === ownDriver))
      )
        openModal(
          "პროფილის რედაქტირება",
          "სატესტო ევაკუატორის მონაცემები.",
          '<div class="form-grid">' +
            field(
              "ევაკუატორის მოდელი",
              "truck",
              "text",
              d.truck,
              'required maxlength="70"',
            ) +
            field(
              "სატესტო ნომერი",
              "plate",
              "text",
              d.plate,
              'required maxlength="20"',
            ) +
            field(
              "ტევადობა",
              "capacity",
              "number",
              d.capacity,
              'required min="1" max="20"',
            ) +
            field(
              "დაკავებული დამატებითი ადგილები",
              "unavailable",
              "number",
              d.unavailable,
              'required min="0" max="20"',
            ) +
            field(
              "ფასი ერთ ავტომობილზე",
              "price",
              "number",
              d.price,
              'required min="1" max="100000"',
            ) +
            "</div>",
          "შენახვა",
          (f) => {
            const n = Number(f.get("capacity")),
              u = Number(f.get("unavailable")),
              active = loads.filter(
                (l) =>
                  l.driver === d.key &&
                  ["assigned", "transit"].includes(l.status),
              ).length;
            if (u + active > n) {
              notify("დაკავებული ადგილები ტევადობას აღემატება.");
              return false;
            }
            Object.assign(d, {
              truck: f.get("truck"),
              plate: f.get("plate"),
              capacity: n,
              unavailable: u,
              price: Number(f.get("price")),
            });
            persistDrivers();
            notify("პროფილი განახლდა");
            return true;
          },
        );
      if (a === "rate" && canChoose) {
        const orders = loads.filter(
          (x) =>
            x.driver === d.key &&
            x.status === "delivered" &&
            (role === "admin" || x.mine) &&
            !d.reviews.some((r) => r.order === x.id),
        );
        openModal(
          "შეფასების დამატება",
          "შეაფასეთ დასრულებული სატესტო გადაზიდვა.",
          '<div class="form-grid"><label class="full">შეკვეთა<select name="order">' +
            loadChoices(orders, orders[0]?.id) +
            '</select></label><label class="full">რეიტინგი<select name="score"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select></label><label class="full">კომენტარი<textarea name="comment" maxlength="250" placeholder="სატესტო კომენტარი"></textarea></label></div>',
          "შენახვა",
          (f) => {
            d.reviews.push({
              order: Number(f.get("order")),
              score: Number(f.get("score")),
              comment: String(f.get("comment")),
            });
            persistDrivers();
            notify("შეფასება შენახულია");
            return true;
          },
        );
      }
    };
  }
  async function uploadDriverPhoto(input) {
    const d = drivers.find((x) => x.id === input.dataset.photoId),
      f = input.files?.[0];
    if (
      !d ||
      !f ||
      !(role === "admin" || (role === "driver" && d.key === ownDriver))
    )
      return;
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
      f.size > 12 * 1024 * 1024
    ) {
      notify("აირჩიეთ JPG, PNG ან WebP ფოტო, მაქსიმუმ 12 MB.");
      return;
    }
    try {
      const img = new Image(),
        url = URL.createObjectURL(f);
      try {
        img.src = url;
        await img.decode();
        const scale = Math.min(1, 900 / img.width, 650 / img.height),
          c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        const prev = d.photo;
        d.photo = c.toDataURL("image/jpeg", 0.8);
        if (!persistDrivers()) {
          d.photo = prev;
          notify("ფოტოს შენახვა ვერ მოხერხდა.");
          return;
        }
        notify("ფოტო შენახულია");
        render();
      } finally {
        URL.revokeObjectURL(url);
      }
    } catch {
      notify("ფოტოს გახსნა ვერ მოხერხდა.");
    }
  }

  ("use strict");
  const suiteKey = "autoload-suite-v4";
  function initialSuite() {
    return {
      payments: {},
      insurance: {},
      photos: {},
      progress: {},
      bookings: [],
      sos: [],
      referrals: [],
      port: {},
      notices: [],
      prefs: { sms: true, whatsapp: false, viber: false },
      commission: 5,
      blocked: [],
      complaints: [],
      comparisons: {},
    };
  }
  let suite = initialSuite();
  try {
    suite = {
      ...suite,
      ...JSON.parse(workspaceStore.getItem(suiteKey) || "{}"),
    };
  } catch {}
  let suiteOrder = null,
    portQuery = "",
    compareStage = "delivered";
  const suiteViews = {
    track: [
      "მონიტორინგი და ფოტოები",
      "GPS-ის, ETA-სა და ავტომობილის მდგომარეობის სატესტო კონტროლი.",
    ],
    finance: [
      "ფინანსები და გადახდა",
      "სატესტო ანგარიშსწორება, დაზღვევა და ინვოისები.",
    ],
    booking: [
      "წინასწარი დაჯავშნა",
      "დაჯავშნეთ სატესტო ევაკუატორი ავტომობილის ჩამოსვლამდე.",
    ],
    dealer: [
      "დილერის კაბინეტი",
      "მართეთ რამდენიმე ავტომობილი, VIN და შეკვეთები ერთ სივრცეში.",
    ],
    port: [
      "ტერმინალის ინფორმაცია",
      "VIN-ით მოძებნეთ ტერმინალის სატესტო მონაცემები.",
    ],
    sos: [
      "SOS და უკანა გზა",
      "სასწრაფო მოთხოვნა და უკანა მიმართულების გადაზიდვა.",
    ],
    referrals: [
      "რეფერალები და ბონუსები",
      "სატესტო მოწვევები და ბონუსების ისტორია.",
    ],
    notices: [
      "შეტყობინებები",
      "შეკვეთების ცვლილებები და შეტყობინებების პარამეტრები.",
    ],
    admin: ["მართვის ცენტრი", "სტატისტიკა, საკომისიო, მძღოლები და საჩივრები."],
  };
  function suiteNav(r) {
    let keys =
      r === "admin"
        ? [
            "admin",
            "track",
            "finance",
            "booking",
            "dealer",
            "port",
            "sos",
            "referrals",
            "notices",
          ]
        : r === "customer"
          ? [
              "track",
              "finance",
              "booking",
              "dealer",
              "port",
              "sos",
              "referrals",
              "notices",
            ]
          : r === "driver"
            ? ["track", "finance", "booking", "sos", "notices"]
            : ["port", "notices"];
    return keys.map((k) => [
      suiteViews[k][0],
      {
        track: "◎",
        finance: "₾",
        booking: "▣",
        dealer: "▤",
        port: "⚓",
        sos: "!",
        referrals: "◇",
        notices: "◉",
        admin: "▥",
      }[k],
      "suite:" + k,
    ]);
  }
  function saveSuite() {
    try {
      workspaceStore.setItem(suiteKey, JSON.stringify(suite));
      return true;
    } catch {
      return false;
    }
  }
  function resetSuite() {
    suite = initialSuite();
    suiteOrder = null;
    portQuery = "";
    saveSuite();
  }
  function logNotice(msg) {
    suite.notices.unshift({ text: msg, at: new Date().toISOString() });
    suite.notices = suite.notices.slice(0, 60);
    saveSuite();
    if (document.getElementById("noticeCount"))
      document.getElementById("noticeCount").textContent = suite.notices.length;
  }
  function suiteLoads() {
    return loads.filter(
      (l) =>
        role === "admin" ||
        role === "terminal" ||
        (role === "driver" &&
          (l.driver === ownDriver || l.status === "open")) ||
        (role === "customer" && l.mine),
    );
  }
  function orderSelect(list) {
    if (!list.some((l) => l.id === suiteOrder))
      suiteOrder = list[0]?.id ?? null;
    return (
      '<div class="suite-toolbar"><label>შეკვეთა</label><select id="suiteOrder">' +
      (list.length
        ? loadChoices(list, suiteOrder)
        : '<option value="">შეკვეთები არ არის</option>') +
      "</select><small>DEMO</small></div>"
    );
  }
  function sc(title, inner, full = false) {
    return (
      '<article class="suite-card ' +
      (full ? "suite-full" : "") +
      '"><h2>' +
      title +
      "</h2>" +
      inner +
      "</article>"
    );
  }
  function sb(label, act, extra = "", style = "primary") {
    return (
      '<button type="button" class="' +
      style +
      '" data-suite-action="' +
      act +
      '" ' +
      extra +
      ">" +
      label +
      "</button>"
    );
  }
  function sr(title, body) {
    return '<div class="suite-record"><h3>' + title + "</h3>" + body + "</div>";
  }
  function sm(items) {
    return (
      '<div class="suite-metrics">' +
      items
        .map(
          ([label, val]) =>
            "<div><span>" +
            esc(label) +
            "</span><strong>" +
            esc(val) +
            "</strong></div>",
        )
        .join("") +
      "</div>"
    );
  }
  function suiteEmpty(text = "ჩანაწერები ჯერ არ არის.") {
    return '<div class="empty">' + text + "</div>";
  }
  function opt(value, label, selected) {
    return (
      '<option value="' +
      esc(value) +
      '" ' +
      (selected === value ? "selected" : "") +
      ">" +
      label +
      "</option>"
    );
  }
  function sf(label, name, type, value = "", extras = "") {
    return field(label, name, type, value, extras);
  }
  function finish(msg) {
    saveSuite();
    save();
    notify(msg);
    render();
  }
  function fmtDate(date) {
    return new Date(date).toLocaleString(
      language === "ka" ? "ka-GE" : language === "ru" ? "ru-RU" : "en-GB",
      { timeZone: "Asia/Tbilisi" },
    );
  }
  const stageLabels = {
    before: "დატვირთვამდე",
    loaded: "დატვირთვის შემდეგ",
    road: "ტრანსპორტირებისას",
    delivered: "ჩაბარებისას",
  };
  function photoURL(x) {
    return typeof x === "string" &&
      /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(x)
      ? x
      : "";
  }
  function progressFor(l) {
    return l.status === "delivered"
      ? 100
      : l.status === "transit"
        ? Math.max(35, Math.min(95, suite.progress[l.id] ?? 55))
        : l.status === "assigned"
          ? 12
          : 0;
  }
  function paymentFor(l) {
    return (
      suite.payments[l.id] || {
        status: "unpaid",
        amount: l.price,
        method: "card",
      }
    );
  }
  const payLabels = {
    unpaid: "გადაუხდელი",
    held: "თანხა დაცულია (დემო)",
    released: "მძღოლთან გადარიცხულია (დემო)",
  };
  function renderSuite() {
    const key = view.split(":")[1],
      el = $("suite"),
      meta = suiteViews[key] || suiteViews.notices;
    $("heading").textContent = meta[0];
    $("subheading").textContent = meta[1];
    let html = "",
      list = suiteLoads(),
      l;
    if (["track", "finance", "booking"].includes(key)) {
      html = orderSelect(list);
      l = list.find((x) => x.id === suiteOrder);
    }
    if (key === "track") {
      if (!l) html += suiteEmpty("შეკვეთები არ არის");
      else {
        const p = progressFor(l),
          distance = Math.round(310 * (1 - p / 100)),
          mins = Math.round((distance / 65) * 60),
          photo = suite.photos[l.id] || {},
          mayEdit =
            role === "admin" ||
            (role === "driver" && l.driver === ownDriver) ||
            (role === "customer" && l.mine);
        const geo =
          p === 100
            ? "თბილისი"
            : p >= 65
              ? "გორი"
              : p >= 35
                ? "ქუთაისი"
                : "ფოთი";
        html +=
          '<div class="suite-grid">' +
          sc(
            "GPS და ETA (დემო)",
            '<span class="suite-badge">სიმულირებული მარშრუტი — არა რეალური GPS</span><div class="suite-route"><div class="route-labels"><span>' +
              esc(l.origin) +
              "</span><span>" +
              esc(l.destination) +
              '</span></div><div class="route-track"><div class="route-fill" style="width:' +
              p +
              '%"></div><div class="route-truck" style="left:' +
              p +
              '%">🚛</div></div><div class="route-labels"><span>' +
              geo +
              "</span><span>" +
              p +
              "%</span></div></div>" +
              sm([
                ["დარჩენილი მანძილი", distance + " კმ"],
                [
                  "სავარაუდო დრო",
                  Math.floor(mins / 60) + " სთ " + (mins % 60) + " წთ",
                ],
                ["სტატუსი", statuses[l.status]],
              ]) +
              "<p>მანძილი და დრო პირობითია და ცოცხალ მოძრაობას არ ასახავს.</p>" +
              ((role === "driver" || role === "admin") && l.status === "transit"
                ? sb("სიმულაციის წინ გადაწევა", "advance")
                : ""),
          ) +
          sc(
            "გადაზიდვის ეტაპები",
            [
              "შეკვეთა განთავსებულია",
              "მძღოლი შერჩეულია",
              "უფლებამოსილება შექმნილია",
              "ავტომობილი დატვირთულია",
              "ავტომობილი გზაშია",
              "ავტომობილი ჩაბარებულია",
            ]
              .map((name, i) => {
                let done = [
                  true,
                  !!l.driver,
                  !!currentDoc(l.id),
                  ["transit", "delivered"].includes(l.status) || !!photo.loaded,
                  ["transit", "delivered"].includes(l.status),
                  l.status === "delivered",
                ][i];
                return (
                  '<div class="doc-step"><b>' +
                  (done ? "✓" : "○") +
                  "</b>" +
                  name +
                  "</div>"
                );
              })
              .join(""),
          ) +
          sc(
            "ავტომობილის ფოტოფიქსაცია",
            '<p>ატვირთეთ მხოლოდ სატესტო ავტომობილის ფოტოები. ფოტოები ინახება მონაცემთა ბაზაში.</p><div class="suite-photos">' +
              Object.entries(stageLabels)
                .map(
                  ([k, label]) =>
                    '<div class="suite-photo"><h3>' +
                    label +
                    "</h3>" +
                    (photoURL(photo[k])
                      ? '<img alt="' +
                        label +
                        '" src="' +
                        photoURL(photo[k]) +
                        '">'
                      : suiteEmpty("ფოტო ჯერ არ არის")) +
                    (mayEdit
                      ? '<label>ფოტოს ატვირთვა<input type="file" data-suite-photo="' +
                        k +
                        '" accept="image/jpeg,image/png,image/webp"></label>'
                      : "") +
                    "</div>",
                )
                .join("") +
              "</div>",
            true,
          ) +
          sc(
            "AI დაზიანებების შედარება (დემო)",
            '<p>აირჩიეთ ორი ატვირთული ფოტო. დემო აჩვენებს პიქსელების ვიზუალურ სხვაობას და არა დაზიანების დიაგნოზს.</p><label>შესადარებელი ეტაპი<select id="compareStage">' +
              Object.entries(stageLabels)
                .filter(([k]) => k !== "before")
                .map(([k, v]) => opt(k, v, compareStage))
                .join("") +
              "</select></label>" +
              sb(
                "ფოტოების შედარება",
                "compare",
                !photo.before || !photo[compareStage] ? "disabled" : "",
              ) +
              (suite.comparisons[l.id]
                ? '<div class="doc-result neutral">' +
                  esc(suite.comparisons[l.id].difference) +
                  "% — ვიზუალური სხვაობა (დემო)</div>"
                : "") +
              "<p>განათება, კუთხე და მასშტაბი ცვლის შედეგს; საჭიროა ადამიანის შემოწმება.</p>",
            true,
          ) +
          "</div>";
      }
    }
    if (key === "finance") {
      if (!l) html += suiteEmpty("შეკვეთები არ არის");
      else {
        let p = paymentFor(l),
          fee = Math.round(p.amount * suite.commission) / 100,
          ins = suite.insurance[l.id],
          canPay = role === "customer" || role === "admin";
        html +=
          '<div class="suite-grid">' +
          sc(
            "უსაფრთხო ანგარიშსწორება (დემო)",
            '<span class="suite-badge">რეალური თანხა არ მოძრაობს</span>' +
              row("შეკვეთა", "#" + l.id) +
              row("გადაზიდვის ფასი", l.price + " ₾") +
              row("სატესტო საკომისიო", fee.toFixed(2) + " ₾") +
              row("სტატუსი", payLabels[p.status]) +
              (p.status === "unpaid" && canPay
                ? '<label>გადახდის მეთოდი<select id="payMethod"><option value="card">ბარათი (დემო)</option><option value="bank">საბანკო გადარიცხვა (დემო)</option></select></label>' +
                  sb("სატესტო გადახდა", "pay")
                : "") +
              (p.status === "held" && canPay
                ? "<p>თანხის გამოშვება შესაძლებელია მხოლოდ ჩაბარების შემდეგ.</p>" +
                  sb(
                    "თანხის გამოშვება (დემო)",
                    "releasePay",
                    l.status !== "delivered" ? "disabled" : "",
                  )
                : "") +
              (p.status !== "unpaid"
                ? '<div class="actions">' +
                  sb("ინვოისის ჩამოტვირთვა", "invoice", "", "ghost") +
                  "</div>"
                : ""),
          ) +
          sc(
            "დაზღვევის შეთავაზება (დემო)",
            "<p>ეს არ არის დაზღვევის ხელშეკრულება. რეალური მზღვეველი არ არის დაკავშირებული.</p>" +
              row("სატესტო პრემია", "20 ₾") +
              row("სატესტო ლიმიტი", "10 000 ₾") +
              row(
                "სტატუსი",
                ins ? "დემო მოთხოვნა აქტიურია" : "არ არის მოთხოვნილი",
              ) +
              (canPay && !ins
                ? sb("დაზღვევის მოთხოვნა (დემო)", "insurance")
                : canPay && ins
                  ? sb(
                      "მოთხოვნის გაუქმება",
                      "cancelInsurance",
                      "",
                      "ghost danger",
                    )
                  : "") +
              (ins ? "<p>" + esc(ins.code) + "</p>" : ""),
          ) +
          sc(
            "ფინანსური ისტორია",
            Object.entries(suite.payments)
              .filter(([id]) => list.some((x) => x.id === Number(id)))
              .map(([id, x]) =>
                sr(
                  "#" + id + " · " + x.amount + " ₾",
                  "<p>" +
                    payLabels[x.status] +
                    " · " +
                    fmtDate(x.at) +
                    "</p>" +
                    sb(
                      "ინვოისის ჩამოტვირთვა",
                      "invoice",
                      'data-order="' + id + '"',
                      "ghost",
                    ),
                ),
              )
              .join("") || suiteEmpty(),
            true,
          ) +
          "</div>";
      }
    }
    if (key === "booking") {
      if (!l) html += suiteEmpty("შეკვეთები არ არის");
      else {
        const available = drivers.filter((d) => driverSlots(d) > 0);
        html +=
          '<div class="suite-grid">' +
          sc(
            "დაჯავშნა (დემო)",
            '<p>დაჯავშნა ნიშნავს მძღოლის დანიშვნის სატესტო მოთხოვნას; რეალური ჯავშანი არ იგზავნება.</p><label>მძღოლი<select id="bookDriver">' +
              available
                .map((d) =>
                  opt(
                    d.id,
                    esc(d.name) + " · " + d.price + " ₾ · " + driverSlots(d),
                  ),
                )
                .join("") +
              '</select></label><label>გასვლის თარიღი<input id="bookDate" type="date" min="' +
              todayGeorgia() +
              '" value="' +
              todayGeorgia() +
              '"></label><label>გასვლის საათი<input id="bookTime" type="time" value="10:00"></label>' +
              sb(
                "დაჯავშნის შექმნა",
                "book",
                !available.length || l.status !== "open" || role === "driver"
                  ? "disabled"
                  : "",
              ),
          ) +
          sc(
            "ჩემი ჯავშნები",
            suite.bookings
              .filter((b) => list.some((x) => x.id === b.order))
              .map((b) =>
                sr(
                  "#" + b.order + " · " + esc(b.driver),
                  "<p>" +
                    esc(b.date) +
                    " · " +
                    esc(b.time) +
                    " · " +
                    (b.cancelled ? "გაუქმებულია" : "დემო ჯავშანი") +
                    "</p>" +
                    (!b.cancelled && role !== "driver"
                      ? sb(
                          "ჯავშნის გაუქმება",
                          "cancelBooking",
                          'data-id="' + esc(b.id) + '"',
                          "ghost danger",
                        )
                      : ""),
                ),
              )
              .join("") || suiteEmpty(),
          ) +
          "</div>";
      }
    }
    if (key === "dealer") {
      const total = list.reduce((s, x) => s + x.price, 0);
      html =
        '<div class="suite-grid">' +
        sc(
          "დილერის მიმოხილვა",
          sm([
            ["შეკვეთები", list.length],
            ["გზაშია", list.filter((x) => x.status === "transit").length],
            ["გადაზიდვის ჯამი", total + " ₾"],
          ]) +
            sb("ახალი განცხადება", "newDealer") +
            '<div class="actions">' +
            sb("VIN სკანერის დემო", "vinScan", "", "ghost") +
            "</div>",
        ) +
        sc(
          "ავტომობილების მასობრივი დამატება",
          '<p>თითო ხაზზე ჩაწერეთ სატესტო VIN; მოდელი და ფასი დროებით ავტომატურად მიეთითება.</p><label>VIN-ების სია<textarea id="bulkVIN" placeholder="TEST0000000000101&#10;TEST0000000000102"></textarea></label>' +
            sb("დემო განცხადებების დამატება", "bulk"),
        ) +
        sc(
          "ავტომობილები",
          list
            .map((x) =>
              sr(
                esc(x.car) + " · #" + x.id,
                "<p>" +
                  esc(x.vin) +
                  " · " +
                  statuses[x.status] +
                  " · " +
                  x.price +
                  " ₾</p>" +
                  sb(
                    "შეკვეთის ნახვა",
                    "viewOrder",
                    'data-order="' + x.id + '"',
                    "ghost",
                  ),
              ),
            )
            .join("") || suiteEmpty(),
          true,
        ) +
        "</div>";
    }
    if (key === "port") {
      const found = loads.find(
          (x) =>
            String(x.vin).toUpperCase() === portQuery ||
            String(x.id) === portQuery,
        ),
        info =
          found &&
          (suite.port[found.id] || {
            ship: "DEMO VESSEL",
            container: "DEMO" + found.id,
            date: found.date,
            ready: found.status !== "cancelled",
            fee: 40,
          });
      html =
        '<div class="suite-grid">' +
        sc(
          "ტერმინალის ძებნა (დემო)",
          '<p>მონაცემები პირობითია. რეალურ ტერმინალთან მონაცემთა კავშირი არ არსებობს.</p><label>VIN ან შეკვეთის ნომერი<input id="portQuery" value="' +
            esc(portQuery) +
            '" placeholder="TEST0000000000001"></label>' +
            sb("მოძებნა", "portSearch") +
            '<div class="actions">' +
            sb("სატესტო მაგალითი", "portExample", "", "ghost") +
            "</div>",
        ) +
        sc(
          "ტერმინალის მონაცემები",
          found
            ? row("VIN", found.vin) +
                row("გემი", info.ship) +
                row("კონტეინერი", info.container) +
                row("ჩამოსვლის თარიღი", info.date) +
                row("ტერმინალი", found.origin) +
                row("სატესტო გადასახადი", info.fee + " ₾") +
                row(
                  "გატანის სტატუსი",
                  info.ready ? "მზადაა გასატანად" : "არ არის მზად",
                ) +
                (role === "admin" || role === "terminal"
                  ? sb(
                      "გატანის სტატუსის შეცვლა",
                      "portToggle",
                      'data-order="' + found.id + '"',
                      "ghost",
                    )
                  : "")
            : suiteEmpty(
                portQuery ? "ჩანაწერი ვერ მოიძებნა" : "შეიყვანეთ სატესტო VIN.",
              ),
        ) +
        "</div>";
    }
    if (key === "sos") {
      html =
        '<div class="suite-grid">' +
        sc(
          "24/7 SOS ევაკუატორი (დემო)",
          '<p>სატესტო გამოძახება — რეალური მძღოლი არ გამოიძახება. რეალური დახმარებისთვის დაუკავშირდით მხარდაჭერას.</p><label>ქალაქი ან ადგილი<input id="sosPlace" placeholder="თბილისი"></label><label>დანიშნულება<input id="sosDest" placeholder="ფოთი"></label><label>მდგომარეობა<select id="sosCondition"><option value="არ დადის">არ დადის</option><option value="დადის">დადის</option></select></label>' +
            sb("დემო SOS მოთხოვნა", "sos") +
            '<p><a class="suite-link" href="tel:+995555004131">☎ +995 555 00 41 31</a></p>',
        ) +
        sc(
          "უკანა გზის შეკვეთები",
          '<p>შექმენით სატესტო შეკვეთა თბილისიდან ფოთისკენ.</p><label>ავტომობილი<input id="reverseCar" placeholder="2024 Toyota Camry"></label><label>სატესტო VIN<input id="reverseVIN" placeholder="TEST0000000000103"></label><label>ფასი (₾)<input id="reversePrice" type="number" min="1" value="200"></label>' +
            sb("უკანა გზის განცხადება", "reverse"),
        ) +
        sc(
          "SOS მოთხოვნები",
          suite.sos
            .map((x) =>
              sr(
                esc(x.id),
                "<p>" +
                  esc(x.place) +
                  " → " +
                  esc(x.dest) +
                  " · " +
                  esc(x.condition) +
                  " · " +
                  (x.done ? "დასრულებული" : "დემო მოთხოვნა მიღებულია") +
                  "</p>" +
                  (!x.done
                    ? sb(
                        "მოთხოვნის დასრულება",
                        "sosDone",
                        'data-id="' + esc(x.id) + '"',
                        "ghost",
                      )
                    : ""),
              ),
            )
            .join("") || suiteEmpty(),
          true,
        ) +
        "</div>";
    }
    if (key === "referrals") {
      html =
        '<div class="suite-grid">' +
        sc(
          "რეფერალური კოდი",
          '<div class="doc-result neutral">GATDISPECH-DEMO</div><p>ეს კოდი მხოლოდ სატესტოა. ფულადი ბონუსი არ გაიცემა.</p>' +
            sm([
              ["მოწვევები", suite.referrals.length],
              [
                "დემო ბონუსი",
                suite.referrals.reduce((s, x) => s + x.bonus, 0) + " ₾",
              ],
            ]) +
            sb("სატესტო მოწვევის დამატება", "referral"),
        ) +
        sc(
          "ბონუსების ისტორია",
          suite.referrals
            .map((x) =>
              sr(
                esc(x.code),
                "<p>" + fmtDate(x.at) + " · " + x.bonus + " ₾</p>",
              ),
            )
            .join("") || suiteEmpty(),
        ) +
        "</div>";
    }
    if (key === "notices") {
      html =
        '<div class="suite-grid">' +
        sc(
          "შეტყობინებების პარამეტრები",
          "<p>არხები მხოლოდ დემოა; SMS, WhatsApp და Viber შეტყობინებები რეალურად არ იგზავნება.</p>" +
            Object.entries(suite.prefs)
              .map(
                ([k, v]) =>
                  '<label class="checkline"><input type="checkbox" data-pref="' +
                  k +
                  '" ' +
                  (v ? "checked" : "") +
                  "> " +
                  { sms: "SMS", whatsapp: "WhatsApp", viber: "Viber" }[k] +
                  "</label>",
              )
              .join("") +
            sb("სატესტო შეტყობინება", "testNotice"),
        ) +
        sc(
          "შეტყობინებების ისტორია",
          suite.notices
            .map((x) => sr(esc(x.text), "<p>" + fmtDate(x.at) + "</p>"))
            .join("") || suiteEmpty(),
        ) +
        "</div>";
    }
    if (key === "admin") {
      const total = Object.values(suite.payments)
          .filter((p) => p.status === "released")
          .reduce((a, p) => a + p.amount, 0),
        rev = (total * suite.commission) / 100;
      html =
        '<div class="suite-grid">' +
        sc(
          "ადმინისტრატორის სტატისტიკა",
          sm([
            ["მძღოლები", drivers.length],
            ["შეკვეთები", loads.length],
            [
              "აქტიური გადაზიდვები",
              loads.filter((l) => ["assigned", "transit"].includes(l.status))
                .length,
            ],
            [
              "ჩაბარებული",
              loads.filter((l) => l.status === "delivered").length,
            ],
            ["დემო ბრუნვა", total + " ₾"],
            ["დემო საკომისიო", rev.toFixed(2) + " ₾"],
          ]) +
            '<div class="suite-chart">' +
            Object.entries(statuses)
              .map(([s, label]) => {
                const n = loads.filter((l) => l.status === s).length;
                return (
                  '<div class="suite-bar"><span>' +
                  label +
                  '</span><i><span style="width:' +
                  (n / Math.max(1, loads.length)) * 100 +
                  '%"></span></i><strong>' +
                  n +
                  "</strong></div>"
                );
              })
              .join("") +
            "</div>",
        ) +
        sc(
          "საკომისიოს მართვა",
          '<p>საკომისიო გამოიყენება მხოლოდ დემო ანგარიშსწორების საჩვენებლად.</p><label>საკომისიო (%)<input id="commission" type="number" min="0" max="30" step="0.5" value="' +
            suite.commission +
            '"></label>' +
            sb("საკომისიოს შენახვა", "commission"),
        ) +
        sc(
          "მძღოლების მართვა",
          drivers
            .map((d) =>
              sr(
                esc(d.name),
                row(
                  "სტატუსი",
                  suite.blocked.includes(d.key) ? "დაბლოკილია" : "აქტიური",
                ) +
                  row(
                    "იდენტიფიკაცია",
                    records.identities[d.key]
                      ? "დემო იდენტიფიცირებულია"
                      : "არ არის იდენტიფიცირებული",
                  ) +
                  sb(
                    suite.blocked.includes(d.key) ? "განბლოკვა" : "დაბლოკვა",
                    "block",
                    'data-driver="' + esc(d.key) + '"',
                    "ghost",
                  ),
              ),
            )
            .join(""),
        ) +
        sc(
          "საჩივრები (დემო)",
          '<label>სატესტო საჩივარი<textarea id="complaint" maxlength="200"></textarea></label>' +
            sb("საჩივრის დამატება", "complaint") +
            suite.complaints
              .map((c) =>
                sr(
                  esc(c.id),
                  "<p>" +
                    esc(c.text) +
                    "</p><p>" +
                    (c.closed ? "დასრულებული" : "განხილვაშია") +
                    "</p>" +
                    (!c.closed
                      ? sb(
                          "დახურვა",
                          "closeComplaint",
                          'data-id="' + esc(c.id) + '"',
                          "ghost",
                        )
                      : ""),
                ),
              )
              .join(""),
        ) +
        "</div>";
    }
    el.innerHTML = html;
    el.onchange = (e) => {
      const t = e.target;
      if (t.id === "suiteOrder") {
        suiteOrder = Number(t.value);
        render();
      } else if (t.id === "compareStage") {
        compareStage = t.value;
        render();
      } else if (t.dataset.suitePhoto) uploadSuitePhoto(t, l);
      else if (t.dataset.pref) {
        suite.prefs[t.dataset.pref] = t.checked;
        saveSuite();
      }
    };
    el.onclick = (e) => {
      const b = e.target.closest("[data-suite-action]");
      if (b) suiteAction(b, l, list);
    };
  }
  function suiteAction(b, l, list) {
    const a = b.dataset.suiteAction,
      id = b.dataset.id,
      byOrder = loads.find((x) => x.id === Number(b.dataset.order)),
      val = (n) => $(n)?.value.trim() || "",
      now = () => new Date().toISOString(),
      canPay = role === "customer" || role === "admin",
      bad = () => notify("შეავსეთ სწორი სატესტო მონაცემები.");
    if (
      a === "advance" &&
      l?.status === "transit" &&
      (role === "admin" || l.driver === ownDriver)
    ) {
      suite.progress[l.id] = Math.min(95, progressFor(l) + 12);
      return finish("GPS სიმულაცია განახლდა");
    }
    if (a === "compare" && l) {
      const photos = suite.photos[l.id] || {};
      if (!photos.before || !photos[compareStage]) return bad();
      return comparePhotos(l.id, photos.before, photos[compareStage]);
    }
    if (
      a === "pay" &&
      l &&
      canPay &&
      paymentFor(l).status === "unpaid" &&
      !["cancelled"].includes(l.status)
    ) {
      suite.payments[l.id] = {
        status: "held",
        amount: l.price,
        method: val("payMethod"),
        at: now(),
      };
      return finish("სატესტო თანხა დაცულია");
    }
    if (
      a === "releasePay" &&
      l &&
      canPay &&
      l.status === "delivered" &&
      paymentFor(l).status === "held"
    ) {
      suite.payments[l.id].status = "released";
      return finish("დემო ანგარიშსწორება დასრულდა");
    }
    if (a === "invoice") {
      const o = byOrder || l,
        p = o && suite.payments[o.id];
      if (!p || !list.includes(o)) return bad();
      const blob = new Blob(
        [
          "GATDISPECH.GE\n" +
            tr("სატესტო ინვოისი — არ არის საგადასახადო დოკუმენტი") +
            "\n#" +
            o.id +
            "\nVIN: " +
            o.vin +
            "\n" +
            tr("ავტომობილი") +
            ": " +
            o.car +
            "\n" +
            tr("გადაზიდვის ფასი") +
            ": " +
            p.amount +
            " GEL\n" +
            tr("სტატუსი") +
            ": " +
            tr(payLabels[p.status]) +
            "\n" +
            p.at +
            "\n" +
            tr("რეალური გადახდა არ შესრულებულა."),
        ],
        { type: "text/plain;charset=utf-8" },
      );
      const u = URL.createObjectURL(blob),
        link = document.createElement("a");
      link.href = u;
      link.download = "GATDISPECH-DEMO-" + o.id + ".txt";
      link.click();
      setTimeout(() => URL.revokeObjectURL(u), 1000);
      return notify("დემო ინვოისი ჩამოიტვირთა");
    }
    if (a === "insurance" && l && canPay) {
      suite.insurance[l.id] = { code: demoId("DEMO-INS"), at: now() };
      return finish("დემო დაზღვევის მოთხოვნა შეიქმნა");
    }
    if (a === "cancelInsurance" && l && canPay) {
      delete suite.insurance[l.id];
      return finish("მოთხოვნა გაუქმდა");
    }
    if (a === "book" && l && canPay && l.status === "open") {
      const d = drivers.find((x) => x.id === val("bookDriver")),
        date = val("bookDate"),
        time = val("bookTime");
      if (!d || !driverSlots(d) || date < todayGeorgia() || !time) return bad();
      l.driver = d.key;
      l.status = "assigned";
      l.price = d.price;
      l.date = date;
      suite.bookings.push({
        id: demoId("DEMO-BOOK"),
        order: l.id,
        driver: d.name,
        key: d.key,
        date,
        time,
      });
      return finish("დემო ჯავშანი შეიქმნა");
    }
    if (a === "cancelBooking" && canPay) {
      const r = suite.bookings.find((x) => x.id === id),
        o = r && loads.find((x) => x.id === r.order);
      if (!r || !o || o.status !== "assigned" || o.driver !== r.key)
        return notify("ჯავშნის გაუქმება შეუძლებელია.");
      r.cancelled = true;
      o.status = "open";
      delete o.driver;
      return finish("ჯავშანი გაუქმდა");
    }
    if (a === "newDealer" && canPay) return editLoad();
    if (a === "vinScan" && canPay) {
      const vin = "TEST" + String(Date.now()).slice(-13);
      notify("VIN სკანერის დემო: გამოყენებულია სატესტო VIN.");
      return editLoad(null, vin);
    }
    function add(car, vin, price, reverse) {
      loads.unshift({
        id: Math.max(1000, ...loads.map((x) => x.id)) + 1,
        car,
        vin,
        origin: reverse ? "თბილისი" : "ფოთი · ტერმინალი A",
        destination: reverse ? "ფოთი" : "თბილისი",
        price,
        date: todayGeorgia(),
        status: "open",
        owner: ownCustomer,
        condition: "დადის",
        offers: [],
        mine: true,
        note: "სატესტო განცხადება",
      });
    }
    const validVIN = (v) =>
      /^[A-HJ-NPR-Z0-9]{17}$/.test(v) &&
      !loads.some(
        (x) => x.vin === v && !["delivered", "cancelled"].includes(x.status),
      );
    if (a === "bulk" && canPay) {
      const rows = Array.from(
        new Set(val("bulkVIN").toUpperCase().split(/\s+/).filter(Boolean)),
      );
      if (!rows.length || rows.length > 30 || rows.some((v) => !validVIN(v)))
        return bad();
      rows.forEach((v) => add("სატესტო ავტომობილი", v, 250, false));
      return finish("დემო განცხადებები დაემატა");
    }
    if (a === "viewOrder" && byOrder) {
      view = role === "customer" ? "mine" : "all";
      selected = byOrder.id;
      resetFilters();
      return render();
    }
    if (a === "portSearch" || a === "portExample") {
      portQuery =
        a === "portExample"
          ? loads[0]?.vin || ""
          : val("portQuery").toUpperCase();
      return render();
    }
    if (a === "portToggle" && byOrder && ["terminal", "admin"].includes(role)) {
      const info = suite.port[byOrder.id] || {
        ship: "DEMO VESSEL",
        container: "DEMO" + byOrder.id,
        date: byOrder.date,
        ready: byOrder.status !== "cancelled",
        fee: 40,
      };
      info.ready = !info.ready;
      suite.port[byOrder.id] = info;
      return finish("ტერმინალის სტატუსი განახლდა");
    }
    if (a === "sos") {
      if (!val("sosPlace") || !val("sosDest")) return bad();
      suite.sos.unshift({
        id: demoId("DEMO-SOS"),
        place: val("sosPlace").slice(0, 100),
        dest: val("sosDest").slice(0, 100),
        condition: val("sosCondition"),
        at: now(),
        done: false,
      });
      return finish("დემო SOS მოთხოვნა მიღებულია");
    }
    if (a === "sosDone") {
      const r = suite.sos.find((x) => x.id === id);
      if (r) r.done = true;
      return finish("მოთხოვნა დასრულდა");
    }
    if (a === "reverse") {
      const car = val("reverseCar"),
        vin = val("reverseVIN").toUpperCase(),
        price = Number(val("reversePrice"));
      if (
        !car ||
        !validVIN(vin) ||
        price < 1 ||
        price > 100000 ||
        !Number.isFinite(price)
      )
        return bad();
      add(car.slice(0, 80), vin, price, true);
      return finish("უკანა გზის შეკვეთა შეიქმნა");
    }
    if (a === "referral") {
      suite.referrals.unshift({
        code: demoId("DEMO-REF"),
        at: now(),
        bonus: 10,
      });
      return finish("სატესტო მოწვევა დაემატა");
    }
    if (a === "testNotice") return finish("ეს არის სატესტო შეტყობინება");
    if (a === "commission" && role === "admin") {
      const v = Number(val("commission"));
      if (val("commission") === "" || !Number.isFinite(v) || v < 0 || v > 30)
        return bad();
      suite.commission = v;
      return finish("საკომისიო განახლდა");
    }
    if (a === "block" && role === "admin") {
      const d = b.dataset.driver;
      suite.blocked = suite.blocked.includes(d)
        ? suite.blocked.filter((x) => x !== d)
        : [...suite.blocked, d];
      return finish("მძღოლის სტატუსი განახლდა");
    }
    if (a === "complaint" && role === "admin") {
      let t = val("complaint");
      if (!t) return bad();
      suite.complaints.unshift({
        id: demoId("DEMO-TICKET"),
        text: t.slice(0, 200),
        closed: false,
      });
      return finish("საჩივარი დაემატა");
    }
    if (a === "closeComplaint" && role === "admin") {
      const c = suite.complaints.find((x) => x.id === id);
      if (c) c.closed = true;
      return finish("საჩივარი დასრულდა");
    }
  }
  async function comparePhotos(id, a, b) {
    try {
      async function pixels(url) {
        const im = new Image();
        im.src = url;
        await im.decode();
        const c = document.createElement("canvas");
        c.width = c.height = 48;
        const x = c.getContext("2d");
        x.drawImage(im, 0, 0, 48, 48);
        return x.getImageData(0, 0, 48, 48).data;
      }
      const [x, y] = await Promise.all([pixels(a), pixels(b)]);
      let delta = 0;
      for (let i = 0; i < x.length; i++)
        if (i % 4 !== 3) delta += Math.abs(x[i] - y[i]);
      suite.comparisons[id] = {
        difference: Math.round((100 * delta) / (48 * 48 * 3 * 255)),
        at: new Date().toISOString(),
      };
      finish("ფოტოების შედარება დასრულდა");
    } catch {
      notify("ფოტოების დამუშავება ვერ მოხერხდა.");
    }
  }
  async function uploadSuitePhoto(input, l) {
    const f = input.files?.[0],
      stage = input.dataset.suitePhoto;
    if (!f || !l || !stageLabels[stage]) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type) || f.size > 12 * 1024 * 1024)
      return notify("აირჩიეთ JPG, PNG ან WEBP ფოტო (12 მბ-მდე).");
    const u = URL.createObjectURL(f);
    try {
      const im = new Image();
      im.src = u;
      await im.decode();
      const ratio = Math.min(1, 700 / im.width, 500 / im.height),
        c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(im.width * ratio));
      c.height = Math.max(1, Math.round(im.height * ratio));
      const cx = c.getContext("2d");
      cx.fillStyle = "#fff";
      cx.fillRect(0, 0, c.width, c.height);
      cx.drawImage(im, 0, 0, c.width, c.height);
      const old = suite.photos[l.id] || {};
      suite.photos[l.id] = { ...old, [stage]: c.toDataURL("image/jpeg", 0.75) };
      if (!saveSuite()) {
        suite.photos[l.id] = old;
        return notify("ბრაუზერში თავისუფალი მეხსიერება არ არის.");
      }
      delete suite.comparisons[l.id];
      finish("ფოტო შენახულია");
    } catch {
      notify("ფოტოების დამუშავება ვერ მოხერხდა.");
    } finally {
      URL.revokeObjectURL(u);
    }
  }

  ("use strict");
  const $ = (id) => document.getElementById(id),
    esc = (s) =>
      String(s ?? "").replace(
        /[&<>"']/g,
        (c) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          })[c],
      );
  const statuses = {
    open: "ხელმისაწვდომია",
    assigned: "მძღოლი დანიშნულია",
    transit: "გზაშია",
    delivered: "ჩაბარებულია",
    cancelled: "გაუქმებულია",
  };
  const roles = {
    customer: "დამკვეთი",
    driver: "მძღოლი",
    admin: "ადმინისტრატორი",
    terminal: "ტერმინალი",
  };
  let ownDriver = "მძღოლი 01 (დემო)";
  const ownCustomer = "GAT Logistics (დემო)";
  let loads;
  try {
    loads = JSON.parse(workspaceStore.getItem("autoload-demo-v1")) || [];
  } catch {
    loads = [];
  }
  let role = "customer",
    view = "all",
    selected = 1008,
    modalAction = null,
    toastTimer;
  function todayGeorgia() {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Tbilisi",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const d = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    return d.year + "-" + d.month + "-" + d.day;
  }
  function save() {
    try {
      workspaceStore.setItem("autoload-demo-v1", JSON.stringify(loads));
    } catch {}
  }
  function notify(msg) {
    logNotice(msg);
    queueMicrotask(async () => {
      await pending;
      if (persistenceFailed) return;
      clearTimeout(toastTimer);
      $("toast").textContent = tr(msg);
      $("toast").classList.add("show");
      toastTimer = setTimeout(() => $("toast").classList.remove("show"), 3500);
    });
  }
  function tag(s) {
    return (
      '<span class="tag ' + esc(s) + '">' + esc(statuses[s] || s) + "</span>"
    );
  }
  async function selectRole(r) {
    await pending;
    const switched = await fetch("/api/demo-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: r }),
    });
    if (!switched.ok) return;
    role = r;
    view = r === "terminal" ? "verify" : r === "driver" ? "drivers" : "all";
    selected = null;
    resetFilters();
    $("statusFilter").value = "";
    render();
    document.querySelector(".sidebar").classList.remove("open");
    window.scrollTo(0, 0);
  }
  function resetFilters() {
    ["search", "statusFilter", "conditionFilter"].forEach(
      (x) => ($(x).value = ""),
    );
    $("sort").value = "new";
  }
  function navBtn(label, icon, key) {
    return (
      '<button class="side-btn ' +
      (view === key ? "active" : "") +
      '" data-view="' +
      key +
      '"><span class="ico">' +
      icon +
      "</span>" +
      label +
      "</button>"
    );
  }
  function render() {
    $("roles").innerHTML = Object.entries(roles)
      .map(
        ([r, label], i) =>
          '<button class="side-btn ' +
          (role === r ? "active" : "") +
          '" data-role="' +
          r +
          '"><span class="ico">' +
          ["▤", "▰", "⚙", "▣"][i] +
          "</span>" +
          label +
          "</button>",
      )
      .join("");
    const navs =
      role === "terminal"
        ? [["QR გადამოწმება", "▣", "verify"]]
        : role === "customer"
          ? [
              ["გადაზიდვების ბირჟა", "▦", "all"],
              ["ჩემი განცხადებები", "▤", "mine"],
              ["შეთავაზებები", "◈", "offers"],
            ]
          : role === "driver"
            ? [
                ["ხელმისაწვდომი", "▦", "all"],
                ["ჩემი შეკვეთები", "▰", "mine"],
                ["ჩემი შეთავაზებები", "◈", "offers"],
              ]
            : [
                ["ყველა გადაზიდვა", "▦", "all"],
                ["ჩაბარებული", "✓", "delivered"],
                ["გაუქმებული", "×", "cancelled"],
              ];
    if (role !== "terminal")
      navs.push(["ევაკუატორების კატალოგი", "▰", "drivers"]);
    if (role === "customer" || role === "admin")
      navs.push(
        ["უფლებამოსილებები", "▧", "authorizations"],
        ["ონლაინ ნოტარიუსი", "◷", "notary"],
      );
    if (role === "driver")
      navs.push(
        ["მძღოლის იდენტიფიკაცია", "▣", "identity"],
        ["უფლებამოსილებები", "▧", "authorizations"],
      );
    if (role === "admin")
      navs.push(
        ["მძღოლის იდენტიფიკაცია", "▣", "identity"],
        ["QR გადამოწმება", "▣", "verify"],
      );
    navs.push(...suiteNav(role));
    $("noticeCount").textContent = suite.notices.length;
    $("nav").innerHTML = navs.map((a) => navBtn(...a)).join("");
    $("activeDriver").hidden = role !== "driver";
    $("activeDriver").value = ownDriver;
    const docMode = ["authorizations", "notary", "identity", "verify"].includes(
        view,
      ),
      driverMode = view === "drivers",
      suiteMode = view.startsWith("suite:");
    $("workspace").hidden = docMode || driverMode || suiteMode;
    $("stats").hidden = docMode || driverMode || suiteMode;
    $("docs").hidden = !docMode;
    $("drivers").hidden = !driverMode;
    $("suite").hidden = !suiteMode;
    if (suiteMode) {
      $("newLoad").hidden = true;
      $("breadcrumb").textContent = roles[role];
      renderSuite();
      localize(document.body);
      return;
    }
    if (driverMode) {
      $("newLoad").hidden = true;
      $("breadcrumb").textContent = roles[role];
      renderDrivers();
      localize(document.body);
      return;
    }
    if (docMode) {
      $("newLoad").hidden = true;
      $("breadcrumb").textContent = roles[role];
      renderDocs();
      localize(document.body);
      return;
    }
    $("heading").textContent =
      role === "admin"
        ? "ადმინისტრირება"
        : role === "driver"
          ? "მძღოლის სამუშაო სივრცე"
          : "გადაზიდვების ბირჟა";
    $("subheading").textContent =
      role === "admin"
        ? "აკონტროლეთ შეკვეთები და განაახლეთ სტატუსები."
        : role === "driver"
          ? "იპოვეთ ტვირთი, შესთავაზეთ ფასი და მართეთ შეკვეთები."
          : "განათავსეთ ავტომობილი და მიიღეთ შეთავაზებები მძღოლებისგან.";
    $("breadcrumb").textContent = roles[role];
    $("newLoad").hidden = role === "driver";
    const scoped =
      role === "customer"
        ? loads.filter((l) => l.mine)
        : role === "driver"
          ? loads.filter((l) => l.driver === ownDriver || l.status === "open")
          : loads;
    const statData = [
      [
        "ხელმისაწვდომი",
        scoped.filter((l) => l.status === "open").length,
        "▦",
        "მზადაა გადასაზიდად",
      ],
      [
        "დანიშნული",
        scoped.filter((l) => l.status === "assigned").length,
        "▰",
        "მძღოლი შერჩეულია",
      ],
      [
        "გზაშია",
        scoped.filter((l) => l.status === "transit").length,
        "◷",
        "აქტიური გადაზიდვა",
      ],
      [
        "ჩაბარებული",
        scoped.filter((l) => l.status === "delivered").length,
        "✓",
        "დასრულებული",
      ],
    ];
    $("stats").innerHTML = statData
      .map(
        ([a, b, c, d]) =>
          '<div class="stat"><div class="stat-top"><span>' +
          a +
          '</span><span class="stat-icon">' +
          c +
          "</span></div><strong>" +
          b +
          "</strong><small>" +
          d +
          "</small></div>",
      )
      .join("");
    const list = visibleLoads();
    $("boardTitle").textContent =
      navs.find((a) => a[2] === view)?.[0] || "გადაზიდვები";
    $("count").textContent = list.length + " განცხადება";
    if (!list.some((l) => l.id === selected)) selected = list[0]?.id ?? null;
    $("list").innerHTML = list.length
      ? list
          .map(
            (l) =>
              '<button class="load ' +
              (l.id === selected ? "selected" : "") +
              '" data-id="' +
              l.id +
              '"><div><div class="load-top"><h3>' +
              esc(l.car) +
              "</h3>" +
              tag(l.status) +
              '</div><div class="meta">#' +
              l.id +
              " · " +
              esc(l.vin) +
              '</div><div class="route"><span class="from">●</span>' +
              esc(l.origin.split(" · ")[0]) +
              " <span>→</span> " +
              esc(l.destination) +
              '</div></div><div class="price">' +
              l.price +
              " ₾<small>" +
              esc(l.date) +
              '</small></div><div></div><div class="condition">' +
              esc(l.condition) +
              (l.offers.length ? " · " + l.offers.length + " შეთავაზება" : "") +
              "</div></button>",
          )
          .join("")
      : '<div class="empty">განცხადებები ვერ მოიძებნა. შეცვალეთ ფილტრები ან დაამატეთ ახალი შეკვეთა.</div>';
    renderDetails();
    localize(document.body);
  }
  function visibleLoads() {
    let list = loads.filter((l) =>
      role === "driver"
        ? view === "all"
          ? l.status === "open"
          : view === "mine"
            ? l.driver === ownDriver
            : l.offers.some((o) => o.driver === ownDriver)
        : role === "customer"
          ? view === "mine"
            ? l.mine
            : view === "offers"
              ? l.mine && l.offers.length > 0
              : true
          : view === "all" || l.status === view,
    );
    const q = $("search").value.trim().toLowerCase(),
      s = $("statusFilter").value,
      c = $("conditionFilter").value;
    list = list.filter(
      (l) =>
        (!q ||
          [l.car, l.vin, l.id, l.origin, l.destination].some((v) =>
            (String(v) + " " + tr(String(v))).toLowerCase().includes(q),
          )) &&
        (!s || l.status === s) &&
        (!c || l.condition === c),
    );
    return list.sort((a, b) =>
      $("sort").value === "priceHigh"
        ? b.price - a.price
        : $("sort").value === "priceLow"
          ? a.price - b.price
          : b.id - a.id,
    );
  }
  function row(k, v) {
    return (
      '<div class="detail-row"><span>' +
      esc(k) +
      "</span><b>" +
      esc(v) +
      "</b></div>"
    );
  }
  function action(label, act, style = "primary") {
    return (
      '<button class="' +
      style +
      '" data-action="' +
      act +
      '">' +
      label +
      "</button>"
    );
  }
  function renderDetails() {
    const l = loads.find((x) => x.id === selected);
    if (!l) {
      $("details").innerHTML =
        '<div class="empty">აირჩიეთ განცხადება დეტალების სანახავად.</div>';
      return;
    }
    let buttons = "",
      canManage = role === "admin" || (role === "customer" && l.mine);
    if (
      l.driver &&
      ["assigned", "transit", "delivered"].includes(l.status) &&
      (canManage || (role === "driver" && l.driver === ownDriver))
    )
      buttons += action("უფლებამოსილების ნახვა", "doc", "ghost");
    if (l.status === "open" && role === "driver")
      buttons =
        action("შეკვეთის აღება", "take") +
        action("სხვა ფასის შეთავაზება", "offer", "ghost");
    if (l.status === "open" && canManage)
      buttons =
        action("ევაკუატორის არჩევა", "chooseDriver") +
        action("განცხადების რედაქტირება", "edit", "ghost") +
        action("გაუქმება", "cancelLoad", "ghost danger");
    if (
      l.status === "assigned" &&
      (role === "admin" || (role === "driver" && l.driver === ownDriver))
    )
      buttons = action("გადაზიდვის დაწყება", "start");
    if (
      l.status === "transit" &&
      (role === "admin" || (role === "driver" && l.driver === ownDriver))
    )
      buttons = action("ჩაბარების დადასტურება", "deliver");
    if (role === "admin")
      buttons +=
        action("სტატუსის შეცვლა", "updateStatus", "ghost") +
        action("განცხადების წაშლა", "delete", "ghost danger");
    if (canManage || (role === "driver" && l.driver === ownDriver))
      buttons += action("მონიტორინგი და ფოტოები", "track", "ghost");
    if (canManage)
      buttons += action("ფინანსები და გადახდა", "finance", "ghost");
    let offers =
      (canManage || role === "driver") && l.offers.length
        ? '<div class="offers"><h3>ფასის შეთავაზებები</h3>' +
          l.offers
            .filter((o) => canManage || o.driver === ownDriver)
            .map(
              (o) =>
                '<div class="offer"><div><span>' +
                esc(o.driver) +
                "</span><b>" +
                o.price +
                " ₾</b></div>" +
                (canManage && l.status === "open"
                  ? '<button class="primary" data-offer="' +
                    esc(o.driver) +
                    '">შეთავაზების მიღება</button>'
                  : "") +
                "</div>",
            )
            .join("") +
          "</div>"
        : "";
    $("details").innerHTML =
      '<div class="detail-head">' +
      tag(l.status) +
      "<h2>" +
      esc(l.car) +
      '</h2><div class="meta">შეკვეთა #' +
      l.id +
      '</div></div><div class="detail-body"><div class="route-panel"><div class="route-stop"><span class="pin"></span><div><small>გატანის ადგილი</small><b>' +
      esc(l.origin) +
      '</b></div></div><div class="route-stop"><span class="pin dest"></span><div><small>ჩაბარების ადგილი</small><b>' +
      esc(l.destination) +
      "</b></div></div></div>" +
      row("VIN", l.vin) +
      row("მდგომარეობა", l.condition) +
      row("გატანის თარიღი", l.date) +
      row("დამკვეთი", l.owner) +
      row("მძღოლი", l.driver || "არ არის დანიშნული") +
      (l.note ? '<p class="note">' + esc(l.note) + "</p>" : "") +
      '<div class="detail-price"><span>გადაზიდვის ფასი</span><strong>' +
      l.price +
      ' ₾</strong></div><div class="actions">' +
      (buttons || '<p class="note">ამ როლიდან შეკვეთის ნახვა შეგიძლიათ.</p>') +
      "</div>" +
      offers +
      "</div>";
  }
  function field(label, name, type, value = "", extras = "") {
    return (
      "<label>" +
      label +
      '<input name="' +
      name +
      '" type="' +
      type +
      '" value="' +
      esc(value) +
      '" ' +
      extras +
      "></label>"
    );
  }
  function openModal(title, subtitle, fields, submit, fn) {
    $("modalTitle").textContent = title;
    $("modalSubtitle").textContent = subtitle;
    $("modalFields").innerHTML = fields;
    $("submit").textContent = submit;
    modalAction = fn;
    localize($("dialog"));
    $("dialog").showModal();
  }
  function editLoad(l, prefill = "") {
    const d = l || {
      car: "",
      vin: prefill,
      origin: "ფოთი · ",
      destination: "თბილისი · ",
      condition: "დადის",
      price: "",
      date: todayGeorgia(),
      note: "",
    };
    openModal(
      l ? "განცხადების რედაქტირება" : "ახალი განცხადება",
      "მიუთითეთ ავტომობილისა და გადაზიდვის ინფორმაცია.",
      '<div class="form-grid">' +
        field(
          "ავტომობილი (წელი, მარკა, მოდელი)",
          "car",
          "text",
          d.car,
          'required maxlength="80" placeholder="2024 Toyota Camry"',
        ) +
        field(
          "VIN (17 სიმბოლო)",
          "vin",
          "text",
          d.vin,
          'required pattern="[A-HJ-NPR-Za-hj-npr-z0-9]{17}" maxlength="17" placeholder="17 სიმბოლო"',
        ) +
        field(
          "გატანის ადგილი",
          "origin",
          "text",
          d.origin,
          'required maxlength="120"',
        ) +
        field(
          "ჩაბარების ადგილი",
          "destination",
          "text",
          d.destination,
          'required maxlength="120"',
        ) +
        '<label>მდგომარეობა<select name="condition"><option value="დადის" ' +
        (d.condition === "დადის" ? "selected" : "") +
        '>დადის</option><option value="არ დადის" ' +
        (d.condition === "არ დადის" ? "selected" : "") +
        ">არ დადის</option></select></label>" +
        field(
          "ფასი (₾)",
          "price",
          "number",
          d.price,
          'required min="1" max="100000" step="1"',
        ) +
        field("გატანის თარიღი", "date", "date", d.date, "required") +
        '<label class="full">დამატებითი ინფორმაცია<textarea name="note" maxlength="500">' +
        esc(d.note) +
        "</textarea></label></div>",
      l ? "შენახვა" : "გამოქვეყნება",
      (f) => {
        const data = Object.fromEntries(f);
        data.price = Number(data.price);
        data.vin = data.vin.toUpperCase();
        if (
          loads.some(
            (x) =>
              x.vin === data.vin &&
              x.id !== l?.id &&
              x.status !== "cancelled" &&
              x.status !== "delivered",
          )
        ) {
          notify("ასეთი VIN უკვე აქტიურ განცხადებაშია.");
          return false;
        }
        if (l) Object.assign(l, data);
        else {
          const id = Math.max(1000, ...loads.map((x) => x.id)) + 1;
          loads.unshift({
            ...data,
            id,
            owner: ownCustomer,
            status: "open",
            offers: [],
            mine: true,
          });
          selected = id;
          view = "all";
          resetFilters();
        }
        notify(l ? "განცხადება განახლდა" : "ახალი განცხადება გამოქვეყნდა");
        return true;
      },
    );
  }
  function confirmModal(title, desc, fn) {
    openModal(title, desc, "", "დადასტურება", async () => {
      await fn();
      return true;
    });
  }
  function doAction(act) {
    const l = loads.find((x) => x.id === selected);
    if (!l) return;
    if (act === "track" || act === "finance") {
      suiteOrder = l.id;
      view = "suite:" + act;
      render();
      window.scrollTo(0, 0);
      return;
    }
    if (act === "chooseDriver") {
      driverLoad = l.id;
      view = "drivers";
      render();
      window.scrollTo(0, 0);
      return;
    }
    if (act === "doc") {
      documentLoad = l.id;
      view = "authorizations";
      render();
      return;
    }
    if (act === "edit") return editLoad(l);
    if (
      act === "take" &&
      driverSlots(drivers.find((d) => d.key === ownDriver)) <= 0
    ) {
      notify("ადგილები შევსებულია");
      return;
    }
    if (act === "take")
      return confirmModal(
        "შეკვეთის აღება",
        l.car + " · " + l.price + " ₾",
        () => {
          l.driver = ownDriver;
          l.status = "assigned";
          view = "mine";
          notify("შეკვეთა აიღეთ");
        },
      );
    if (act === "offer")
      return openModal(
        "ფასის შეთავაზება",
        l.car + " · მოთხოვნილი ფასი " + l.price + " ₾",
        field(
          "თქვენი ფასი (₾)",
          "price",
          "number",
          l.price,
          'required min="1" max="100000" step="1"',
        ),
        "გაგზავნა",
        (f) => {
          l.offers = l.offers.filter((o) => o.driver !== ownDriver);
          l.offers.push({ driver: ownDriver, price: Number(f.get("price")) });
          notify("შეთავაზება გაიგზავნა");
          return true;
        },
      );
    if (act === "start")
      return confirmModal(
        "გადაზიდვის დაწყება",
        "შეკვეთა გადავა გზაში მყოფ სტატუსზე.",
        () => {
          l.status = "transit";
          notify("გადაზიდვა დაიწყო");
        },
      );
    if (act === "deliver")
      return confirmModal(
        "ჩაბარების დადასტურება",
        "ადასტურებთ ავტომობილის ჩაბარებას?",
        () => {
          l.status = "delivered";
          notify("ჩაბარება დადასტურდა");
        },
      );
    if (act === "cancelLoad")
      return confirmModal(
        "განცხადების გაუქმება",
        "განცხადება აღარ იქნება ხელმისაწვდომი.",
        () => {
          l.status = "cancelled";
          notify("განცხადება გაუქმდა");
        },
      );
    if (act === "delete")
      return confirmModal(
        "განცხადების წაშლა",
        "ეს სატესტო ჩანაწერი წაიშლება.",
        () => {
          loads = loads.filter((x) => x.id !== l.id);
          selected = null;
          notify("განცხადება წაიშალა");
        },
      );
    if (act === "updateStatus")
      return openModal(
        "სტატუსის შეცვლა",
        "ადმინისტრატორის მოქმედება",
        '<label>სტატუსი<select name="status">' +
          Object.entries(statuses)
            .map(
              ([s, label]) =>
                '<option value="' +
                s +
                '" ' +
                (l.status === s ? "selected" : "") +
                ">" +
                label +
                "</option>",
            )
            .join("") +
          "</select></label>",
        "შენახვა",
        (f) => {
          l.status = f.get("status");
          if (l.status === "open" || l.status === "cancelled") delete l.driver;
          else if (!l.driver) l.driver = ownDriver;
          notify("სტატუსი განახლდა");
          return true;
        },
      );
  }
  $("statusFilter").insertAdjacentHTML(
    "beforeend",
    Object.entries(statuses)
      .map(([s, label]) => '<option value="' + s + '">' + label + "</option>")
      .join(""),
  );
  $("roles").onclick = (e) => {
    let b = e.target.closest("[data-role]");
    if (b) selectRole(b.dataset.role);
  };
  $("nav").onclick = (e) => {
    let b = e.target.closest("[data-view]");
    if (b) {
      view = b.dataset.view;
      resetFilters();
      selected = null;
      render();
      document.querySelector(".sidebar").classList.remove("open");
      window.scrollTo(0, 0);
    }
  };
  $("list").onclick = (e) => {
    let b = e.target.closest("[data-id]");
    if (b) {
      selected = Number(b.dataset.id);
      render();
      if (innerWidth <= 980)
        $("details").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };
  $("details").onclick = (e) => {
    let b = e.target.closest("[data-action]");
    if (b) doAction(b.dataset.action);
    let o = e.target.closest("[data-offer]");
    if (o) {
      let l = loads.find((x) => x.id === selected),
        offer = l.offers.find((x) => x.driver === o.dataset.offer);
      if (
        offer &&
        drivers.some((d) => d.key === offer.driver && driverSlots(d) <= 0)
      ) {
        notify("ადგილები შევსებულია");
        return;
      }
      if (offer)
        confirmModal(
          "შეთავაზების მიღება",
          offer.driver + " · " + offer.price + " ₾",
          () => {
            l.price = offer.price;
            l.driver = offer.driver;
            l.status = "assigned";
            notify("მძღოლი დანიშნულია");
          },
        );
    }
  };
  ["search", "statusFilter", "conditionFilter", "sort"].forEach((id) =>
    $(id).addEventListener(id === "search" ? "input" : "change", render),
  );
  $("clear").onclick = () => {
    resetFilters();
    render();
  };
  $("newLoad").onclick = () => editLoad();
  $("menu").onclick = () =>
    document.querySelector(".sidebar").classList.toggle("open");
  $("reset").onclick = () =>
    confirmModal(
      "დემოს განულება",
      "ყველა ცვლილება წაიშლება და საწყისი სატესტო მონაცემები აღდგება.",
      async () => {
        await pending;
        const r = await fetch("/api/demo-reset", { method: "POST" });
        if (!r.ok) throw Error("Reset failed");
        location.reload();
      },
    );
  $("close").onclick = $("cancel").onclick = () => $("dialog").close();
  $("modalForm").onsubmit = async (e) => {
    e.preventDefault();
    if ((await modalAction(new FormData(e.target))) !== false) {
      save();
      $("dialog").close();
      render();
    }
  };
  $("noticeShortcut").onclick = () => {
    view = "suite:notices";
    render();
    window.scrollTo(0, 0);
  };
  $("activeDriver").onchange = async () => {
    await pending;
    await fetch("/api/demo-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "driver", driver: $("activeDriver").value }),
    });
    ownDriver = $("activeDriver").value;
    identityChoice = ownDriver;
    selected = null;
    render();
  };
  $("lang").value = language;
  $("lang").onchange = () => {
    setLanguage($("lang").value);
    render();
  };
  if (location.hash.startsWith("#verify=")) {
    await fetch("/api/demo-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "terminal" }),
    });
    role = "terminal";
    view = "verify";
    verifyInput = decodeURIComponent(location.hash.slice(8));
  }
  render();

  window.flushWorkspace = () => pending;
  window.workspaceReady = true;
})();
