(() => {
  function detectVisitorOs() {
    const ua = (navigator.userAgent || "").toLowerCase();
    const plat = (navigator.platform || "").toLowerCase();
    if (plat.includes("mac") || ua.includes("mac os")) return "macos";
    if (plat.includes("win") || ua.includes("windows")) return "windows";
    if (plat.includes("linux") || ua.includes("linux") || ua.includes("x11")) return "linux";
    return "macos";
  }

  function formatBytes(bytes) {
    if (!bytes || typeof bytes !== "number") return "";
    const mb = bytes / (1024 * 1024);
    return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderSite(cfg, visitorOs) {
    document.title = `${cfg.siteName || "DeskCraft"} — 离线优先桌面效率与本地 AI 工作台`;

    const annBar = document.getElementById("announcement-bar");
    if (cfg.announcement && cfg.announcement.enabled && cfg.announcement.text) {
      document.getElementById("announcement-text").textContent = cfg.announcement.text;
      const annLink = document.getElementById("announcement-link");
      annLink.textContent = cfg.announcement.linkText || "";
      annLink.href = cfg.announcement.linkHref || "#changelog";
      annBar.classList.remove("hidden");
    } else {
      annBar.classList.add("hidden");
    }

    const ver = (cfg.release && cfg.release.version) || "0.1.16";
    document.getElementById("nav-brand-name").textContent = cfg.siteName || "DeskCraft";
    document.getElementById("nav-version-badge").textContent = ver.startsWith("v") ? ver : `v${ver}`;

    // Hero
    const hero = cfg.hero || {};
    document.getElementById("hero-badge").textContent = hero.badge || "";
    document.getElementById("hero-title").innerHTML = escapeHtml(hero.title || "").replace(/\n/g, "<br />");
    document.getElementById("hero-subtitle").textContent = hero.subtitle || "";

    const trustEl = document.getElementById("hero-trust-list");
    trustEl.innerHTML = (hero.trustPoints || [])
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join("");

    // Release & Downloads
    const rel = cfg.release || {};
    const downloads = rel.downloads || {};
    const primaryDl = downloads[visitorOs] || downloads.macos || Object.values(downloads)[0];
    const heroBtn = document.getElementById("hero-primary-dl");
    if (primaryDl) {
      heroBtn.href = primaryDl.url || rel.releasePageUrl || "#download";
      if (heroBtn.href.startsWith("http")) {
        heroBtn.target = "_blank";
        heroBtn.rel = "noopener noreferrer";
      }
      document.getElementById("hero-primary-dl-label").textContent = `立即下载 ${primaryDl.label || "DeskCraft"}`;
      const metaParts = [ver.startsWith("v") ? ver : `v${ver}`, primaryDl.format, primaryDl.size].filter(Boolean);
      document.getElementById("hero-primary-dl-meta").textContent = metaParts.join(" · ");
    }

    document.getElementById("release-meta").textContent =
      `当前版本 ${ver.startsWith("v") ? ver : `v${ver}`} · 发布日期 ${rel.releaseDate || ""} · 纯离线隐私优先`;

    const order = ["macos", "windows", "linux"];
    const dlGrid = document.getElementById("download-grid");
    dlGrid.innerHTML = order
      .filter((k) => downloads[k])
      .map((k) => {
        const d = downloads[k];
        const isRec = k === visitorOs;
        const sizeBadge = d.size ? ` (${escapeHtml(d.size)})` : "";
        return `
          <div class="dl-card ${isRec ? "recommended" : ""}">
            <div class="dl-top">
              <div class="dl-title">${escapeHtml(d.label)}</div>
              ${isRec ? '<span class="dl-rec-tag">当前系统推荐</span>' : ""}
            </div>
            <div class="dl-arch">${escapeHtml(d.arch)} · ${escapeHtml(d.format || "")}</div>
            <p class="dl-note">${escapeHtml(d.note || "")}</p>
            <a class="dl-btn" href="${escapeHtml(d.url || rel.releasePageUrl || "#")}" target="_blank" rel="noopener noreferrer">
              下载 ${escapeHtml(d.label)}${sizeBadge}
            </a>
            ${d.fileName ? `<div class="dl-file">${escapeHtml(d.fileName)}</div>` : ""}
          </div>
        `;
      })
      .join("");

    // Features
    document.getElementById("features-grid").innerHTML = (cfg.features || [])
      .map(
        (f) => `
        <article class="feature-card">
          ${f.tag ? `<span class="feature-tag">${escapeHtml(f.tag)}</span>` : ""}
          <h3>${escapeHtml(f.title)}</h3>
          <p>${escapeHtml(f.desc)}</p>
        </article>
      `
      )
      .join("");

    // Changelog
    document.getElementById("changelog-list").innerHTML = (cfg.changelog || [])
      .map(
        (item) => `
        <div class="changelog-item">
          <div class="changelog-head">
            <span class="changelog-ver">${escapeHtml(item.version)}</span>
            <span class="changelog-date">${escapeHtml(item.date)}</span>
          </div>
          <ul>
            ${(item.highlights || []).map((h) => `<li>${escapeHtml(h)}</li>`).join("")}
          </ul>
        </div>
      `
      )
      .join("");

    // FAQ
    document.getElementById("faq-list").innerHTML = (cfg.faq || [])
      .map(
        (f, i) => `
        <details class="faq-item" ${i === 0 ? "open" : ""}>
          <summary>${escapeHtml(f.q)}</summary>
          <p>${escapeHtml(f.a)}</p>
        </details>
      `
      )
      .join("");

    // Footer
    const footer = cfg.footer || {};
    document.getElementById("footer-copyright").textContent = footer.copyright || "© 2026 DeskCraft.";
    const emailEl = document.getElementById("footer-email");
    if (footer.contactEmail) {
      emailEl.href = `mailto:${footer.contactEmail}`;
      emailEl.textContent = footer.contactEmail;
      emailEl.classList.remove("hidden");
    }
  }

  async function enrichFromGithubReleases(cfg, visitorOs) {
    if (!cfg.repo || !cfg.release || !cfg.release.autoFetchGithubReleases) return;
    try {
      const resp = await fetch(`https://api.github.com/repos/${cfg.repo}/releases/latest`, {
        headers: { Accept: "application/vnd.github+json" },
      });
      if (!resp.ok) return;
      const latest = await resp.json();
      const assets = Array.isArray(latest.assets) ? latest.assets : [];
      if (!assets.length) return;

      const pickAsset = (exts) =>
        assets.find((a) => exts.some((ext) => String(a.name || "").toLowerCase().endsWith(ext)));

      const macAsset = pickAsset([".dmg", ".app.zip"]);
      const winAsset = pickAsset(["-setup.exe", ".exe", ".msi"]);
      const linuxAsset = pickAsset([".deb", ".appimage", ".rpm"]);

      let updated = false;
      const dls = cfg.release.downloads || {};
      const isGenericUrl = (u) => !u || u.includes("/releases/latest") || u.endsWith("/releases");

      if (macAsset && dls.macos && isGenericUrl(dls.macos.url)) {
        dls.macos.url = macAsset.browser_download_url;
        dls.macos.fileName = macAsset.name;
        dls.macos.size = formatBytes(macAsset.size);
        updated = true;
      }
      if (winAsset && dls.windows && isGenericUrl(dls.windows.url)) {
        dls.windows.url = winAsset.browser_download_url;
        dls.windows.fileName = winAsset.name;
        dls.windows.size = formatBytes(winAsset.size);
        updated = true;
      }
      if (linuxAsset && dls.linux && isGenericUrl(dls.linux.url)) {
        dls.linux.url = linuxAsset.browser_download_url;
        dls.linux.fileName = linuxAsset.name;
        dls.linux.size = formatBytes(linuxAsset.size);
        updated = true;
      }
      if (latest.tag_name) {
        cfg.release.version = latest.tag_name;
        updated = true;
      }
      if (updated) {
        renderSite(cfg, visitorOs);
      }
    } catch {
      // Offline or rate-limited: keep static site-config.json links silently
    }
  }

  async function init() {
    const visitorOs = detectVisitorOs();
    try {
      const resp = await fetch(`./site-config.json?t=${Date.now()}`);
      const cfg = await resp.json();
      renderSite(cfg, visitorOs);
      void enrichFromGithubReleases(cfg, visitorOs);
    } catch (err) {
      console.error("Failed to load site-config.json", err);
    }
  }

  init();
})();
