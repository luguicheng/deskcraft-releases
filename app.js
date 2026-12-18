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

  function resolveDownloadUrl(rawUrl) {
    if (!rawUrl || !rawUrl.startsWith("http")) return rawUrl || "#download";
    // When hosted on Cloudflare Pages (or custom domain on CF), proxy GitHub Release files
    // through our own /dl/<tag>/<file> edge function for faster China downloads & clean URLs!
    const host = (window.location && window.location.hostname) || "";
    const useEdgeProxy = host.endsWith(".pages.dev") || (host && host !== "localhost" && host !== "127.0.0.1" && !host.endsWith(".github.io"));
    if (useEdgeProxy) {
      const m = rawUrl.match(/github\.com\/luguicheng\/deskcraft-releases\/releases\/download\/([^/]+)\/([^/?#]+)/i);
      if (m) {
        return `/dl/${encodeURIComponent(decodeURIComponent(m[1]))}/${encodeURIComponent(decodeURIComponent(m[2]))}`;
      }
    }
    return rawUrl;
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
      const dlUrl = resolveDownloadUrl(primaryDl.url || "#download");
      heroBtn.href = dlUrl;
      heroBtn.removeAttribute("target");
      if (primaryDl.fileName && dlUrl !== "#download") {
        heroBtn.setAttribute("download", primaryDl.fileName);
      }
      document.getElementById("hero-primary-dl-label").textContent = `立即下载 ${primaryDl.label || "DeskCraft"}`;
      const metaParts = [ver.startsWith("v") ? ver : `v${ver}`, primaryDl.format, primaryDl.size].filter(Boolean);
      document.getElementById("hero-primary-dl-meta").textContent = metaParts.join(" · ");
      heroBtn.onclick = null;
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
            <a class="dl-btn" href="${escapeHtml(resolveDownloadUrl(d.url || "#download"))}" ${d.fileName ? `download="${escapeHtml(d.fileName)}"` : ""}>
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

    renderShowcase(cfg);
  }

  let showcaseBound = false;
  let activeShowcaseIdx = 0;

  function renderShowcase(cfg) {
    const items = Array.isArray(cfg.showcase) ? cfg.showcase : [];
    const section = document.getElementById("showcase");
    if (!section) return;
    if (!items.length) {
      section.classList.add("hidden");
      return;
    }
    section.classList.remove("hidden");

    const tabsEl = document.getElementById("showcase-tabs");
    const stackEl = document.getElementById("showcase-img-stack");
    const winTitleEl = document.getElementById("showcase-window-title");
    const winBadgeEl = document.getElementById("showcase-window-badge");
    const titleEl = document.getElementById("showcase-title");
    const descEl = document.getElementById("showcase-desc");
    const hiEl = document.getElementById("showcase-highlights");
    const lightbox = document.getElementById("lightbox-modal");
    const lbImg = document.getElementById("lightbox-img");
    const lbCaption = document.getElementById("lightbox-caption");

    // Pre-mount & eagerly preload all showcase images ONCE in parallel so switching tabs is 0ms instant
    if (stackEl && stackEl.dataset.mounted !== "1") {
      stackEl.dataset.mounted = "1";
      stackEl.innerHTML = items
        .map(
          (item, i) => `
          <img
            src="${escapeHtml(item.image)}"
            alt="${escapeHtml(item.title || item.label || "DeskCraft 界面预览")}"
            class="${i === activeShowcaseIdx ? "active" : ""}"
            decoding="async"
            loading="eager"
          />
        `
        )
        .join("");
    }

    function selectItem(idx) {
      activeShowcaseIdx = Math.max(0, Math.min(idx, items.length - 1));
      const cur = items[activeShowcaseIdx];
      tabsEl.querySelectorAll(".showcase-tab").forEach((btn, i) => {
        btn.classList.toggle("active", i === activeShowcaseIdx);
        btn.setAttribute("aria-selected", i === activeShowcaseIdx ? "true" : "false");
      });
      if (stackEl) {
        stackEl.querySelectorAll("img").forEach((img, i) => {
          img.classList.toggle("active", i === activeShowcaseIdx);
        });
      }
      winTitleEl.textContent = `DeskCraft — ${cur.label || ""}`;
      winBadgeEl.textContent = cur.badge || "";
      winBadgeEl.classList.toggle("hidden", !cur.badge);
      titleEl.textContent = cur.title || cur.label || "";
      descEl.textContent = cur.desc || "";
      hiEl.innerHTML = (cur.highlights || [])
        .map((h) => `<li>${escapeHtml(h)}</li>`)
        .join("");
    }

    tabsEl.innerHTML = items
      .map(
        (item, i) => `
        <button type="button" class="showcase-tab ${i === activeShowcaseIdx ? "active" : ""}" role="tab" data-idx="${i}">
          ${escapeHtml(item.label)}
        </button>
      `
      )
      .join("");

    tabsEl.querySelectorAll(".showcase-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectItem(Number(btn.getAttribute("data-idx") || 0));
      });
    });

    selectItem(activeShowcaseIdx);

    if (!showcaseBound && lightbox) {
      showcaseBound = true;
      const trigger = document.getElementById("showcase-zoom-trigger");
      const closeBtn = document.getElementById("lightbox-close");
      const closeLb = () => lightbox.classList.add("hidden");

      trigger &&
        trigger.addEventListener("click", () => {
          const cur = items[activeShowcaseIdx];
          if (!cur) return;
          lbImg.src = cur.image;
          lbCaption.textContent = `${cur.title || cur.label} — ${cur.desc || ""}`;
          lightbox.classList.remove("hidden");
        });
      closeBtn && closeBtn.addEventListener("click", closeLb);
      lightbox.addEventListener("click", (e) => {
        if (e.target === lightbox) closeLb();
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeLb();
      });
    }
  }

  async function enrichFromGithubReleases(cfg, visitorOs) {
    if (!cfg.repo || !cfg.release || !cfg.release.autoFetchGithubReleases) return;
    try {
      const host = (window.location && window.location.hostname) || "";
      const useEdgeApi =
        host.endsWith(".pages.dev") ||
        (host && host !== "localhost" && host !== "127.0.0.1" && !host.endsWith(".github.io"));

      let latest = null;
      if (useEdgeApi) {
        const edgeResp = await fetch("/api/stats");
        if (edgeResp.ok) {
          const list = await edgeResp.json();
          if (Array.isArray(list) && list.length > 0) {
            latest = list.find((r) => !r.draft && !r.prerelease) || list[0];
          }
        }
      }
      if (!latest) {
        const resp = await fetch(`https://api.github.com/repos/${cfg.repo}/releases/latest`, {
          headers: { Accept: "application/vnd.github+json" },
        });
        if (!resp.ok) return;
        latest = await resp.json();
      }
      const assets = Array.isArray(latest.assets) ? latest.assets : [];
      if (!assets.length) return;

      // Respect extension priority order (e.g. .deb before .appimage, -setup.exe before .msi)
      const pickAsset = (exts) => {
        for (const ext of exts) {
          const hit = assets.find((a) => {
            const n = String(a.name || "").toLowerCase();
            if (n.startsWith("linuxdeploy")) return false;
            return n.endsWith(ext);
          });
          if (hit) return hit;
        }
        return null;
      };

      const macAsset = pickAsset([".dmg", ".app.zip"]);
      const winAsset = pickAsset(["-setup.exe", ".exe", ".msi"]);
      const linuxAsset = pickAsset([".deb", ".appimage", ".rpm"]);

      let updated = false;
      const dls = cfg.release.downloads || {};
      const isGithubReleaseUrl = (u) =>
        !u || u === "#download" || u.includes("github.com/") && u.includes("/releases/");

      if (macAsset && dls.macos && isGithubReleaseUrl(dls.macos.url)) {
        dls.macos.url = macAsset.browser_download_url;
        dls.macos.fileName = macAsset.name;
        dls.macos.size = formatBytes(macAsset.size);
        updated = true;
      }
      if (winAsset && dls.windows && isGithubReleaseUrl(dls.windows.url)) {
        dls.windows.url = winAsset.browser_download_url;
        dls.windows.fileName = winAsset.name;
        dls.windows.size = formatBytes(winAsset.size);
        updated = true;
      }
      if (linuxAsset && dls.linux && isGithubReleaseUrl(dls.linux.url)) {
        dls.linux.url = linuxAsset.browser_download_url;
        dls.linux.fileName = linuxAsset.name;
        dls.linux.size = formatBytes(linuxAsset.size);
        updated = true;
      }
      if (latest.tag_name) {
        cfg.release.version = String(latest.tag_name).replace(/-build-\d+$/i, "");
        updated = true;
      }
      if (latest.published_at) {
        cfg.release.releaseDate = String(latest.published_at).slice(0, 10);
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
